import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { readdir, writeFile, rm, mkdtemp, symlink } from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { Issue } from '../models/Issue.js';
import { IssueEvent } from '../models/IssueEvent.js';
import { detectImageType } from '../services/uploads.js';
import { evidencePath } from '../services/issueWorkflow.js';
import { actors, clearFixtures, fixtureIssue, setupGovernmentTest } from './governmentTestSupport.js';

const signatures = {
  jpg: Buffer.from([255, 216, 255, 224, 0, 16, 74, 70, 73, 70, 0, 1]),
  png: Buffer.from([137, 80, 78, 71, 13, 10, 26, 10, 0, 0, 0, 0]),
  webp: Buffer.from('RIFF0000WEBP'), gif: Buffer.from('GIF89a000000'),
};
let env: Awaited<ReturnType<typeof setupGovernmentTest>>, users: Awaited<ReturnType<typeof actors>>;
beforeAll(async () => { env = await setupGovernmentTest(); });
beforeEach(async () => { users = await actors(); });
afterEach(async () => {
  await clearFixtures();
  for (const filename of await readdir(env.uploadsDirectory)) await rm(path.join(env.uploadsDirectory, filename), { recursive: true, force: true });
});
afterAll(async () => { await env.close(); });
function multipart(bytes: Buffer, filename = 'photo.jpg', type = 'image/jpeg', field = 'image') {
  const body = new FormData(); body.append(field, new Blob([new Uint8Array(bytes)], { type }), filename); return body;
}

describe('content signatures', () => {
  it.each(Object.entries(signatures))('detects %s', (type, bytes) => { expect(detectImageType(bytes)).toBe(type); });
  it.each([Buffer.from('RIFF0000WAVE'), Buffer.from('RIFF'), Buffer.from(Buffer.from('RIFF0000WEBP').map(byte => byte | 128)), Buffer.from('00000000WEBP'), Buffer.alloc(0), Buffer.from('<svg/>')])('rejects incomplete or non-image signatures', bytes => {
    expect(detectImageType(bytes)).toBeUndefined();
  });
});

describe('evidence uploads and static serving', () => {
  it('enforces authentication and government role before writing a file', async () => {
    for (const [token, status] of [[undefined, 401], [users.citizenToken, 403]] as const) {
      expect((await env.request('/api/government/uploads/evidence', 'POST', multipart(signatures.png), token)).status).toBe(status);
    }
    expect(await readdir(env.uploadsDirectory)).toEqual([]);
  });
  it.each(['jpg', 'png', 'webp'] as const)('accepts detected %s, derives its extension and serves both public URLs with nosniff', async type => {
    const result = await env.request('/api/government/uploads/evidence', 'POST', multipart(signatures[type], 'untrusted.gif', 'image/gif'), users.governmentToken);
    expect(result.status).toBe(200);
    expect(result.body.url).toMatch(new RegExp(`^/api/uploads/evidence-[a-f0-9-]+\\.${type}$`));
    for (const url of [result.body.url, result.body.url.replace('/api/uploads/', '/uploads/')]) {
      const served = await env.request(url);
      expect(served.status).toBe(200); expect(served.headers.get('x-content-type-options')).toBe('nosniff');
      expect(served.body).toEqual(signatures[type]);
    }
  });
  it.each([signatures.gif, Buffer.from('<svg/>'), Buffer.from('not an image'), Buffer.from('RIFF0000WAVE')])('rejects fake/unsupported content and deletes the saved file', async bytes => {
    const result = await env.request('/api/government/uploads/evidence', 'POST', multipart(bytes), users.governmentToken);
    expect(result.status).toBe(400); expect(await readdir(env.uploadsDirectory)).toEqual([]);
  });
  it('rejects over 5 MB and removes partial files', async () => {
    const bytes = Buffer.alloc(5 * 1024 * 1024 + 1); signatures.png.copy(bytes);
    const result = await env.request('/api/government/uploads/evidence', 'POST', multipart(bytes, 'photo.png', 'image/png'), users.governmentToken);
    expect(result.status).toBe(413); expect(await readdir(env.uploadsDirectory)).toEqual([]);
  });
  it('accepts exactly 5 MB', async () => {
    const bytes = Buffer.alloc(5 * 1024 * 1024); signatures.png.copy(bytes);
    expect((await env.request('/api/government/uploads/evidence', 'POST', multipart(bytes), users.governmentToken)).status).toBe(200);
  });
  it('rejects additional files and a wrong field without leaving files behind', async () => {
    const body = multipart(signatures.png); body.append('image', new Blob([new Uint8Array(signatures.png)]), 'second.png');
    expect((await env.request('/api/government/uploads/evidence', 'POST', body, users.governmentToken)).status).toBe(400);
    expect((await env.request('/api/government/uploads/evidence', 'POST', multipart(signatures.png, 'a.png', 'image/png', 'photo'), users.governmentToken)).status).toBe(400);
    expect(await readdir(env.uploadsDirectory)).toEqual([]);
  });
});

describe('citizen upload compatibility', () => {
  it.each(Object.entries(signatures))('preserves %s support and response shape, with a detected extension', async (type, bytes) => {
    const res = await env.request('/api/upload', 'POST', multipart(bytes, 'untrusted.jpg', 'image/jpeg'), users.citizenToken);
    expect(res.status).toBe(200);
    expect(Object.keys(res.body).sort()).toEqual(['filename', 'imageUrl', 'message']);
    expect(res.body.filename).toMatch(new RegExp(`^issue-[a-f0-9-]+\\.${type}$`));
    expect(res.body.imageUrl).toBe(`/uploads/${res.body.filename}`);
    expect((await env.request(res.body.imageUrl)).body).toEqual(bytes);
  });
  it('rejects disguised non-image content and deletes it', async () => {
    expect((await env.request('/api/upload', 'POST', multipart(Buffer.from('fake jpg')), users.citizenToken)).status).toBe(400);
    expect(await readdir(env.uploadsDirectory)).toEqual([]);
  });
  it('keeps the 10 MB limit, not the evidence limit', async () => {
    const accepted = Buffer.alloc(6 * 1024 * 1024); signatures.png.copy(accepted);
    expect((await env.request('/api/upload', 'POST', multipart(accepted), users.citizenToken)).status).toBe(200);
    const tooLarge = Buffer.alloc(10 * 1024 * 1024 + 1); signatures.png.copy(tooLarge);
    expect((await env.request('/api/upload', 'POST', multipart(tooLarge), users.citizenToken)).status).toBe(413);
    expect(await readdir(env.uploadsDirectory)).toHaveLength(1);
  });
});

describe('safe evidence resolution', () => {
  it.each(['/uploads/evidence-repair.png', '/api/uploads/evidence-repair.png'])('canonicalizes %s in the issue and event', async evidenceUrl => {
    await writeFile(path.join(env.uploadsDirectory, 'evidence-repair.png'), signatures.png);
    const issue = await Issue.create(fixtureIssue(users.citizen._id, { status: 'Acknowledged' }));
    const res = await env.request(`/api/government/issues/${issue._id}/resolve`, 'POST', { remarks: 'The road has been repaired.', evidenceUrl }, users.governmentToken);
    expect(res.status).toBe(200);
    expect(res.body.issue.resolution.evidenceUrl).toBe('/api/uploads/evidence-repair.png');
    expect((await IssueEvent.findOne())?.evidenceUrl).toBe('/api/uploads/evidence-repair.png');
  });
  it.each(['/uploads/evidence-missing.png', '/api/uploads/issue-citizen.png', '/uploads/../evidence-repair.png', '/uploads/%2e%2e/evidence-repair.png'])('rejects nonexistent, non-evidence or traversal path %s', async evidenceUrl => {
    await writeFile(path.join(env.uploadsDirectory, 'issue-citizen.png'), signatures.png);
    const issue = await Issue.create(fixtureIssue(users.citizen._id, { status: 'Acknowledged' }));
    expect((await env.request(`/api/government/issues/${issue._id}/resolve`, 'POST', { remarks: 'The road has been repaired.', evidenceUrl }, users.governmentToken)).status).toBe(400);
    expect((await Issue.findById(issue._id))?.status).toBe('Acknowledged');
  });
  it('rejects a symlink escape', async () => {
    const outside = await mkdtemp(path.join(os.tmpdir(), 'civic-outside-'));
    try {
      const file = path.join(outside, 'outside.png'); await writeFile(file, signatures.png);
      await symlink(file, path.join(env.uploadsDirectory, 'evidence-link.png'));
      const issue = await Issue.create(fixtureIssue(users.citizen._id, { status: 'In Progress' }));
      expect((await env.request(`/api/government/issues/${issue._id}/resolve`, 'POST', { remarks: 'The road has been repaired.', evidenceUrl: '/uploads/evidence-link.png' }, users.governmentToken)).status).toBe(400);
    } finally { await rm(outside, { recursive: true, force: true }); }
  });
  it('enforces the 500-character string limit before file lookup', () => {
    expect(evidencePath('/uploads/' + 'a'.repeat(491))).toHaveLength(500);
    expect(() => evidencePath('/uploads/' + 'a'.repeat(492))).toThrow();
  });
  it.each(['a\\b', 'a b', 'a\tb', 'a\nb', 'a\u0000b', 'a\u007fb', 'a%20b', 'a%00b'])('rejects separators, whitespace and controls', fragment => {
    expect(() => evidencePath(`/uploads/evidence-${fragment}.png`)).toThrow();
  });
});
