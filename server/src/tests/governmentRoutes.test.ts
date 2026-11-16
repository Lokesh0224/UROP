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
const protectedRoutes = [
  ['GET', '/issues'], ['GET', '/issues/:id'], ['PATCH', '/issues/:id/status'],
  ['POST', '/issues/:id/comments'], ['POST', '/issues/:id/resolve'], ['POST', '/uploads/evidence'],
];
const id = new mongoose.Types.ObjectId().toString();
describe('government authorization and IDs', () => {
  it.each(protectedRoutes)('%s %s requires a government role', async (method, path) => {
    const url = '/api/government' + path.replace(':id', id);
    expect((await env.request(url, method, method === 'GET' ? undefined : {})).status).toBe(401);
    expect((await env.request(url, method, method === 'GET' ? undefined : {}, users.citizenToken)).status).toBe(403);
  });
  it.each(protectedRoutes.filter(([, path]) => path.includes(':id')))('%s %s validates ObjectId', async (method, path) => {
    expect((await env.request('/api/government' + path.replace(':id', 'malformed'), method,
      method === 'GET' ? undefined : {}, users.governmentToken)).status).toBe(400);
  });
  it('blocks government citizen actions and preserves citizen creation/upvoting', async () => {
    const body = fixtureIssue(users.citizen._id);
    expect((await env.request('/api/issues', 'POST', body, users.governmentToken)).status).toBe(403);
    const created = await env.request('/api/issues', 'POST', body, users.citizenToken);
    expect(created.status).toBe(201);
    const path = `/api/issues/${created.body.issue._id}/upvote`;
    expect((await env.request(path, 'POST', {}, users.governmentToken)).status).toBe(403);
    expect((await env.request(path, 'POST', {}, users.citizenToken)).status).toBe(200);
  });
  it.each([['GET', '/api/issues/malformed'], ['GET', '/api/issues/malformed/events'], ['POST', '/api/issues/malformed/upvote']])('validates existing public :id route %s %s', async (method, path) => {
    expect((await env.request(path, method, method === 'GET' ? undefined : {}, users.citizenToken)).status).toBe(400);
  });
});

describe('government issue list and detail', () => {
  it('filters status including legacy missing status and excludes samples', async () => {
    const reported = await Issue.create(fixtureIssue(users.citizen._id));
    const legacy = await Issue.create(fixtureIssue(users.citizen._id));
    await Issue.updateOne({ _id: legacy._id }, { $unset: { status: 1 } });
    await Issue.create(fixtureIssue(users.citizen._id, { status: 'Closed' }));
    await Issue.create(fixtureIssue(users.citizen._id, { isSample: true }));
    const res = await env.request('/api/government/issues?status=Reported', 'GET', undefined, users.governmentToken);
    expect(res.status).toBe(200); expect(res.body.total).toBe(2);
    expect(res.body.issues.map((issue: any) => issue._id).sort()).toEqual([String(reported._id), String(legacy._id)].sort());
    expect(res.body.issues.every((issue: any) => issue.status === 'Reported')).toBe(true);
    const closed = await env.request('/api/government/issues?status=Closed', 'GET', undefined, users.governmentToken);
    expect(closed.body.total).toBe(1);
  });
  it('combines category, severity, state, city and escaped description search', async () => {
    await Issue.create(fixtureIssue(users.citizen._id, { description: 'Road has literal .* near the park' }));
    await Issue.create(fixtureIssue(users.citizen._id, { severity: 'Low', description: 'Ordinary report near the park' }));
    const q = new URLSearchParams({ category: 'Infrastructure', severity: 'High', state: 'Tamil Nadu', city: 'Chennai', q: '.*' });
    const result = await env.request(`/api/government/issues?${q}`, 'GET', undefined, users.governmentToken);
    expect(result.status).toBe(200); expect(result.body.total).toBe(1);
    for (const [key, value] of [['category', 'Other'], ['severity', 'Medium'], ['state', 'Other'], ['city', 'Other']]) {
      const filters = new URLSearchParams(q); filters.set(key, value);
      expect((await env.request(`/api/government/issues?${filters}`, 'GET', undefined, users.governmentToken)).body.total).toBe(0);
    }
  });
  it('paginates with stable sorting and clamps limit to 50', async () => {
    const old = await Issue.create(fixtureIssue(users.citizen._id, { createdAt: new Date('2025-01-01'), upvotes: 10 }));
    const newest = await Issue.create(fixtureIssue(users.citizen._id, { createdAt: new Date('2026-01-01'), upvotes: 1 }));
    const defaults = await env.request('/api/government/issues', 'GET', undefined, users.governmentToken);
    expect(defaults.body).toMatchObject({ page: 1, limit: 20, total: 2, totalPages: 1 });
    expect(defaults.body.issues[0]._id).toBe(String(newest._id));
    const second = await env.request('/api/government/issues?page=2&limit=1', 'GET', undefined, users.governmentToken);
    expect(second.body).toMatchObject({ page: 2, limit: 1, total: 2, totalPages: 2 });
    expect(second.body.issues[0]._id).toBe(String(old._id));
    for (const sort of ['oldest', 'upvotes']) {
      const res = await env.request(`/api/government/issues?sort=${sort}&limit=999`, 'GET', undefined, users.governmentToken);
      expect(res.body.limit).toBe(50); expect(res.body.issues[0]._id).toBe(String(old._id));
    }
    expect((await env.request('/api/government/issues?page=100', 'GET', undefined, users.governmentToken)).body.issues).toEqual([]);
  });
  it.each(['page=0', 'page=-1', 'page=1.5', 'page=NaN', 'limit=0', 'limit=-1', 'limit=bad', 'sort=bad', 'sort=toString', 'status=bad', 'severity=Critical', 'city[x]=a', 'page=1&page=2'])('rejects invalid list query %s', async query => {
    expect((await env.request(`/api/government/issues?${query}`, 'GET', undefined, users.governmentToken)).status).toBe(400);
  });
  it('caps escaped q length at 100 characters', async () => {
    for (const [q, expected] of [['a'.repeat(100), 200], ['a'.repeat(101), 400], ['.'.repeat(50), 200], ['.'.repeat(51), 400]] as const) {
      const res = await env.request(`/api/government/issues?${new URLSearchParams({ q })}`, 'GET', undefined, users.governmentToken);
      expect(res.status).toBe(expected);
    }
  });
  it('exposes reporter name only and actor name/role without private fields', async () => {
    const issue = await Issue.create(fixtureIssue(users.citizen._id, { upvotedBy: [users.citizen._id] }));
    await IssueEvent.create({ issueId: issue._id, actorId: users.official._id, actorRole: 'government', type: 'official_comment', message: 'Official update' });
    const detail = await env.request(`/api/government/issues/${issue._id}`, 'GET', undefined, users.governmentToken);
    expect(detail.status).toBe(200);
    expect(detail.body.issue.userId).toEqual({ name: 'Reporter' });
    expect(detail.body.issue).not.toHaveProperty('upvotedBy');
    expect(detail.body.events[0].actorId).toEqual({ name: 'Official', role: 'government' });
    for (const text of ['private@example.test', 'official@example.test', 'private-google', 'not-a-real-hash', 'upvotedBy', 'password']) {
      expect(JSON.stringify(detail.body)).not.toContain(text);
    }
    const list = await env.request('/api/government/issues', 'GET', undefined, users.governmentToken);
    expect(list.body.issues[0].userId).toEqual({ name: 'Reporter' });
    expect(list.body.issues[0]).not.toHaveProperty('upvotedBy');
  });
  it.each(['missing', 'sample'])('returns 404 for %s issues on every government detail/mutation route', async kind => {
    const issue = kind === 'sample' ? await Issue.create(fixtureIssue(users.citizen._id, { isSample: true })) : { _id: new mongoose.Types.ObjectId() };
    for (const [method, route, body] of [
      ['GET', '', undefined], ['PATCH', '/status', { status: 'Acknowledged' }],
      ['POST', '/comments', { message: 'Official update' }], ['POST', '/resolve', { remarks: 'The road repair is complete.' }],
    ] as const) {
      expect((await env.request(`/api/government/issues/${issue._id}${route}`, method, body, users.governmentToken)).status).toBe(404);
    }
  });
});
