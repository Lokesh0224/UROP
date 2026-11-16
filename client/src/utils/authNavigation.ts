// Only application routes can be resumed. Never accept an external return URL.
export function getAuthDestination(search: string, role?: 'citizen' | 'government'): string {
  const fallback = role === 'government' ? '/government/dashboard' : '/dashboard';
  const next = new URLSearchParams(search).get('next');
  if (!next || !next.startsWith('/') || next.startsWith('//') || /[\\\s]/.test(next)) return fallback;
  const url = new URL(next, 'https://civic.invalid');
  if (url.origin !== 'https://civic.invalid') return fallback;
  if (url.pathname === '/government/dashboard') return role === 'citizen' ? fallback : url.pathname + url.search;
  if (/^\/government\/issues\/[a-zA-Z0-9_-]+$/.test(url.pathname)) return role === 'citizen' ? fallback : url.pathname;
  if (role === 'government') return fallback;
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

export function governmentLoginUrl(next = '/government/dashboard'): string {
  const safe = getAuthDestination(new URLSearchParams({ next }).toString(), 'government');
  return `/government/login?${new URLSearchParams({ next: safe })}`;
}
