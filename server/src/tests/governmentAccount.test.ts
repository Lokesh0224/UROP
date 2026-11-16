import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { User } from '../models/User.js';
import { provisionGovernmentAccount } from '../services/governmentAccount.js';
import { verifyPassword } from '../utils/password.js';

let db: MongoMemoryServer;
const input = { email: ' Government@example.test ', name: ' Government User ', password: 'test-password-12345' };
beforeAll(async () => { db = await MongoMemoryServer.create(); await mongoose.connect(db.getUri()); await User.init(); });
afterEach(async () => { await User.deleteMany({}); });
afterAll(async () => { await mongoose.disconnect(); await db?.stop(); });
describe('government provisioning core (memory database only)', () => {
  it('creates a government user with normalized email and bcrypt password', async () => {
    const user = await provisionGovernmentAccount(input);
    expect(user).toMatchObject({ email: 'government@example.test', name: 'Government User', role: 'government', municipalityId: null });
    expect(user.password?.startsWith('$2b$12$')).toBe(true);
    expect(await verifyPassword(input.password, user.password!)).toBe(true);
  });
  it('updates the same government account without duplicating it', async () => {
    const first = await provisionGovernmentAccount(input);
    const second = await provisionGovernmentAccount({ ...input, name: 'Updated Name', password: 'changed-password-12345' });
    expect(String(first._id)).toBe(String(second._id));
    expect(await User.countDocuments()).toBe(1);
    expect(second.name).toBe('Updated Name');
    expect(await verifyPassword('changed-password-12345', second.password!)).toBe(true);
    expect(await verifyPassword(input.password, second.password!)).toBe(false);
  });
  it('refuses to promote a legacy citizen without a stored role', async () => {
    const citizen = await User.create({ name: 'Citizen', email: 'government@example.test' });
    await User.updateOne({ _id: citizen._id }, { $unset: { role: 1 } });
    await expect(provisionGovernmentAccount(input)).rejects.toThrow('refusing to promote');
    expect((await User.findById(citizen._id))?.name).toBe('Citizen');
  });
  it('refuses a short password before creating a user', async () => {
    await expect(provisionGovernmentAccount({ ...input, password: 'too-short' })).rejects.toThrow('at least 12');
    expect(await User.countDocuments()).toBe(0);
  });
  it.each(['name', 'email', 'password'] as const)('requires %s', async key => {
    await expect(provisionGovernmentAccount({ ...input, [key]: '' })).rejects.toThrow('are required');
    expect(await User.countDocuments()).toBe(0);
  });
});
