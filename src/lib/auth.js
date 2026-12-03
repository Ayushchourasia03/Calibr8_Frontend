/** Only same-site paths are allowed as a post-login destination (no "//host" or "https://"). */
export function safeNext(next, fallback = '/today') {
  return typeof next === 'string' && next.startsWith('/') && !next.startsWith('//') && !next.startsWith('/\\') ? next : fallback;
}

/** /auth?next=<current page>, so signing in brings people straight back. */
export function signInPath(loc) {
  const here = loc ? `${loc.pathname}${loc.search ?? ''}` : '/';
  return `/auth?next=${encodeURIComponent(here)}`;
}
