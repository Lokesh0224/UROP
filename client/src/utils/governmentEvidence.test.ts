import { describe, expect, it, vi } from 'vitest';
import { EvidenceDraft, evidenceFileError, resolveWithEvidence } from './governmentEvidence';
describe('resolution evidence', () => {
  it('retains an uploaded URL when resolve fails and reuses it on retry', async () => {
    const file = { name: 'repair.png' } as File;
    const draft: EvidenceDraft = { file };
    const upload = vi.fn().mockResolvedValue({ url: '/api/uploads/evidence-actual.png' });
    const resolve = vi.fn().mockRejectedValueOnce(new Error('conflict')).mockResolvedValueOnce({});
    await expect(resolveWithEvidence(draft, upload, resolve)).rejects.toThrow('conflict');
    expect(draft.url).toBe('/api/uploads/evidence-actual.png');
    await resolveWithEvidence(draft, upload, resolve);
    expect(upload).toHaveBeenCalledTimes(1); expect(resolve).toHaveBeenLastCalledWith(draft.url);
  });
  it('does not try resolution after an upload failure', async () => {
    const draft: EvidenceDraft = { file: {} as File };
    const resolve = vi.fn();
    await expect(resolveWithEvidence(draft, vi.fn().mockRejectedValue(new Error('upload failed')), resolve)).rejects.toThrow();
    expect(resolve).not.toHaveBeenCalled(); expect(draft.url).toBeUndefined();
  });
  it('supports resolving without evidence', async () => {
    const upload = vi.fn(), resolve = vi.fn().mockResolvedValue({});
    await resolveWithEvidence({ file: null }, upload, resolve);
    expect(upload).not.toHaveBeenCalled(); expect(resolve).toHaveBeenCalledWith(undefined);
  });
  it.each(['image/jpeg', 'image/png', 'image/webp'])('accepts %s up to 5 MB', type => expect(evidenceFileError({ size: 5 * 1024 * 1024, type })).toBeNull());
  it.each([{ size: 1, type: 'image/gif' }, { size: 1, type: 'image/svg+xml' }, { size: 5 * 1024 * 1024 + 1, type: 'image/png' }, { size: 0, type: 'image/png' }])('rejects invalid evidence', file => expect(evidenceFileError(file)).not.toBeNull());
});
