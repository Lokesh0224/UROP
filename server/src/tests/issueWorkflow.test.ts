import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { writeFile } from 'node:fs/promises';
import path from 'node:path';
import { Issue } from '../models/Issue.js';
import { IssueEvent } from '../models/IssueEvent.js';
import { ALLOWED_TRANSITIONS, ISSUE_STATUSES } from '../services/issueStatus.js';
import * as query from '../services/issueQuery.js';
import { changeIssueStatus } from '../services/issueWorkflow.js';
import { actors, clearFixtures, fixtureIssue, setupGovernmentTest } from './governmentTestSupport.js';

let env: Awaited<ReturnType<typeof setupGovernmentTest>>, users: Awaited<ReturnType<typeof actors>>;
beforeAll(async () => { env = await setupGovernmentTest(); });
beforeEach(async () => { users = await actors(); await writeFile(path.join(env.uploadsDirectory, 'evidence-repair.jpg'), Buffer.from([255, 216, 255])); });
afterEach(async () => { vi.restoreAllMocks(); await clearFixtures(); });
afterAll(async () => { await env.close(); });
const transitions = ISSUE_STATUSES.flatMap(from => ISSUE_STATUSES.map(to => ({ from, to })));

describe('status changes', () => {
  it.each(transitions)('$from -> $to through status endpoint', async ({ from, to }) => {
    const issue = await Issue.create(fixtureIssue(users.citizen._id, { status: from }));
    const res = await env.request(`/api/government/issues/${issue._id}/status`, 'PATCH', { status: to, message: '  Official status update  ' }, users.governmentToken);
    const allowed = to !== 'Resolved' && ALLOWED_TRANSITIONS[from].includes(to as never);
    expect(res.status).toBe(allowed ? 200 : 409);
    if (allowed) {
      expect(res.body.issue.status).toBe(to);
      const event = await IssueEvent.findOne({ issueId: issue._id });
      expect(event).toMatchObject({ type: 'status_change', fromStatus: from, toStatus: to, actorRole: 'government', message: 'Official status update' });
      expect(String(event!.actorId)).toBe(String(users.official._id));
    } else {
      expect(res.body.message).toContain('Allowed next statuses:');
      expect(await IssueEvent.countDocuments()).toBe(0);
    }
  });
  it('allows a legacy missing status to transition as Reported', async () => {
    const issue = await Issue.create(fixtureIssue(users.citizen._id));
    await Issue.updateOne({ _id: issue._id }, { $unset: { status: 1, __v: 1 } });
    const res = await env.request(`/api/government/issues/${issue._id}/status`, 'PATCH', { status: 'Acknowledged' }, users.governmentToken);
    expect(res.status).toBe(200);
    expect((await IssueEvent.findOne())?.fromStatus).toBe('Reported');
  });
  it.each([{ status: 'Unknown' }, { status: 'Acknowledged', message: 'x'.repeat(2001) }, { status: 'Acknowledged', message: 3 }])('rejects invalid status/message bodies', async body => {
    const issue = await Issue.create(fixtureIssue(users.citizen._id));
    expect((await env.request(`/api/government/issues/${issue._id}/status`, 'PATCH', body, users.governmentToken)).status).toBe(400);
  });
  it('allows one winner for conflicting updates and reports current status', async () => {
    const issue = await Issue.create(fixtureIssue(users.citizen._id));
    const original = query.getMutableIssue;
    let reads = 0; let release!: () => void;
    const barrier = new Promise<void>(resolve => { release = resolve; });
    vi.spyOn(query, 'getMutableIssue').mockImplementation(async id => {
      const doc = await original(id);
      if (++reads <= 2) { if (reads === 2) release(); await barrier; }
      return doc;
    });
    const results = await Promise.allSettled([
      changeIssueStatus(String(issue._id), users.official._id, { status: 'Acknowledged' }),
      changeIssueStatus(String(issue._id), users.official._id, { status: 'Closed' }),
    ]);
    expect(results.filter(r => r.status === 'fulfilled')).toHaveLength(1);
    const failed = results.find(r => r.status === 'rejected') as PromiseRejectedResult;
    expect(failed.reason.status).toBe(409); expect(failed.reason.message).toContain('Current status:');
    expect(await IssueEvent.countDocuments()).toBe(1);
  });
  it('clears resolution when reopening', async () => {
    const issue = await Issue.create(fixtureIssue(users.citizen._id, { status: 'Resolved', resolution: { remarks: 'Previously repaired', resolvedBy: users.official._id } }));
    expect((await env.request(`/api/government/issues/${issue._id}/status`, 'PATCH', { status: 'In Progress' }, users.governmentToken)).status).toBe(200);
    expect((await Issue.findById(issue._id))?.resolution).toBeUndefined();
  });
  it('compensates event failure and restores the complete previous resolution on reopen', async () => {
    const issue = await Issue.create(fixtureIssue(users.citizen._id, { status: 'Resolved', resolution: { remarks: 'Previously repaired', evidenceUrl: '/uploads/old.jpg', resolvedBy: users.official._id, resolvedAt: new Date() } }));
    vi.spyOn(IssueEvent, 'create').mockRejectedValueOnce(new Error('history failed'));
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const res = await env.request(`/api/government/issues/${issue._id}/status`, 'PATCH', { status: 'In Progress' }, users.governmentToken);
    expect(res.status).toBe(500);
    const restored = await Issue.findById(issue._id);
    expect(restored?.status).toBe('Resolved');
    expect(restored?.resolution?.remarks).toBe('Previously repaired');
    expect(restored?.resolution?.evidenceUrl).toBe('/uploads/old.jpg');
    expect(await IssueEvent.countDocuments()).toBe(0);
  });
  it('does not overwrite an intervening update when compensation conflicts', async () => {
    const issue = await Issue.create(fixtureIssue(users.citizen._id));
    vi.spyOn(IssueEvent, 'create').mockImplementationOnce(async () => {
      await Issue.updateOne({ _id: issue._id }, { $set: { status: 'In Progress' }, $inc: { __v: 1 } });
      throw new Error('history failed');
    });
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    const res = await env.request(`/api/government/issues/${issue._id}/status`, 'PATCH', { status: 'Acknowledged' }, users.governmentToken);
    expect(res.status).toBe(500); expect((await Issue.findById(issue._id))?.status).toBe('In Progress');
    expect(log).toHaveBeenCalledWith('Issue event write failed; compensation conflicted.');
  });
});

describe('official comments', () => {
  it('records a trimmed comment on Closed without modifying status', async () => {
    const issue = await Issue.create(fixtureIssue(users.citizen._id, { status: 'Closed' }));
    const res = await env.request(`/api/government/issues/${issue._id}/comments`, 'POST', { message: '  Final official update  ' }, users.governmentToken);
    expect(res.status).toBe(201);
    expect((await IssueEvent.findOne())?.message).toBe('Final official update');
    expect((await Issue.findById(issue._id))?.status).toBe('Closed');
  });
  it.each([undefined, '', '   ', 'x'.repeat(2001), 42])('rejects invalid comment', async message => {
    const issue = await Issue.create(fixtureIssue(users.citizen._id));
    expect((await env.request(`/api/government/issues/${issue._id}/comments`, 'POST', { message }, users.governmentToken)).status).toBe(400);
    expect(await IssueEvent.countDocuments()).toBe(0);
  });
});

describe('resolutions', () => {
  it.each(ISSUE_STATUSES)('resolves only from permitted source %s', async status => {
    const issue = await Issue.create(fixtureIssue(users.citizen._id, { status }));
    const res = await env.request(`/api/government/issues/${issue._id}/resolve`, 'POST', { remarks: '  The road surface is fully repaired.  ', evidenceUrl: '/uploads/evidence-repair.jpg' }, users.governmentToken);
    const allowed = status === 'Acknowledged' || status === 'In Progress';
    expect(res.status).toBe(allowed ? 200 : 409);
    if (allowed) {
      expect(res.body.issue.resolution).toMatchObject({ remarks: 'The road surface is fully repaired.', evidenceUrl: '/api/uploads/evidence-repair.jpg', resolvedBy: String(users.official._id) });
      expect(res.body.issue.resolution.resolvedAt).toBeTruthy();
      expect(await IssueEvent.findOne()).toMatchObject({ type: 'resolution', fromStatus: status, toStatus: 'Resolved', message: 'The road surface is fully repaired.', evidenceUrl: '/api/uploads/evidence-repair.jpg' });
    }
  });
  it.each([undefined, '', ' too short ', 'x'.repeat(2001), 42])('rejects invalid remarks', async remarks => {
    const issue = await Issue.create(fixtureIssue(users.citizen._id, { status: 'Acknowledged' }));
    expect((await env.request(`/api/government/issues/${issue._id}/resolve`, 'POST', { remarks }, users.governmentToken)).status).toBe(400);
  });
  it.each(['https://evil.test/a.jpg', '../repair.jpg', '/uploads/../a.jpg', '/uploads/%2e%2e/a.jpg', '/uploads/%252e%252e/a.jpg', '/uploads/a\\b.jpg', '//uploads/a.jpg', '/api/uploads/a.jpg?x=y', '', 42])('rejects invalid evidence path %s', async evidenceUrl => {
    const issue = await Issue.create(fixtureIssue(users.citizen._id, { status: 'Acknowledged' }));
    expect((await env.request(`/api/government/issues/${issue._id}/resolve`, 'POST', { remarks: 'The road has been repaired.', evidenceUrl }, users.governmentToken)).status).toBe(400);
  });
  it.each([undefined, '/api/uploads/evidence-repair.jpg'])('accepts optional evidence %s', async evidenceUrl => {
    const issue = await Issue.create(fixtureIssue(users.citizen._id, { status: 'In Progress' }));
    expect((await env.request(`/api/government/issues/${issue._id}/resolve`, 'POST', { remarks: 'The road has been repaired.', evidenceUrl }, users.governmentToken)).status).toBe(200);
  });
  it('compensates failed resolution history without leaving resolution data', async () => {
    const issue = await Issue.create(fixtureIssue(users.citizen._id, { status: 'Acknowledged' }));
    vi.spyOn(IssueEvent, 'create').mockRejectedValueOnce(new Error('history failed'));
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const res = await env.request(`/api/government/issues/${issue._id}/resolve`, 'POST', { remarks: 'The road has been repaired.' }, users.governmentToken);
    expect(res.status).toBe(500);
    expect((await Issue.findById(issue._id))?.status).toBe('Acknowledged');
    expect((await Issue.findById(issue._id))?.resolution).toBeUndefined();
  });
});
