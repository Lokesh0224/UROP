import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { Issue } from '../models/Issue.js';
import { IssueEvent } from '../models/IssueEvent.js';
import { User } from '../models/User.js';
import { createIssue } from '../controllers/issue.controller.js';
import { backfillIssueStatus } from '../services/issueQuery.js';

let db: MongoMemoryServer;
const payload = {
  category: 'Infrastructure', label: 'Pothole', description: 'A large damaged patch in the main road near the bus stop.', severity: 'High',
  location: { latitude: 13, longitude: 80, country: 'India', state: 'Tamil Nadu', district: 'Chennai', city: 'Chennai', locality: 'Adyar' },
};
beforeAll(async () => { db = await MongoMemoryServer.create(); await mongoose.connect(db.getUri()); });
afterEach(async () => { vi.restoreAllMocks(); await Promise.all([Issue.deleteMany({}), IssueEvent.deleteMany({}), User.deleteMany({})]); });
afterAll(async () => { await mongoose.disconnect(); await db?.stop(); });

describe('issue creation history', () => {
  it('records the reporter and initial status without accepting privileged issue fields', async () => {
    const user = await User.create({ name: 'Resident', email: 'resident@example.test' });
    const res = { status: vi.fn().mockReturnThis(), json: vi.fn() };
    await createIssue({ user, body: { ...payload, status: 'Closed', resolution: { remarks: 'Forged' }, municipalityId: new mongoose.Types.ObjectId() } } as never, res as never);
    expect(res.status).toHaveBeenCalledWith(201);
    const issue = await Issue.findOne();
    expect(issue).toMatchObject({ status: 'Reported', municipalityId: null });
    expect(issue?.resolution).toBeUndefined();
    const event = await IssueEvent.findOne({ issueId: issue!._id });
    expect(event).toMatchObject({ actorRole: 'citizen', type: 'created', toStatus: 'Reported' });
    expect(String(event?.actorId)).toBe(String(user._id));
    expect(event?.createdAt).toBeInstanceOf(Date);
    expect(event?.fromStatus).toBeUndefined();
    expect((await User.findById(user._id))?.postsCountYear).toBe(1);
  });
  it('keeps the issue, quota and success response when the event write fails', async () => {
    const user = await User.create({ name: 'Resident', email: 'resident@example.test' });
    vi.spyOn(IssueEvent, 'create').mockRejectedValueOnce(new Error('event storage unavailable'));
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    const res = { status: vi.fn().mockReturnThis(), json: vi.fn() };
    await createIssue({ user, body: payload } as never, res as never);
    expect(res.status).toHaveBeenCalledWith(201);
    expect(await Issue.countDocuments()).toBe(1);
    expect((await User.findById(user._id))?.postsCountYear).toBe(1);
    expect(log).toHaveBeenCalledOnce();
  });
  it('validates event roles, statuses, types and message length', async () => {
    const base = { issueId: new mongoose.Types.ObjectId(), actorId: new mongoose.Types.ObjectId(), actorRole: 'citizen', type: 'created' };
    for (const invalid of [{ actorRole: 'admin' }, { type: 'unknown' }, { toStatus: 'unknown' }, { fromStatus: 'unknown' }, { message: 'x'.repeat(2001) }]) {
      await expect(new IssueEvent({ ...base, ...invalid }).validate()).rejects.toThrow();
    }
  });
});

describe('status backfill service (memory database only; CLI is never run)', () => {
  it('counts only by default and applies only to missing statuses', async () => {
    const userId = new mongoose.Types.ObjectId();
    const missing = await Issue.create({ ...payload, userId });
    const resolved = await Issue.create({ ...payload, userId, status: 'Resolved', resolution: { remarks: 'Fixed', evidenceUrl: '/evidence.jpg', resolvedBy: userId, resolvedAt: new Date() } });
    await Issue.updateOne({ _id: missing._id }, { $unset: { status: 1 } });
    expect(await backfillIssueStatus()).toBe(1);
    expect((await Issue.collection.findOne({ _id: missing._id }))?.status).toBeUndefined();
    expect(await backfillIssueStatus(true)).toBe(1);
    expect((await Issue.collection.findOne({ _id: missing._id }))?.status).toBe('Reported');
    expect((await Issue.findById(resolved._id))?.status).toBe('Resolved');
    expect(await backfillIssueStatus(true)).toBe(0);
  });
});
