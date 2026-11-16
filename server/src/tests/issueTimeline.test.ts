import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import mongoose from 'mongoose';
import { Issue } from '../models/Issue.js';
import { IssueEvent } from '../models/IssueEvent.js';
import { actors, clearFixtures, fixtureIssue, setupGovernmentTest } from './governmentTestSupport.js';
let env: Awaited<ReturnType<typeof setupGovernmentTest>>, users: Awaited<ReturnType<typeof actors>>;
beforeAll(async () => { env = await setupGovernmentTest(); });
beforeEach(async () => { users = await actors(); });
afterEach(clearFixtures);
afterAll(async () => { await env.close(); });
describe('public timeline', () => {
  it('whitelists fields, removes all actor identities, and orders oldest first', async () => {
    const issue = await Issue.create(fixtureIssue(users.citizen._id));
    await IssueEvent.create({ issueId: issue._id, actorId: users.official._id, actorRole: 'government', type: 'status_change', fromStatus: 'Reported', toStatus: 'Acknowledged', message: 'Acknowledged', evidenceUrl: '/uploads/a.jpg', createdAt: new Date('2026-01-02') });
    await IssueEvent.create({ issueId: issue._id, actorId: users.citizen._id, actorRole: 'citizen', type: 'created', toStatus: 'Reported', createdAt: new Date('2026-01-01') });
    const res = await env.request(`/api/issues/${issue._id}/events`);
    expect(res.status).toBe(200); expect(res.body.map((e: any) => e.type)).toEqual(['created', 'status_change']);
    const allowed = ['type', 'fromStatus', 'toStatus', 'message', 'evidenceUrl', 'createdAt', 'actorRole'];
    for (const event of res.body) expect(Object.keys(event).every(key => allowed.includes(key))).toBe(true);
    expect(Object.keys(res.body[1]).sort()).toEqual(allowed.sort());
    expect(JSON.stringify(res.body)).not.toContain(String(users.official._id));
    expect(JSON.stringify(res.body)).not.toContain('Official');
    const detail = await env.request(`/api/government/issues/${issue._id}`, 'GET', undefined, users.governmentToken);
    expect(detail.body.events.map((e: any) => e.type)).toEqual(['created', 'status_change']);
    const publicDetail = await env.request(`/api/issues/${issue._id}`);
    expect(publicDetail.body.userId.email).toBe('private@example.test');
    expect(publicDetail.body).toHaveProperty('upvotedBy');
  });
  it('returns an empty list for samples even if events exist', async () => {
    const issue = await Issue.create(fixtureIssue(users.citizen._id, { isSample: true }));
    await IssueEvent.create({ issueId: issue._id, actorId: users.citizen._id, actorRole: 'citizen', type: 'created' });
    const res = await env.request(`/api/issues/${issue._id}/events`);
    expect(res.status).toBe(200); expect(res.body).toEqual([]);
  });
  it('returns 404 for missing issues', async () => {
    expect((await env.request(`/api/issues/${new mongoose.Types.ObjectId()}/events`)).status).toBe(404);
  });
});
