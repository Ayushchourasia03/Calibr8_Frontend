import { idempotencyKey } from '@/lib/utils';

const BASE = (import.meta.env?.VITE_API_BASE_URL ?? '').replace(/\/$/, '');
export const USE_MOCKS = (import.meta.env?.VITE_USE_MOCKS ?? 'true') === 'true';

/** One error format across the app (matches the API: { code, message, requestId }). */
export class ApiError extends Error {
  constructor({ status, code, message, requestId, details }) {
    super(message || 'Something went wrong');
    this.status = status;
    this.code = code;
    this.requestId = requestId;
    this.details = details;
  }
}

let mockModule;
async function mockRequest(method, path, body) {
  mockModule ??= await import('@/mocks/handlers');
  return mockModule.handle(method, path, body);
}

/**
 * request('GET', '/problems', { query: { page: 1 } })
 * - session cookie (httpOnly) is sent with credentials: 'include'
 * - mutating requests carry an Idempotency-Key so retries never double-award
 */
export async function request(method, path, { body, query, signal, idempotent = method !== 'GET' } = {}) {
  const qs = query ? `?${new URLSearchParams(Object.entries(query).filter(([, v]) => v !== undefined && v !== ''))}` : '';
  if (USE_MOCKS) return mockRequest(method, path + qs, body);

  const res = await fetch(`${BASE}${path}${qs}`, {
    method,
    signal,
    credentials: 'include',
    headers: {
      Accept: 'application/json',
      ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      ...(idempotent ? { 'Idempotency-Key': idempotencyKey() } : {}),
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  if (res.status === 204) return null;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new ApiError({ status: res.status, ...(data.error ?? {}), requestId: res.headers.get('x-request-id') ?? data.error?.requestId });
  }
  return data;
}

export const api = {
  get: (p, o) => request('GET', p, o),
  post: (p, body, o) => request('POST', p, { ...o, body }),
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
