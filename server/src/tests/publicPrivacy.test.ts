import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import mongoose from 'mongoose';
import { Issue } from '../models/Issue.js';
import { User } from '../models/User.js';
import { generateToken } from '../middleware/auth.js';
import { actors, clearFixtures, fixtureIssue, setupGovernmentTest } from './governmentTestSupport.js';

let env: Awaited<ReturnType<typeof setupGovernmentTest>>, users: Awaited<ReturnType<typeof actors>>;
beforeAll(async () => { env = await setupGovernmentTest(); });
beforeEach(async () => { users = await actors(); });
afterEach(async () => { vi.restoreAllMocks(); await clearFixtures(); });
afterAll(async () => { await env.close(); });
function privateFieldsAbsent(issue: any) {
  expect(Object.keys(issue.userId).sort()).toEqual(['_id', 'avatar', 'name']);
  expect(JSON.stringify(issue)).not.toContain('private@example.test');
  expect(issue.userId).not.toHaveProperty('email'); expect(issue.userId).not.toHaveProperty('googleId');
  expect(issue.userId).not.toHaveProperty('password'); expect(issue).toHaveProperty('upvotedBy');
  if (issue.resolution) expect(issue.resolution).not.toHaveProperty('resolvedBy');
}
describe('public issue privacy and optional authentication', () => {
  it('trims reporter fields in list/detail/create/upvote while retaining client fields', async () => {
    const created = await env.request('/api/issues', 'POST', fixtureIssue(users.citizen._id), users.citizenToken);
    expect(created.status).toBe(201); privateFieldsAbsent(created.body.issue);
    const id = created.body.issue._id;
    const upvote = await env.request(`/api/issues/${id}/upvote`, 'POST', {}, users.citizenToken);
    expect(upvote.status).toBe(200); privateFieldsAbsent(upvote.body.issue); expect(upvote.body.issue.hasUpvoted).toBe(true);
    const list = await env.request('/api/issues', 'GET', undefined, users.citizenToken);
    privateFieldsAbsent(list.body[0]); expect(list.body[0].hasUpvoted).toBe(true);
    const detail = await env.request(`/api/issues/${id}`, 'GET', undefined, users.citizenToken);
    privateFieldsAbsent(detail.body); expect(detail.body.hasUpvoted).toBe(true);
  });
  it('returns false for anonymous/non-voting viewers and invalid or expired credentials', async () => {
    const issue = await Issue.create(fixtureIssue(users.citizen._id, { upvotedBy: [users.citizen._id], upvotes: 1 }));
    const deletedToken = generateToken(String(new mongoose.Types.ObjectId()));
    for (const token of [undefined, 'invalid-token', generateToken(String(users.citizen._id), -1), users.governmentToken, deletedToken]) {
      for (const url of ['/api/issues', `/api/issues/${issue._id}`]) {
        const res = await env.request(url, 'GET', undefined, token);
        expect(res.status).toBe(200);
        expect((Array.isArray(res.body) ? res.body[0] : res.body).hasUpvoted).toBe(false);
      }
    }
  });
  it('optionalAuth public GETs perform no writes or quota resets', async () => {
    const issue = await Issue.create(fixtureIssue(users.citizen._id));
    await User.updateOne({ _id: users.citizen._id }, { $set: { lastResetYear: new Date().getFullYear() - 1, postsCountYear: 7, upvotesCountYear: 9 } });
    const before = await User.collection.findOne({ _id: users.citizen._id });
    const save = vi.spyOn(User.prototype, 'save');
    const update = vi.spyOn(User, 'updateOne');
    for (const url of ['/api/issues', `/api/issues/${issue._id}`]) {
      expect((await env.request(url, 'GET', undefined, users.citizenToken)).status).toBe(200);
    }
    const after = await User.collection.findOne({ _id: users.citizen._id });
    for (const key of ['updatedAt', 'lastResetYear', 'postsCountYear', 'upvotesCountYear']) expect(after?.[key]).toEqual(before?.[key]);
    expect(save).not.toHaveBeenCalled(); expect(update).not.toHaveBeenCalled();
  });
  it('exposes status and resolution remarks/evidence/date without resolver identity', async () => {
    const resolvedAt = new Date('2026-01-01');
    const issue = await Issue.create(fixtureIssue(users.citizen._id, { status: 'Resolved', resolution: { remarks: 'Repair is complete.', evidenceUrl: '/api/uploads/evidence-photo.png', resolvedAt, resolvedBy: users.official._id } }));
    for (const url of ['/api/issues', `/api/issues/${issue._id}`]) {
      const res = await env.request(url); const item = Array.isArray(res.body) ? res.body[0] : res.body;
      expect(item.status).toBe('Resolved');
      expect(item.resolution).toEqual({ remarks: 'Repair is complete.', evidenceUrl: '/api/uploads/evidence-photo.png', resolvedAt: resolvedAt.toISOString() });
      privateFieldsAbsent(item);
    }
  });
  it('native no-role user can create and upvote through authenticated routes', async () => {
    const id = new mongoose.Types.ObjectId();
    await User.collection.insertOne({ _id: id, name: 'Legacy resident', email: 'raw@example.test', postsCountYear: 0, upvotesCountYear: 0, lastResetYear: new Date().getFullYear(), createdAt: new Date(), updatedAt: new Date() });
    expect(await User.collection.findOne({ _id: id })).not.toHaveProperty('role');
    const token = generateToken(String(id));
    const create = await env.request('/api/issues', 'POST', fixtureIssue(id), token);
    expect(create.status).toBe(201);
    expect((await env.request(`/api/issues/${create.body.issue._id}/upvote`, 'POST', {}, token)).status).toBe(200);
    expect((await User.findById(id))?.postsCountYear).toBe(1);
    expect((await User.findById(id))?.upvotesCountYear).toBe(1);
  });
});
