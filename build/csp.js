import { createHash } from 'node:crypto';
import { DESIGN_LESSONS } from '../src/content/system-design/course.js';
import { TOPIC_VIDEOS } from '../src/content/topics/videos.js';
import { youtubeId } from '../src/lib/lesson.js';

const INLINE_SCRIPT = /<script>([\s\S]*?)<\/script>/g;

/** Where the lesson videos come from: YouTube only if one is used, and the site of each file that is not ours. */
function videoOrigins(videos) {
  const used = Object.values(videos).flat().filter((v) => v.src);
  const files = used.filter((v) => !youtubeId(v.src)).flatMap((v) => [v.src, v.captions]).filter((src) => /^https?:\/\//.test(src));
  return {
    frames: used.some((v) => youtubeId(v.src)) ? ['https://www.youtube-nocookie.com'] : [],
    media: [...new Set(files.map((src) => new URL(src).origin))],
  };
}

/** The policy for a built page: everything from our own origin, plus the API and the lesson videos when they live elsewhere. */
export function contentSecurityPolicy(html, apiBase = '/api', videos = { ...TOPIC_VIDEOS, design: DESIGN_LESSONS.map((l) => l.video) }) {
  // browsers turn CRLF into LF before they hash a script, so a build from a Windows checkout must do the same
  const hashes = [...html.replace(/\r\n?/g, '\n').matchAll(INLINE_SCRIPT)].map(([, code]) => `'sha256-${createHash('sha256').update(code).digest('base64')}'`);
  const api = /^https?:\/\//.test(apiBase) ? [new URL(apiBase).origin] : [];
  const { frames, media } = videoOrigins(videos);
  return Object.entries({
    'default-src': ["'self'"],
    'script-src': ["'self'", ...hashes],
    'style-src': ["'self'", "'unsafe-inline'"], // the code editor writes its theme into <style> elements
    'img-src': ["'self'", 'data:', 'blob:', 'https:'], // avatars and project screenshots come from other sites
    'media-src': ["'self'", 'blob:', ...media], // voice notes play from this device
    'frame-src': ["'self'", ...frames],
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
