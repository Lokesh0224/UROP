import { afterEach, describe, expect, it, vi } from 'vitest';
import axios from 'axios';
import { directCloudUpload } from './cloudUpload';
afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); });
describe('direct cloud upload', () => {
  it('sends the session token only to the app signing endpoint', async () => {
    vi.stubGlobal('localStorage', { getItem: () => 'app-session' });
    const post = vi.spyOn(axios, 'post')
      .mockResolvedValueOnce({ data: { direct: true, uploadUrl: 'https://api.cloudinary.com/v1_1/test/image/upload', fields: { signature: 'signed', timestamp: 123 } } })
      .mockResolvedValueOnce({ data: { secure_url: 'https://res.cloudinary.com/test/image/upload/photo.png' } });
    const file = new Blob(['photo']) as File;
    expect(await directCloudUpload(file, '/api/upload/sign', 1024)).toContain('https://res.cloudinary.com/');
    expect(post.mock.calls[0][2]?.headers).toEqual({ Authorization: 'Bearer app-session' });
    expect(post.mock.calls[1]).toHaveLength(2);
  });
  it('rejects oversized files before requesting a ticket', async () => {
    const post = vi.spyOn(axios, 'post');
    await expect(directCloudUpload(new Blob(['too large']) as File, '/api/upload/sign', 1)).rejects.toThrow('smaller');
    expect(post).not.toHaveBeenCalled();
  });
});
