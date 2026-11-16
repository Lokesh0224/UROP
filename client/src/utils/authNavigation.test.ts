import { describe, expect, it } from 'vitest';
import { getAuthDestination, loginUrl } from './authNavigation';

describe('authentication continuation', () => {
  it.each(['/dashboard?action=report', '/issue/abc123', '/issue/abc123?action=support', '/map', '/my-issues'])('preserves %s across a reloadable login URL', (target) => {
    expect(getAuthDestination(loginUrl(target).split('?')[1])).toBe(target);
  });
  it('opens signup while preserving report intent', () => {
    const url = new URL(loginUrl('/dashboard?action=report', 'signup'), 'https://civic.invalid');
    expect(url.searchParams.get('mode')).toBe('signup');
    expect(getAuthDestination(url.search)).toBe('/dashboard?action=report');
  });
  it.each(['https://evil.invalid', '//evil.invalid', '/\\evil.invalid', '/login', '/dashboard?next=https://evil.invalid', '/issue/../login', '/unknown'])('does not redirect to unsupported or external destination %s', (target) => {
    expect(getAuthDestination(new URLSearchParams({ next: target }).toString())).toBe('/dashboard');
  });
  it('defaults to the dashboard', () => expect(getAuthDestination('')).toBe('/dashboard'));
});

describe('government authentication continuation', () => {
  it.each(['/government/dashboard', '/government/dashboard?status=Reported&page=2', '/government/issues/abc123'])('preserves %s', next => {
    expect(getAuthDestination(new URLSearchParams({ next }).toString(), 'government')).toBe(next);
  });
  it.each(['/dashboard', '/login', '/government/login', 'https://evil.invalid', '//evil.invalid', '/government/issues/../login'])('sends unsafe/wrong-area destination %s to the government dashboard', next => {
    expect(getAuthDestination(new URLSearchParams({ next }).toString(), 'government')).toBe('/government/dashboard');
  });
  it('does not route an authenticated citizen into government pages', () => {
    expect(getAuthDestination('?next=%2Fgovernment%2Fdashboard', 'citizen')).toBe('/dashboard');
  });
});
