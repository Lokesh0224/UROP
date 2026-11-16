import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { spawnSync } from 'node:child_process';
import { pbkdf2Sync } from 'node:crypto';
import { OAuth2Client } from 'google-auth-library';
import jwt from 'jsonwebtoken';
import { User } from '../models/User.js';
import { register, login, googleAuth, getMe } from '../controllers/auth.controller.js';
import { requireRole, generateToken, protect } from '../middleware/auth.js';
import { hashPassword, verifyPassword } from '../utils/password.js';

let db: MongoMemoryServer;
const response = () => ({ status: vi.fn().mockReturnThis(), json: vi.fn() });
const legacy = (password: string) => pbkdf2Sync(password, 'civic_sense_salt_2026', 1000, 64, 'sha512').toString('hex');
beforeAll(async () => { db = await MongoMemoryServer.create(); await mongoose.connect(db.getUri()); await User.init(); });
afterEach(async () => { vi.restoreAllMocks(); vi.unstubAllEnvs(); await User.deleteMany({}); });
afterAll(async () => { await mongoose.disconnect(); await db?.stop(); });

describe('role authorization', () => {
  it.each([
    { user: undefined, status: 401 }, { user: { role: 'citizen' }, status: 403 }, { user: { role: 'government' }, status: undefined },
  ])('enforces the government role ($status)', ({ user, status }) => {
    const res = response(), next = vi.fn();
    requireRole('government')({ user } as never, res as never, next);
    if (status) { expect(res.status).toHaveBeenCalledWith(status); expect(next).not.toHaveBeenCalled(); }
    else expect(next).toHaveBeenCalledOnce();
  });
  it('uses the database role, with no role claim in issued tokens', async () => {
    const user = await User.create({ name: 'Citizen', email: 'role@example.test' });
    const token = generateToken(String(user._id));
    expect(jwt.decode(token)).toEqual(expect.objectContaining({ id: String(user._id) }));
    expect(jwt.decode(token)).not.toHaveProperty('role');
    await User.updateOne({ _id: user._id }, { $set: { role: 'government' } });
    const req = { headers: { authorization: `Bearer ${token}` }, user: undefined as any };
    const next = vi.fn();
    await protect(req as never, response() as never, next);
    expect(next).toHaveBeenCalledOnce();
    expect(req.user.role).toBe('government');
  });
});

describe('password and auth compatibility', () => {
  it('registers citizens with bcrypt and ignores supplied role/municipality', async () => {
    const res = response();
    await register({ body: { name: 'Resident', email: ' NEW@example.test ', password: 'password123', role: 'government', municipalityId: new mongoose.Types.ObjectId() } } as never, res as never);
    expect(res.status).toHaveBeenCalledWith(201);
    const user = await User.findOne({ email: 'new@example.test' });
    expect(user).toMatchObject({ role: 'citizen', municipalityId: null });
    expect(user?.password?.startsWith('$2b$12$')).toBe(true);
    expect(await verifyPassword('password123', user!.password!)).toBe(true);
    expect(res.json.mock.calls[0][0].user.role).toBe('citizen');
  });
  it('upgrades a successful legacy password login to bcrypt', async () => {
    const user = await User.create({ name: 'Legacy', email: 'legacy@example.test', password: legacy('password123') });
    const res = response();
    await login({ body: { email: user.email, password: 'password123' } } as never, res as never);
    expect(res.status).toHaveBeenCalledWith(200);
    const saved = await User.findById(user._id);
    expect(saved?.password?.startsWith('$2b$12$')).toBe(true);
    expect(await verifyPassword('password123', saved!.password!)).toBe(true);
    expect(res.json.mock.calls[0][0].user.role).toBe('citizen');
  });
  it('preserves invalid-password errors and never rehashes on failure', async () => {
    const hash = legacy('password123');
    const user = await User.create({ name: 'Legacy', email: 'legacy@example.test', password: hash });
    const res = response();
    await login({ body: { email: user.email, password: 'incorrect' } } as never, res as never);
    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({ message: 'Invalid email or password' });
    expect((await User.findById(user._id))?.password === hash).toBe(true);
  });
  it('rejects government citizen-login and still exposes role through /me', async () => {
    const user = await User.create({ name: 'Official', email: 'gov@example.test', password: await hashPassword('government-password'), role: 'government' });
    const res = response();
    await login({ body: { email: user.email, password: 'government-password' } } as never, res as never);
    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({ message: 'Invalid email or password' });
    const me = response();
    await getMe({ user } as never, me as never);
    expect(me.json.mock.calls[0][0].user.role).toBe('government');
  });
  it('continues citizen login when a legacy hash upgrade save fails', async () => {
    const user = await User.create({ name: 'Legacy', email: 'upgrade@example.test', password: legacy('password123') });
    vi.spyOn(User.prototype, 'save').mockRejectedValueOnce(new Error('write failed'));
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    const res = response();
    await login({ body: { email: user.email, password: 'password123' } } as never, res as never);
    expect(res.status).toHaveBeenCalledWith(200);
    expect(log).toHaveBeenCalledWith('Password hash upgrade failed; login will continue.');
    expect((await User.findById(user._id))?.password === legacy('password123')).toBe(true);
  });
  it('rejects government Google login before linking or modifying the account', async () => {
    const user = await User.create({ name: 'Official', email: 'gov@example.test', role: 'government' });
    vi.spyOn(OAuth2Client.prototype, 'verifyIdToken').mockResolvedValue({ getPayload: () => ({ sub: 'verified-google', email: user.email }) } as never);
    const res = response();
    await googleAuth({ body: { credential: 'test-credential' } } as never, res as never);
    expect(res.status).toHaveBeenCalledWith(403);
    expect(res.json).toHaveBeenCalledWith({ message: 'Unable to sign in with Google.' });
    expect((await User.findById(user._id))?.googleId).toBeUndefined();
  });
  it('preserves citizen Google login and exposes its role', async () => {
    vi.spyOn(OAuth2Client.prototype, 'verifyIdToken').mockResolvedValue({ getPayload: () => ({ sub: 'verified-citizen', email: 'google@example.test', name: 'Citizen' }) } as never);
    const res = response();
    await googleAuth({ body: { credential: 'test-credential' } } as never, res as never);
    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json.mock.calls[0][0].user.role).toBe('citizen');
  });
  it('rejects malformed hashes and incorrect legacy passwords', async () => {
    expect(await verifyPassword('incorrect', legacy('correct'))).toBe(false);
    expect(await verifyPassword('anything', 'malformed')).toBe(false);
  });
});

describe('JWT configuration', () => {
  const loadAuth = (nodeEnv: string) => spawnSync(process.execPath,
    ['--import', 'tsx', '-e', "require('./src/middleware/auth.ts')"],
    { env: { ...process.env, NODE_ENV: nodeEnv, JWT_SECRET: '' }, encoding: 'utf8' });
  it('fails module initialization with no production secret', () => {
    const result = loadAuth('production');
    expect(result.status).not.toBe(0);
    expect(result.stderr).toContain('JWT_SECRET is required in production');
  });
  it('warns without exposing the fallback when development secret is absent', () => {
    const result = loadAuth('development');
    expect(result.status).toBe(0);
    expect(result.stderr.trim()).toBe('JWT_SECRET is missing; using development fallback.');
  });
});
