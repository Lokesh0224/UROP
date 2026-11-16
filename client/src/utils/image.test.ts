import { afterEach, describe, expect, it, vi } from 'vitest';
import { resolveImageUrl } from './image';
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });
describe('upload URL resolution', () => {
  it.each(['http://localhost:5000', 'http://localhost:5000/api', 'http://localhost:5000/api/'])('supports both prefixes with configured base %s', base => {
    vi.stubEnv('VITE_API_URL', base);
    expect(resolveImageUrl('/uploads/issue-photo.png')).toBe('http://localhost:5000/uploads/issue-photo.png');
    expect(resolveImageUrl('/api/uploads/evidence-photo.png')).toBe('http://localhost:5000/api/uploads/evidence-photo.png');
  });
  it('uses localhost and same-origin fallbacks', () => {
    vi.stubEnv('VITE_API_URL', ''); vi.stubGlobal('window', { location: { hostname: 'localhost', origin: 'http://localhost:3000' } });
    expect(resolveImageUrl('/api/uploads/a.png')).toBe('http://localhost:5000/api/uploads/a.png');
    vi.stubGlobal('window', { location: { hostname: 'civic.test', origin: 'https://civic.test' } });
    expect(resolveImageUrl('/uploads/a.png')).toBe('https://civic.test/uploads/a.png');
  });
  it.each(['https://example.test/photo.png', 'data:image/png;base64,AA==', 'blob:test-image'])('preserves an existing absolute/preview URL %s', url => expect(resolveImageUrl(url)).toBe(url));
  it('preserves absent image behavior', () => { expect(resolveImageUrl()).toBe(''); expect(resolveImageUrl(null)).toBe(''); });
});
