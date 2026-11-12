// Only application routes can be resumed. Never accept an external return URL.
export function getAuthDestination(search: string): string {
  const next = new URLSearchParams(search).get('next');
  if (!next || !next.startsWith('/') || next.startsWith('//') || /[\\\s]/.test(next)) return '/dashboard';
  const url = new URL(next, 'https://civic.invalid');
  if (url.origin !== 'https://civic.invalid') return '/dashboard';
  if (url.pathname === '/dashboard') {
    return url.searchParams.get('action') === 'report' ? '/dashboard?action=report' : '/dashboard';
  }
  if (/^\/issue\/[a-zA-Z0-9_-]+$/.test(url.pathname)) {
    return url.pathname + (url.searchParams.get('action') === 'support' ? '?action=support' : '');
  }
  return ['/map', '/my-issues', '/updates', '/profile', '/settings'].includes(url.pathname) ? url.pathname : '/dashboard';
}

export function loginUrl(next = '/dashboard', mode: 'signin' | 'signup' = 'signin'): string {
  return `/login?${new URLSearchParams({ mode, next })}`;
}
