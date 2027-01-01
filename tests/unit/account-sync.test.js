import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const answer = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
const empty = { items: [], nextCursor: '1', hasMore: false };
let calls;
let server;

async function load() {
  vi.resetModules();
  const local = await import('@/lib/localData');
  const session = await import('@/lib/session');
  const sync = await import('@/api/sync');
  return { ...local, ...session, ...sync };
}

beforeEach(() => {
  localStorage.clear();
  calls = [];
  server = { get: () => answer(empty), put: () => answer({ saved: 1 }) };
  vi.stubGlobal('fetch', vi.fn(async (url, init) => {
    const call = { url, method: init.method, headers: init.headers, credentials: init.credentials, body: init.body && JSON.parse(init.body) };
    calls.push(call);
    return init.method === 'PUT' ? server.put(call) : server.get(call);
  }));
});
afterEach(() => vi.unstubAllGlobals());
const sent = () => calls.filter((c) => c.method === 'PUT').flatMap((c) => c.body.items);

describe('cookie session', () => {
  it('keeps no token when the server uses the cookie', async () => {
    const m = await load();
    m.startSession({ token: 'old' });
    expect(m.getToken()).toBe('old');
    m.startSession({ session: 'cookie' });
    expect(m.getToken()).toBe(null);
    expect(m.hasSession()).toBe(true);
    expect(m.sessionAgeSeconds()).toBeLessThan(5);
    m.endSession();
    expect(m.hasSession()).toBe(false);
  });

  it('marks requests as ours, and sends no cookie as a guest', async () => {
    const m = await load();
    const { api } = await import('@/api/client');
    await api.get('/problems');
    m.startSession({ session: 'cookie' });
    await api.get('/problems');
    expect(calls.map((c) => [c.credentials, c.headers['X-Calibr8-Client'], c.headers.Authorization])).toEqual([['omit', 'web', undefined], ['include', 'web', undefined]]);
  });

  it('finishes a log-out made while offline on the next visit', async () => {
    const m = await load();
    const { endServerSession, renewSessionIfStale } = await import('@/api/client');
    fetch.mockImplementationOnce(async () => { throw new TypeError('offline'); });
    m.startSession({ session: 'cookie' });
    await expect(endServerSession()).rejects.toThrow();
    m.endSession();
    await renewSessionIfStale();
    expect(calls.at(-1)).toMatchObject({ url: '/api/auth/logout', method: 'POST', credentials: 'include' });
    await renewSessionIfStale();
    expect(calls).toHaveLength(1);
  });
});

describe('account sync', () => {
  const signIn = (m) => { m.setLocalUser('u1'); m.startSession({ session: 'cookie' }); };

  it('merges study plan ticks from two devices', async () => {
    const { mergeTicks } = await load();
    expect(mergeTicks(['a', 'b'], ['c'], [])).toEqual(['a', 'b', 'c']); // first time here
    expect(mergeTicks(['a', 'b', 'd'], ['a', 'c'], ['a', 'b'])).toEqual(['a', 'c', 'd']); // unticked b, ticked c; d came from elsewhere
    expect(mergeTicks(['a'], ['a', 'b'], ['a', 'b'])).toEqual(['a']); // b was unticked elsewhere
  });

  it('uploads what was written here before, and empties the outbox', async () => {
    const m = await load();
    signIn(m);
    localStorage.setItem('calibr8.note.u1.two-sum', '"mine"');
    await m.sync();
    expect(sent()).toMatchObject([{ kind: 'note', key: 'two-sum', value: 'mine' }]);
    await m.sync();
    expect(sent()).toHaveLength(1);
  });

  it('takes newer changes from another device but never over a newer one here', async () => {
    const m = await load();
    signIn(m);
    await m.sync();
    m.notes.set('mine', 'typed just now');
    server.get = () => answer({ items: [
      { kind: 'note', key: 'mine', value: 'older', changedAt: '2020-01-01T00:00:00.000Z' },
      { kind: 'note', key: 'theirs', value: 'from the phone', changedAt: '2020-01-01T00:00:00.000Z' },
    ], nextCursor: '5', hasMore: false });
    const changed = vi.fn();
    window.addEventListener('calibr8:local-data', (e) => changed(e.detail.changed));
    await m.sync({ pull: true });
    expect([m.notes.get('mine'), m.notes.get('theirs')]).toEqual(['typed just now', 'from the phone']);
    expect(changed).toHaveBeenCalledWith(['note|theirs']);
    expect(sent().map((i) => i.value)).toEqual(['typed just now']);
  });

  it('keeps both versions of a note, and the code on this device, the first time a device joins', async () => {
    const m = await load();
    signIn(m);
    localStorage.setItem('calibr8.note.u1.p', '"laptop"');
    localStorage.setItem('calibr8.draft.u1.p.C++', '"laptop code"');
    const at = '2026-01-01T00:00:00.000Z';
    server.get = () => answer({ items: [{ kind: 'note', key: 'p', value: 'phone', changedAt: at }, { kind: 'draft', key: 'p.C++', value: 'phone code', changedAt: at }], nextCursor: '2', hasMore: false });
    await m.sync();
    expect(m.notes.get('p')).toBe('phone\n\nlaptop');
    expect(m.drafts.get('p', 'C++')).toBe('laptop code');
  });

  it('keeps everything in the outbox while the server cannot store it', async () => {
    const m = await load();
    signIn(m);
    server.get = () => answer({ code: 'FEATURE_UNAVAILABLE' }, 503);
    m.notes.set('p', 'text');
    await m.sync();
    await m.sync();
    expect(calls).toHaveLength(1); // asks once per visit
    expect(JSON.parse(localStorage.getItem('calibr8.sync-outbox.u1'))).toHaveProperty(['note|p']);
  });

  it('one refused item does not hold back the others', async () => {
    const m = await load();
    signIn(m);
    server.put = ({ body }) => (body.items.some((i) => i.key === 'huge') ? answer({ code: 'PAYLOAD_TOO_LARGE' }, 413) : answer({}));
    m.notes.set('huge', 'x');
    m.notes.set('ok', 'y');
    await m.sync();
    expect(calls.at(-1).body.items.map((i) => i.key)).toEqual(['ok']);
    expect(localStorage.getItem('calibr8.sync-outbox.u1')).toBe('{}');
    expect(m.notes.get('huge')).toBe('x');
  });

  it('guest code and ticks move to the account that signs in', async () => {
    const m = await load();
    m.drafts.set('p', 'C++', 'guest code');
    m.prepDone.set(['q:p']);
    m.adoptGuestWork('u1');
    m.startSession({ session: 'cookie' });
    expect(m.drafts.get('p', 'C++')).toBe('guest code');
    expect(m.prepDone.get()).toEqual(['q:p']);
    await m.sync();
    expect(sent().map((i) => i.kind).sort()).toEqual(['draft', 'prep']);
    m.setLocalUser(null);
    expect(m.prepDone.get()).toEqual([]);
  });
});
