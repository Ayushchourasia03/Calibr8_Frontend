import { createHash } from 'node:crypto';

const INLINE_SCRIPT = /<script>([\s\S]*?)<\/script>/g;

/** The policy for a built page: everything from our own origin, plus the API when it lives elsewhere. */
export function contentSecurityPolicy(html, apiBase = '/api') {
  // browsers turn CRLF into LF before they hash a script, so a build from a Windows checkout must do the same
  const hashes = [...html.replace(/\r\n?/g, '\n').matchAll(INLINE_SCRIPT)].map(([, code]) => `'sha256-${createHash('sha256').update(code).digest('base64')}'`);
  const api = /^https?:\/\//.test(apiBase) ? [new URL(apiBase).origin] : [];
  return Object.entries({
    'default-src': ["'self'"],
    'script-src': ["'self'", ...hashes],
    'style-src': ["'self'", "'unsafe-inline'"], // the code editor writes its theme into <style> elements
    'img-src': ["'self'", 'data:', 'blob:', 'https:'], // avatars and project screenshots come from other sites
    'media-src': ["'self'", 'blob:'], // voice notes play from this device
    'font-src': ["'self'", 'data:'],
    'connect-src': ["'self'", ...api],
    'worker-src': ["'self'", 'blob:'],
    'object-src': ["'none'"],
    'base-uri': ["'self'"],
    'form-action': ["'self'"],
  }).map(([k, v]) => `${k} ${v.join(' ')}`).join('; ');
}

/**
 * Adds the policy to index.html in production builds. The dev server needs inline scripts for hot reload, so it has none.
 * A <meta> policy cannot set frame-ancestors: the host should also send X-Frame-Options or frame-ancestors (see README).
 */
export function csp() {
  let apiBase;
  return {
    name: 'calibr8-csp',
    apply: 'build',
    configResolved: (config) => { apiBase = config.env.VITE_API_BASE_URL; },
    transformIndexHtml: {
      order: 'post',
      handler: (html) => html.replace(/(<meta charset="UTF-8" \/>)/, `$1\n    <meta http-equiv="Content-Security-Policy" content="${contentSecurityPolicy(html, apiBase)}" />`),
    },
  };
}
