/**
 * The signed-in session.
 * The backend keeps the token in an HttpOnly cookie that page scripts can never read; here we only
 * remember that a session exists and when it was issued ("calibr8.session"). A backend that does not
 * set the cookie yet sends the token in the answer instead: it is then kept in "calibr8.token" and
 * sent as a Bearer header until the next renewal swaps it for the cookie.
 * "calibr8:session" fires whenever this changes so the app can refetch the signed-in user.
 */
import { storage } from '@/lib/utils';

const KEY = 'calibr8.token';
const MARK = 'session';
const nowSeconds = () => Math.floor(Date.now() / 1000);

export function getToken() {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

export const hasSession = () => !!getToken() || !!storage.get(MARK);

function change(token, mark) {
  try {
    if (token) localStorage.setItem(KEY, token);
    else localStorage.removeItem(KEY);
  } catch {
    /* storage unavailable (private mode) */
  }
  if (mark) storage.set(MARK, mark);
  else storage.remove(MARK);
  window.dispatchEvent(new CustomEvent('calibr8:session', { detail: { signedIn: !!token || !!mark } }));
}

/** From any answer that starts or renews a session: { session: 'cookie' } or { token }. */
export function startSession(res) {
  if (res?.session === 'cookie') change(null, { at: nowSeconds() });
  else if (res?.token) change(res.token, null);
}

export const endSession = () => change(null, null);

/** Seconds since the server issued the current session, or null. */
export function sessionAgeSeconds() {
  const mark = storage.get(MARK);
  if (mark) return nowSeconds() - mark.at;
  try {
    const payload = JSON.parse(atob(getToken().split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
    return payload.iat ? nowSeconds() - payload.iat : null;
  } catch {
    return null;
  }
}
