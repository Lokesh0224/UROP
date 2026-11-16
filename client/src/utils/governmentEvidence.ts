export interface EvidenceDraft { file: File | null; url?: string }
export function evidenceFileError(file: Pick<File, 'size' | 'type'>): string | null {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) return 'Choose a JPEG, PNG or WebP image.';
  if (file.size === 0 || file.size > 5 * 1024 * 1024) return 'Choose a non-empty image no larger than 5 MB.';
  return null;
}
// Mutating the draft immediately after upload preserves the URL if resolution fails.
export async function resolveWithEvidence(draft: EvidenceDraft, upload: (file: File) => Promise<{ url: string }>, resolve: (url?: string) => Promise<unknown>): Promise<void> {
  if (draft.file && !draft.url) draft.url = (await upload(draft.file)).url;
  await resolve(draft.url);
}
