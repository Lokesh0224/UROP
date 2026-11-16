import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { pbkdf2Sync } from 'node:crypto';
import jwt from 'jsonwebtoken';
import { User } from '../models/User.js';
import express from 'express';
import { createGovernmentLoginLimit } from '../middleware/governmentLoginLimit.js';
import * as passwords from '../utils/password.js';
import { dummyGovernmentPasswordHash } from '../services/governmentAuth.js';
import { hashPassword } from '../utils/password.js';
import { clearFixtures, setupGovernmentTest } from './governmentTestSupport.js';

let env: Awaited<ReturnType<typeof setupGovernmentTest>>;
const legacy = () => pbkdf2Sync('legacy-password', 'civic_sense_salt_2026', 1000, 64, 'sha512').toString('hex');
beforeAll(async () => { env = await setupGovernmentTest(); });
beforeEach(() => { env.resetLimiters(); });
afterEach(async () => { vi.restoreAllMocks(); vi.unstubAllEnvs(); await clearFixtures(); });
afterAll(async () => { await env.close(); });
describe('government password login', () => {
  it('returns role and an 8h token; citizen tokens remain 30d', async () => {
    await User.create({ name: 'Official', email: 'login@example.test', password: await hashPassword('valid-password'), role: 'government' });
    const result = await env.request('/api/government/auth/login', 'POST', { email: ' LOGIN@example.test ', password: 'valid-password' });
    expect(result.status).toBe(200); expect(result.body.user.role).toBe('government');
    const token = jwt.decode(result.body.token) as jwt.JwtPayload;
    expect(token.exp! - token.iat!).toBe(8 * 3600); expect(token).not.toHaveProperty('role');
    const citizen = await env.request('/api/auth/register', 'POST', { name: 'Resident', email: 'registered@example.test', password: 'password123' });
    const citizenToken = jwt.decode(citizen.body.token) as jwt.JwtPayload;
    expect(citizenToken.exp! - citizenToken.iat!).toBe(30 * 24 * 3600);
  });
  it('gives identical 401 responses for unknown email, wrong password, citizen, missing password and malformed input', async () => {
    await User.create({ name: 'Official', email: 'failure@example.test', password: await hashPassword('valid-password'), role: 'government' });
    await User.create({ name: 'Citizen', email: 'citizen@example.test', password: await hashPassword('valid-password') });
    for (const body of [
      { email: 'unknown@example.test', password: 'valid-password' }, { email: 'failure@example.test', password: 'incorrect' },
      { email: 'citizen@example.test', password: 'valid-password' }, {}, { email: { $ne: null }, password: 'anything' },
    ]) {
      const result = await env.request('/api/government/auth/login', 'POST', body);
      expect(result.status).toBe(401); expect(result.body).toEqual({ message: 'Invalid email or password' });
    }
  });
  it('upgrades a government legacy hash', async () => {
    const user = await User.create({ name: 'Official', email: 'legacy@example.test', password: legacy(), role: 'government' });
    const res = await env.request('/api/government/auth/login', 'POST', { email: user.email, password: 'legacy-password' });
    expect(res.status).toBe(200);
    expect((await User.findById(user._id))?.password?.startsWith('$2b$12$')).toBe(true);
  });
  it('continues login if the legacy upgrade save fails', async () => {
    const user = await User.create({ name: 'Official', email: 'save-fail@example.test', password: legacy(), role: 'government' });
    vi.spyOn(User.prototype, 'save').mockRejectedValueOnce(new Error('save failed'));
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    const res = await env.request('/api/government/auth/login', 'POST', { email: user.email, password: 'legacy-password' });
    expect(res.status).toBe(200); expect(log).toHaveBeenCalledWith('Password hash upgrade failed; login will continue.');
    expect((await User.findById(user._id))?.password === legacy()).toBe(true);
  });
  it('rejects a government account from the citizen login endpoint', async () => {
    await User.create({ name: 'Official', email: 'separation@example.test', role: 'government', password: legacy() });
    const res = await env.request('/api/auth/login', 'POST', { email: 'separation@example.test', password: 'legacy-password' });
    expect(res.status).toBe(400); expect(res.body).toEqual({ message: 'Invalid email or password' });
  });
  it('uses configured attempt limits and window lengths', async () => {
    vi.stubEnv('GOV_LOGIN_MAX_ATTEMPTS', '2'); vi.stubEnv('GOV_LOGIN_WINDOW_MS', '900000');
    const app = express(); app.use(express.json());
    app.post('/login', createGovernmentLoginLimit(), (_req, res) => { res.status(401).json({ message: 'Invalid email or password' }); });
    const server = app.listen(0, '127.0.0.1');
    await new Promise<void>(resolve => server.once('listening', resolve));
    const port = (server.address() as { port: number }).port;
    try {
      for (const expected of [401, 401, 429]) {
        const res = await fetch(`http://127.0.0.1:${port}/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: 'configured@example.test' }) });
        expect(res.status).toBe(expected);
        expect(res.headers.get('ratelimit-policy')).toContain('900');
        await res.text();
      }
    } finally { await new Promise<void>((resolve, reject) => server.close(err => err ? reject(err) : resolve())); }
  });
  it.each(['GOV_LOGIN_MAX_ATTEMPTS', 'GOV_LOGIN_WINDOW_MS'])('refuses invalid configuration for %s', name => {
    vi.stubEnv(name, '-1');
    expect(() => createGovernmentLoginLimit()).toThrow(`${name} must be a positive integer.`);
  });
  it('uses a real cost-12 dummy comparison for unknown email', async () => {
    const hash = await dummyGovernmentPasswordHash;
    expect(/^\$2[aby]\$12\$/.test(hash)).toBe(true);
    const compare = vi.spyOn(passwords, 'verifyPassword');
    const res = await env.request('/api/government/auth/login', 'POST', { email: 'dummy@example.test', password: 'incorrect' });
    expect(res.status).toBe(401);
    expect(compare).toHaveBeenCalledWith('incorrect', hash);
  });
  it('limits one IP across rotating emails and resets limiter state for a fresh app instance', async () => {
    vi.stubEnv('GOV_LOGIN_IP_MAX_ATTEMPTS', '3');
    vi.stubEnv('GOV_LOGIN_IP_WINDOW_MS', '900000');
    env.resetLimiters();
    for (let i = 0; i < 3; i++) {
      expect((await env.request('/api/government/auth/login', 'POST', { email: `rotate${i}@example.test`, password: 'incorrect' })).status).toBe(401);
    }
    expect((await env.request('/api/government/auth/login', 'POST', { email: 'another@example.test', password: 'incorrect' })).status).toBe(429);
    env.resetLimiters();
    expect((await env.request('/api/government/auth/login', 'POST', { email: 'another@example.test', password: 'incorrect' })).status).toBe(401);
  });
  it('limits at ten attempts, normalizes email and ignores spoofed forwarding headers by default', async () => {
    for (let i = 0; i < 10; i++) {
      expect((await env.request('/api/government/auth/login', 'POST', { email: i % 2 ? ' LIMITED@example.test ' : 'limited@example.test', password: 'incorrect' }, undefined, { 'X-Forwarded-For': `203.0.113.${i + 1}` })).status).toBe(401);
    }
    expect((await env.request('/api/government/auth/login', 'POST', { email: 'limited@example.test', password: 'incorrect' })).status).toBe(429);
    expect((await env.request('/api/government/auth/login', 'POST', { email: 'different@example.test', password: 'incorrect' })).status).toBe(401);
  });
});
