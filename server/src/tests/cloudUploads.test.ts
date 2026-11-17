import { afterEach, describe, expect, it, vi } from 'vitest';
import express from 'express';
import { mkdtemp, readdir, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import * as cloudStorage from '../services/cloudinary.js';
import { imageUpload, canonicalEvidenceUrl } from '../services/uploads.js';
import { evidencePath } from '../services/issueWorkflow.js';

const png = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
afterEach(() => { vi.restoreAllMocks(); vi.unstubAllEnvs(); });
async function upload(bytes: Buffer, prefix: 'issue' | 'evidence' = 'issue') {
  const directory = await mkdtemp(path.join(os.tmpdir(), 'cloud-upload-'));
  const app = express();
  app.post('/', imageUpload(directory, prefix, 1024, ['png']), (req, res) => res.json({ url: res.locals.uploadUrl }));
  const server = app.listen(0, '127.0.0.1');
  await new Promise<void>(resolve => server.once('listening', resolve));
  try {
    const address = server.address() as { port: number };
    const body = new FormData(); body.append('image', new Blob([new Uint8Array(bytes)]), 'photo.png');
    const response = await fetch(`http://127.0.0.1:${address.port}`, { method: 'POST', body });
    return { status: response.status, body: await response.json(), files: await readdir(directory) };
  } finally {
    await new Promise<void>((resolve, reject) => { server.close(error => error ? reject(error) : resolve()); server.closeAllConnections(); });
    await rm(directory, { recursive: true, force: true });
  }
}
describe('cloud uploads', () => {
  it.each(['issue', 'evidence'] as const)('stores %s images remotely without local files', async prefix => {
    vi.stubEnv('UPLOAD_STORAGE', 'cloudinary');
    const url = 'https://res.cloudinary.com/test/image/upload/v1/civic-sense/evidence-abc123.png';
    const spy = vi.spyOn(cloudStorage, 'uploadCloudImage').mockResolvedValue(url);
    expect(await upload(png, prefix)).toEqual({ status: 200, body: { url }, files: [] });
    expect(spy).toHaveBeenCalledWith(png, expect.stringMatching(new RegExp(`^${prefix}-.*\\.png$`)));
  });
  it('does not fall back to disk after a cloud failure', async () => {
    vi.stubEnv('UPLOAD_STORAGE', 'cloudinary');
    vi.spyOn(cloudStorage, 'uploadCloudImage').mockRejectedValue(new Error('Unavailable'));
    const result = await upload(png);
    expect(result.status).toBe(500); expect(result.files).toEqual([]);
  });
  it('rejects invalid content before contacting cloud storage', async () => {
    vi.stubEnv('UPLOAD_STORAGE', 'cloudinary');
    const spy = vi.spyOn(cloudStorage, 'uploadCloudImage');
    expect((await upload(Buffer.from('fake'))).status).toBe(400);
    expect(spy).not.toHaveBeenCalled();
  });
  it('accepts only evidence URLs from the configured cloud and folder', () => {
    vi.stubEnv('UPLOAD_STORAGE', 'cloudinary'); vi.stubEnv('CLOUDINARY_CLOUD_NAME', 'test');
    const url = 'https://res.cloudinary.com/test/image/upload/v1/civic-sense/evidence-abc123.png';
    expect(evidencePath(url)).toBe(url);
    for (const invalid of [url.replace('/test/', '/other/'), url.replace('evidence-', 'issue-'), url + '?x=1']) expect(() => evidencePath(invalid)).toThrow();
  });
  it('checks cloud evidence existence before accepting a resolution', async () => {
    const url = 'https://res.cloudinary.com/test/image/upload/v1/civic-sense/evidence-abc123.png';
    const spy = vi.spyOn(cloudStorage, 'verifyCloudEvidence').mockRejectedValue(new Error('Missing'));
    await expect(canonicalEvidenceUrl(url)).rejects.toThrow('Missing');
    expect(spy).toHaveBeenCalledWith(url);
  });
});

describe('signed upload tickets', () => {
  it('signs restricted image formats and a server-generated public ID', () => {
    vi.stubEnv('CLOUDINARY_CLOUD_NAME', 'test');
    vi.stubEnv('CLOUDINARY_API_KEY', 'test-key');
    vi.stubEnv('CLOUDINARY_API_SECRET', 'test-secret');
    const ticket = cloudStorage.signCloudUpload('evidence', 'abc123');
    expect(ticket.uploadUrl).toBe('https://api.cloudinary.com/v1_1/test/image/upload');
    expect(ticket.fields.public_id).toBe('civic-sense/evidence-abc123');
    expect(ticket.fields.allowed_formats).toBe('jpg,png,webp');
    expect(ticket.fields.overwrite).toBe(false);
    expect(ticket.fields.signature).toMatch(/^[a-f0-9]+$/);
    expect(JSON.stringify(ticket)).not.toContain('test-secret');
  });
});
