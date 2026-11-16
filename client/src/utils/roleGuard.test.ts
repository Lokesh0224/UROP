import { describe, expect, it } from 'vitest';
import { roleGuard, RouteArea } from './roleGuard';
import { UserRole } from '../types';
const sessions = [{ authenticated: false, role: undefined }, { authenticated: true, role: 'citizen' as UserRole }, { authenticated: true, role: 'government' as UserRole }];
const areas: RouteArea[] = ['citizen', 'government', 'citizen-login', 'government-login', 'landing'];
describe('role guards', () => {
  it.each(sessions.flatMap(session => areas.map(area => ({ ...session, area }))))('waits for loading in $area ($role)', input => {
    expect(roleGuard({ ...input, loading: true, path: '/dashboard' })).toEqual({ kind: 'loading' });
  });
  it.each(sessions)('handles citizen pages for $role', input => {
    const actual = roleGuard({ ...input, loading: false, area: 'citizen', path: '/dashboard' });
    expect(actual).toEqual(input.role === 'government' ? { kind: 'redirect', to: '/government/dashboard' } : input.authenticated ? { kind: 'allow' } : { kind: 'redirect', to: '/login?mode=signin&next=%2Fdashboard' });
  });
  it.each(sessions)('handles government pages for $role', input => {
    const actual = roleGuard({ ...input, loading: false, area: 'government', path: '/government/issues/abc123' });
    expect(actual).toEqual(input.role === 'government' ? { kind: 'allow' } : { kind: 'redirect', to: '/government/login?next=%2Fgovernment%2Fissues%2Fabc123' });
  });
  it.each(['/login', '/dashboard', '/', '/map', '/my-issues', '/updates', '/profile', '/settings', '/issue/abc123'])('government reaches its dashboard directly from %s', path => {
    const area = path === '/login' ? 'citizen-login' : path === '/' ? 'landing' : 'citizen';
    const decision = roleGuard({ authenticated: true, role: 'government', loading: false, area, path });
    expect(decision).toEqual({ kind: 'redirect', to: '/government/dashboard' });
    expect(roleGuard({ authenticated: true, role: 'government', loading: false, area: 'government', path: '/government/dashboard' })).toEqual({ kind: 'allow' });
  });
  it.each([sessions[0], sessions[1]])('allows government login for $role without a redirect loop', session => {
    expect(roleGuard({ ...session, loading: false, area: 'government-login', path: '/government/login' })).toEqual({ kind: 'allow' });
  });
  it('preserves citizen login continuation', () => {
    expect(roleGuard({ loading: false, authenticated: true, role: 'citizen', area: 'citizen-login', path: '/login', search: '?next=%2Fissue%2Fabc123%3Faction%3Dsupport' })).toEqual({ kind: 'redirect', to: '/issue/abc123?action=support' });
  });
  it('treats a missing role on an authenticated legacy user as citizen', () => {
    expect(roleGuard({ loading: false, authenticated: true, area: 'citizen', path: '/dashboard' })).toEqual({ kind: 'allow' });
  });
  it('returns government login to a permitted government detail, not a citizen route', () => {
    expect(roleGuard({ loading: false, authenticated: true, role: 'government', area: 'government-login', path: '/government/login', search: '?next=%2Fgovernment%2Fissues%2Fabc123' })).toEqual({ kind: 'redirect', to: '/government/issues/abc123' });
    expect(roleGuard({ loading: false, authenticated: true, role: 'government', area: 'government-login', path: '/government/login', search: '?next=%2Fdashboard' })).toEqual({ kind: 'redirect', to: '/government/dashboard' });
  });
});
