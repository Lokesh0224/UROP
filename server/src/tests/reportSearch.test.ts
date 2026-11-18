import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { nextReportReference } from '../services/reportReference.js';
import { Issue } from '../models/Issue.js';
import { actors, clearFixtures, fixtureIssue, setupGovernmentTest } from './governmentTestSupport.js';

let env: Awaited<ReturnType<typeof setupGovernmentTest>>;
beforeAll(async () => { env = await setupGovernmentTest(); });
afterEach(clearFixtures);
afterAll(async () => { await env?.close(); });

describe('report search', () => {
  it('matches government references exactly and preserves status filters', async () => {
    const user = await actors();
    const target = await Issue.create(fixtureIssue(user.citizen._id, { reference: 'AP-1234', status: 'Reported' }));
    await Issue.create(fixtureIssue(user.citizen._id, { reference: 'AP-12345', status: 'Closed' }));
    for (const q of ['AP-1234', 'ap-1234', 'AP1234']) {
      const result = await env.request(`/api/government/issues?q=${q}`, 'GET', undefined, user.governmentToken);
      expect(result.status).toBe(200);
      expect(result.body.issues.map((item: any) => item._id)).toEqual([String(target._id)]);
      expect(result.body.issues[0].reference).toBe('AP-1234');
    }
    const excluded = await env.request('/api/government/issues?q=AP-1234&status=Closed', 'GET', undefined, user.governmentToken);
    expect(excluded.body.total).toBe(0);
  });
  it('allocates unique references during simultaneous submissions', async () => {
    const references = await Promise.all(Array.from({ length: 12 }, () => nextReportReference()));
    expect(new Set(references).size).toBe(12);
    expect(references.every(value => /^AP-\d{4,}$/.test(value))).toBe(true);
  });
  it('finds a reference in suggestions and full results without matching another report', async () => {
    const user = await actors();
    const reference = await nextReportReference();
    const match = await Issue.create(fixtureIssue(user.citizen._id, { reference }));
    await Issue.create(fixtureIssue(user.citizen._id));
    for (const route of ['/api/issues/search', '/api/issues']) {
      for (const query of [reference, reference.toLowerCase(), reference.replace('-', '')]) {
        const result = await env.request(`${route}?q=${encodeURIComponent(query)}`);
        expect(result.status).toBe(200);
        expect(result.body.map((item: any) => item._id)).toEqual([String(match._id)]);
        expect(result.body[0].reference).toBe(reference);
      }
    }
  });
  it('assigns a public reference when a citizen creates a report', async () => {
    const user = await actors();
    const result = await env.request('/api/issues', 'POST', fixtureIssue(user.citizen._id), user.citizenToken);
    expect(result.status).toBe(201);
    expect(result.body.issue.reference).toMatch(/^AP-\d{4,}$/);
    const saved = await Issue.findById(result.body.issue._id);
    expect(saved?.reference).toBe(result.body.issue.reference);
  });
  it('matches words across description, category and location, with the same results in the feed', async () => {
    const user = await actors();
    const match = await Issue.create(fixtureIssue(user.citizen._id));
    await Issue.create(fixtureIssue(user.citizen._id, { description: 'Overflowing garbage bins beside the market.', category: 'Sanitation', label: 'Waste' }));
    for (const path of ['/api/issues/search?q=POTHOLE%20adyar', '/api/issues?q=POTHOLE%20adyar']) {
      const res = await env.request(path);
      expect(res.status).toBe(200);
      expect(res.body.map((item: any) => item._id)).toEqual([String(match._id)]);
    }
  });
  it('treats regex characters as literal search text', async () => {
    const user = await actors();
    await Issue.create(fixtureIssue(user.citizen._id, { description: 'A damaged [pump] near the main road.' }));
    expect((await env.request('/api/issues/search?q=%5Bpump%5D')).body).toHaveLength(1);
    expect((await env.request('/api/issues/search?q=.*')).body).toEqual([]);
  });
  it('returns at most five real reports and excludes private account fields', async () => {
    const user = await actors();
    await Issue.insertMany(Array.from({ length: 7 }, (_, index) => fixtureIssue(user.citizen._id, { description: `Road damage at bus stop number ${index}.` })));
    await Issue.create(fixtureIssue(user.citizen._id, { isSample: true }));
    const res = await env.request('/api/issues/search?q=road');
    expect(res.body).toHaveLength(5);
    for (const item of res.body) {
      expect(item.userId).toBeUndefined();
      expect(item.email).toBeUndefined();
      expect(item.location.latitude).toBeUndefined();
    }
  });
  it('rejects oversized or structured queries', async () => {
    for (const route of ['/api/issues/search', '/api/issues']) {
      for (const query of ['q=' + 'a'.repeat(101), 'q[]=road']) expect((await env.request(`${route}?${query}`)).status).toBe(400);
    }
  });
  it('does not return arbitrary suggestions for an empty or one-character query', async () => {
    for (const query of ['', '?q=a', '?q=%20%20']) expect((await env.request('/api/issues/search' + query)).body).toEqual([]);
  });
});
