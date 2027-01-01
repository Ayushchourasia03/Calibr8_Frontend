/** Only same-site paths are allowed as a post-login destination (no "//host" or "https://"). */
export function safeNext(next, fallback = '/today') {
  return typeof next === 'string' && next.startsWith('/') && !next.startsWith('//') && !next.startsWith('/\\') ? next : fallback;
}

/**
 * /auth?next=<current page>, so signing in brings people straight back.
 * Buttons that say "Sign in" open the log-in form; pass 'signup' for "Create account".
 */
export function signInPath(loc, mode = 'login') {
  const here = loc ? `${loc.pathname}${loc.search ?? ''}` : '/';
  return `/auth?mode=${mode}&next=${encodeURIComponent(here)}`;
}
