/**
 * Session token for the Calibr8 API (Authorization: Bearer <token>).
 * The backend sets no cookies, so the token lives in localStorage and is attached to
 * every request by api/client.js. "calibr8:session" fires whenever it changes so the
 * app can refetch the signed-in user.
 */
const KEY = 'calibr8.token';

export function getToken() {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

export function setToken(token) {
  try {
    if (token) localStorage.setItem(KEY, token);
    else localStorage.removeItem(KEY);
  } catch {
    /* storage unavailable (private mode): the session lasts for this tab only */
  }
  window.dispatchEvent(new CustomEvent('calibr8:session', { detail: { signedIn: !!token } }));
}

export const clearToken = () => setToken(null);

/** Seconds since the server issued the current token (read from its "iat" claim), or null. */
export function tokenAgeSeconds() {
  try {
    const payload = JSON.parse(atob(getToken().split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
    return payload.iat ? Math.floor(Date.now() / 1000) - payload.iat : null;
  } catch {
    return null;
  }
}
