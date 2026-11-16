export const resolveImageUrl = (url?: string | null): string => {
  if (!url) return '';

  if (
    url.startsWith('http://') ||
    url.startsWith('https://') ||
    url.startsWith('data:') ||
    url.startsWith('blob:')
  ) {
    return url;
  }

  const normalizedUrl = url.startsWith('/') ? url : `/${url}`;
  const backendBase =
    (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, '') ||
    (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'
      ? 'http://localhost:5000'
      : window.location.origin);

  // Upload paths already carry their API prefix when needed. Avoid /api/api/uploads
  // when deployments configure VITE_API_URL as an API base rather than an origin.
  const imageBase = /^\/(?:api\/)?uploads\//.test(normalizedUrl) ? backendBase.replace(/\/api$/, '') : backendBase;
  return `${imageBase}${normalizedUrl}`;
};
