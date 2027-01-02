import { idempotencyKey, storage } from '@/lib/utils';
import { endSession, getToken, hasSession, sessionAgeSeconds, startSession } from '@/lib/session';

/** API base. In development Vite proxies /api to the backend (vite.config.js), so no CORS setup is needed. */
const BASE = (import.meta.env?.VITE_API_BASE_URL ?? '/api').replace(/\/$/, '');
/** Set VITE_USE_MOCKS=true to run the UI against the in-browser mock API instead of the backend. */
export const USE_MOCKS = (import.meta.env?.VITE_USE_MOCKS ?? 'false') === 'true';

/** One error format across the app (the API sends { success: false, code, message, details }). */
export class ApiError extends Error {
  constructor({ status, code, message, requestId, details }) {
    super(message || 'Something went wrong');
    this.status = status;
    this.code = code;
    this.requestId = requestId;
    this.details = details;
  }
}

// Token problems mean the session is over: drop it so the app falls back to guest mode.
const SESSION_ENDED = new Set(['TOKEN_EXPIRED', 'INVALID_TOKEN', 'TOKEN_REVOKED', 'SESSION_EXPIRED', 'UNAUTHORIZED']);

// Written out in full so a real build sees `false` here and leaves the mock API out of the bundle.
const loadMocks = import.meta.env.VITE_USE_MOCKS === 'true' ? () => import('@/mocks/handlers') : null;
let mockModule;
async function mockRequest(method, path, body) {
  mockModule ??= await loadMocks();
  return mockModule.handle(method, path, body);
}

const OFFLINE = import.meta.env?.DEV
  ? 'Cannot reach the Calibr8 server. Check that the backend is running.'
  : 'We can’t reach Calibr8 right now. Check your connection and try again.';

/** Server answers of 500 and up that have a useful explanation. Any other one gets the general message. */
const SERVER_MESSAGES = {
  EXECUTION_UNAVAILABLE: 'The code judge is unavailable right now.',
  JUDGE_BUSY: 'The judge is busy right now. Please try again in a few seconds.',
  AUTH_BUSY: 'Sign-in is busy right now. Please try again in a moment.',
  OAUTH_NOT_CONFIGURED: 'This provider is not set up on Calibr8 yet.',
  GITHUB_PROFILE_NOT_CONFIGURED: 'GitHub profiles are not set up on Calibr8 yet.',
  GITHUB_UNAVAILABLE: 'GitHub is not answering right now. Please try again in a moment.',
  RATE_LIMITED: 'GitHub is limiting requests right now. Please try again later.',
  AI_NOT_CONFIGURED: 'The AI review is not switched on yet.',
  AI_DAILY_LIMIT: 'The AI is busy today. Please try again tomorrow.',
  AI_UNAVAILABLE: 'The AI did not answer. Please try again in a minute.',
  FEATURE_UNAVAILABLE: 'This is not available yet.',
  NO_ELIGIBLE_PROBLEMS: 'There is no daily question right now. Please check back soon.',
};

export function friendlyMessage(status, code, message) {
  // server faults and unknown routes carry internal wording; it stays out of the page
  if (message && status < 500 && !/^Cannot [A-Z]+ /.test(message)) return message;
  if (status === 404) return 'Not found.';
  if (status === 429) return 'Too many requests. Please wait a moment and try again.';
  if (status >= 500) return SERVER_MESSAGES[code] ?? 'The server had a problem. Please try again.';
  return 'Something went wrong';
}

/**
 * request('GET', '/problems', { query: { difficulty: 'Easy' } })
 * - the session travels in an HttpOnly cookie; an older session still held as a token goes as a Bearer header
 * - mutating requests carry an Idempotency-Key so retries never double-award
 */
export async function request(method, path, { body, query, signal, idempotent = method !== 'GET', auth = true, token: givenToken, keepalive = false } = {}) {
  const qs = query ? `?${new URLSearchParams(Object.entries(query).filter(([, v]) => v !== undefined && v !== null && v !== ''))}` : '';
  if (USE_MOCKS) return mockRequest(method, path + qs, body);

  const token = auth ? getToken() : givenToken;
  const signedIn = auth && hasSession();
  let res;
  try {
    res = await fetch(`${BASE}${path}${qs}`, {
      method,
      signal,
      keepalive,
      credentials: signedIn || !auth ? 'include' : 'omit', // a guest request never carries a leftover cookie
      headers: {
        Accept: 'application/json',
        'X-Calibr8-Client': 'web', // asks for a cookie session, and proves the request comes from our own page
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...(idempotent ? { 'Idempotency-Key': idempotencyKey() } : {}),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch (err) {
    if (err?.name === 'AbortError') throw err;
    throw new ApiError({ status: 0, code: 'NETWORK_ERROR', message: OFFLINE });
  }

  if (res.status === 204) return null;
  const text = await res.text();
  let data = {};
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    data = {}; // unknown routes answer with an HTML page
  }
  if (!res.ok) {
    // An empty 5xx comes from the dev proxy (or a gateway) when the backend itself is not reachable.
    if (res.status >= 500 && !text) throw new ApiError({ status: 0, code: 'NETWORK_ERROR', message: OFFLINE });
    const err = typeof data.error === 'string' ? { ...data, code: data.error } : data.error ?? data;
    if (res.status === 401 && signedIn && SESSION_ENDED.has(err.code)) endSession();
    const retry = Number(res.headers.get('retry-after')) || err.details?.retryAfterSeconds || (err.retryAfterMs ? Math.ceil(err.retryAfterMs / 1000) : 0);
    throw new ApiError({
      status: res.status,
      code: err.code,
      message: friendlyMessage(res.status, err.code, err.message) + (res.status === 429 && retry ? ` (try again in ${retry}s)` : ''),
      requestId: res.headers.get('x-request-id') ?? err.requestId,
      details: err.details,
    });
  }
  return data;
}

export const api = {
  get: (p, o) => request('GET', p, o),
  post: (p, body, o) => request('POST', p, { ...o, body }),
  put: (p, body, o) => request('PUT', p, { ...o, body }),
  patch: (p, body, o) => request('PATCH', p, { ...o, body }),
  del: (p, o) => request('DELETE', p, o),
};

/** Fire-and-forget beacon (heartbeats and telemetry on page hide). */
export function beacon(path, payload) {
  if (USE_MOCKS) return true;
  try {
    return navigator.sendBeacon(`${BASE}${path}`, new Blob([JSON.stringify(payload)], { type: 'application/json' }));
  } catch {
    return false;
  }
}

/**
 * Sliding session: whenever the app is opened or the tab is shown
 * with a session older than an hour, it is swapped for a fresh one. Visiting regularly keeps
 * you signed in; the backend (JWT_EXPIRES_IN, SESSION_MAX_AGE_DAYS) has the last word.
 * A lock shared by all tabs stops two tabs renewing at once (renewing ends the old session).
 */
const RENEW_AFTER_SECONDS = 3600;
const LOGOUT_PENDING = 'logout-pending';

/**
 * Tells the server to end this browser's session. Page scripts cannot delete the cookie, so a
 * log-out made while offline is remembered and finished on the next visit.
 */
export async function endServerSession() {
  storage.set(LOGOUT_PENDING, true);
  const token = getToken();
  try {
    await request('POST', '/auth/logout', { auth: false, token });
  } catch (err) {
    if (err.status !== 401) throw err; // 401: it was already over
  }
  storage.remove(LOGOUT_PENDING);
}
export async function renewSessionIfStale() {
  if (USE_MOCKS) return;
  if (!hasSession()) {
    if (storage.get(LOGOUT_PENDING)) await endServerSession().catch(() => {});
    return;
  }
  const stale = () => (sessionAgeSeconds() ?? 0) > RENEW_AFTER_SECONDS;
  if (!stale()) return;
  const run = async () => {
    if (!stale()) return; // another tab just renewed
    try {
      startSession(await api.post('/auth/refresh'));
    } catch {
      /* a dead session is cleared by request(); network errors are retried on the next visit */
    }
  };
  if (navigator.locks?.request) await navigator.locks.request('calibr8-renew', run);
  else await run();
}
