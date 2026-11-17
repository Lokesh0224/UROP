import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { Issue } from '../models/Issue.js';
import { User } from '../models/User.js';
import { upvoteIssue, createCheckDuplicatesHandler } from '../controllers/issue.controller.js';

describe('sample complaint provenance', () => {
  let db: MongoMemoryServer;
  beforeAll(async () => {
    db = await MongoMemoryServer.create();
    await mongoose.connect(db.getUri());
    await Issue.init(); // Geospatial duplicate queries require the completed index.
  });
  afterAll(async () => { await mongoose.disconnect(); await db?.stop(); });

  beforeAll(async () => {
    const resident = await User.create({ name: 'Test Resident', email: 'resident@example.test' });
    await Issue.create({ userId: resident._id, isSample: true, category: 'Public Safety', label: 'Streetlight', description: 'Broken streetlight near the main bus station.', severity: 'High', location: { latitude: 13, longitude: 80, country: 'India', state: 'Tamil Nadu', district: 'Chennai', city: 'Chennai', locality: 'Adyar' } });
  });

  it('never spends a resident quota on a sample upvote', async () => {
    const sample = await Issue.findOne({ isSample: true });
    const resident = await User.findOne({ email: 'resident@example.test' });
    if (!sample || !resident) throw new Error('Missing test fixtures');
    const response = { status: vi.fn().mockReturnThis(), json: vi.fn() };
    await upvoteIssue({ user: resident, params: { id: String(sample._id) } } as never, response as never);
    expect(response.status).toHaveBeenCalledWith(400);
    expect((await User.findById(resident._id))?.upvotesCountYear).toBe(0);
  });

  it('does not suggest illustrative records as duplicates of real complaints', async () => {
    const sample = await Issue.findOne({ isSample: true, category: 'Public Safety' });
    if (!sample) throw new Error('Missing sample fixture');
    const scoreDuplicates = vi.fn();
    const response = { status: vi.fn().mockReturnThis(), json: vi.fn() };
    await createCheckDuplicatesHandler({ scoreDuplicates })({
      user: { _id: new mongoose.Types.ObjectId() },
      body: { category: sample.category, label: sample.label, description: sample.description, location: sample.location },
    } as never, response as never, vi.fn());
    expect(response.status).toHaveBeenCalledWith(200);
    expect(response.json).toHaveBeenCalledWith(expect.objectContaining({ tier: 'none', aiStatus: 'not_needed' }));
    expect(scoreDuplicates).not.toHaveBeenCalled();
  });
});
