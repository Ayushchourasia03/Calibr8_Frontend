import { afterEach, describe, expect, it, vi } from 'vitest';
import { request } from '@/api/client';

afterEach(() => vi.unstubAllGlobals());

describe('API error handling', () => {
  it('preserves string-coded errors returned by the GitHub profile API', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => ({
      ok: false,
      status: 404,
      headers: { get: () => null },
      text: async () => JSON.stringify({ error: 'NOT_LINKED', message: 'No GitHub account linked' }),
    })));

    await expect(request('GET', '/profiles/github')).rejects.toMatchObject({
      code: 'NOT_LINKED',
      message: 'No GitHub account linked',
      status: 404,
    });
  });

  it('shows the GitHub refresh cooldown from milliseconds as seconds', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => ({
      ok: false,
      status: 429,
      headers: { get: () => null },
      text: async () => JSON.stringify({ error: 'COOLDOWN', message: 'Refreshed recently', retryAfterMs: 1200 }),
    })));

    await expect(request('POST', '/profiles/github/refresh', { body: {} })).rejects.toMatchObject({
      code: 'COOLDOWN',
      message: 'Refreshed recently (try again in 2s)',
    });
  });
});
