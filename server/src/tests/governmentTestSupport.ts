import express from 'express';
import { Server } from 'node:http';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import governmentRoutes from '../routes/government.routes.js';
import issueRoutes from '../routes/issue.routes.js';
import authRoutes from '../routes/auth.routes.js';
import { User } from '../models/User.js';
import { Issue } from '../models/Issue.js';
import { IssueEvent } from '../models/IssueEvent.js';
import { generateToken } from '../middleware/auth.js';

export const fixtureIssue = (userId: mongoose.Types.ObjectId, overrides: any = {}) => ({
  userId, category: 'Infrastructure', label: 'Pothole', description: 'Damaged road surface near the main bus station.', severity: 'High',
  location: { latitude: 13, longitude: 80, country: 'India', state: 'Tamil Nadu', district: 'Chennai', city: 'Chennai', locality: 'Adyar' }, ...overrides,
});
export async function setupGovernmentTest() {
  const db = await MongoMemoryServer.create();
  await mongoose.connect(db.getUri());
  await Promise.all([User.init(), Issue.init(), IssueEvent.init()]);
  const app = express(); app.use(express.json());
  app.use('/api/government', governmentRoutes);
  app.use('/api/issues', issueRoutes); app.use('/api/auth', authRoutes);
  const server: Server = await new Promise(resolve => { const s = app.listen(0, '127.0.0.1', () => resolve(s)); });
  const address = server.address() as { port: number };
  async function request(path: string, method = 'GET', body?: any, token?: string, extraHeaders: Record<string, string> = {}) {
    const res = await fetch(`http://127.0.0.1:${address.port}${path}`, {
      method, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}), ...extraHeaders },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
    return { status: res.status, body: await res.json() as any, headers: res.headers };
  }
  return { request, close: async () => { await new Promise<void>((resolve, reject) => server.close(err => err ? reject(err) : resolve())); await mongoose.disconnect(); await db.stop(); } };
}
export async function actors() {
  const citizen = await User.create({ name: 'Reporter', email: 'private@example.test', googleId: 'private-google', password: 'not-a-real-hash' });
  const official = await User.create({ name: 'Official', email: 'official@example.test', role: 'government' });
  return { citizen, official, citizenToken: generateToken(String(citizen._id)), governmentToken: generateToken(String(official._id)) };
}
export async function clearFixtures() { await Promise.all([Issue.deleteMany({}), IssueEvent.deleteMany({}), User.deleteMany({})]); }
