/**
 * Calibr8 Core HTTP Client & Request Interceptor
 *
 * Uses the same-origin Vite API proxy by default, or VITE_API_URL when configured:
 * - Automatic Authorization: Bearer <jwt-token> header injection
 * - Unified Error Handling conforming to API details.md Section 1.2
 * - Graceful failures: network outages, timeouts, non-JSON proxy errors and
 *   expired sessions all surface as an Error with a readable message, a
 *   `status` and a stable `code`.
 * - No mock files or fallback intercepts; sends real HTTP requests
 */

import { apiConfig, tokenStorage, resolveUrl, readTokenClaims } from "./apiConfig.js";

export { apiConfig, tokenStorage, resolveUrl };

/** Fired on `window` when a request made with a token is rejected with 401. */
export const SESSION_EXPIRED_EVENT = "calibr8:session-expired";

// Internal option: this request is already a retry after a token rotation.
const RETRIED_AFTER_ROTATION = Symbol("retriedAfterRotation");

const SESSION_LOCK_NAME = "calibr8-session-refresh";
let localSessionLock = Promise.resolve();

/**
 * Runs `fn` while holding the session lock, shared by every tab of the app
 * (Web Locks; one tab only where those are unavailable). Renewing the token
 * holds it, and /auth/refresh revokes the old token, so a request rejected
 * with 401 waits for it before deciding the session has ended.
 * @template T
 * @param {() => Promise<T>} fn
 * @returns {Promise<T>}
 */
export function withSessionLock(fn) {
  if (typeof navigator !== "undefined" && navigator.locks?.request) {
    return navigator.locks.request(SESSION_LOCK_NAME, fn);
  }
  const run = localSessionLock.then(fn, fn);
  localSessionLock = run.catch(() => {});
  return run;
}

/** True when both tokens belong to the same account. */
function sameAccount(tokenA, tokenB) {
  const a = readTokenClaims(tokenA)?.id;
  return a != null && a === readTokenClaims(tokenB)?.id;
}

const DEFAULT_TIMEOUT_MS = 30_000;

const STATUS_MESSAGES = {
  0: "Can't reach the Calibr8 server. Check your connection and try again.",
  401: "Please sign in to continue.",
  403: "You don't have access to this.",
  404: "We couldn't find what you were looking for.",
  408: "The server took too long to respond. Please try again.",
  413: "That request is too large.",
  429: "Too many requests. Please wait a moment and try again.",
  500: "Something went wrong on our side. Please try again.",
  502: "The Calibr8 server is unavailable right now. Please try again shortly.",
  503: "The Calibr8 server is busy or unavailable. Please try again shortly.",
  504: "The Calibr8 server took too long to respond. Please try again.",
};

function friendlyStatusMessage(status) {
  if (STATUS_MESSAGES[status]) return STATUS_MESSAGES[status];
  if (status >= 500) return STATUS_MESSAGES[500];
  return `Request failed with status ${status}`;
}

function buildError({ message, status, code, details = {}, data = null, cause }) {
  const error = new Error(message, cause ? { cause } : undefined);
  error.status = status;
  error.code = code;
  error.details = details;
  error.data = data;
  return error;
}

/** True for an error raised because the caller aborted the request. */
export function isAbortError(error) {
  return error?.name === "AbortError";
}

/**
 * Standard HTTP Request Client.
 *
 * @template T
 * @param {string} endpoint - API endpoint (e.g. "/problems", "/auth/login")
 * @param {RequestInit & { timeoutMs?: number, skipAuth?: boolean }} [options]
 *   Standard Fetch options, plus:
 *   - timeoutMs: abort after this many ms (default 30 s, 0 disables)
 *   - skipAuth: never attach the stored token (login / register)
 *   - renewsSession: this request renews the token, under the session lock
 *     (/auth/refresh); on 401 it must not wait for that lock
 * @returns {Promise<T>} Parsed response data
 */
export async function request(endpoint, options = {}) {
  const {
    timeoutMs = DEFAULT_TIMEOUT_MS,
    skipAuth = false,
    renewsSession = false,
    signal: callerSignal,
    [RETRIED_AFTER_ROTATION]: retriedAfterRotation = false,
    ...fetchOptions
  } = options;

  const targetUrl = resolveUrl(endpoint);
  const headers = new Headers({ "Content-Type": "application/json" });
  new Headers(fetchOptions.headers).forEach((value, key) => headers.set(key, value));

  let trustedOrigin = window.location.origin;
  try {
    const configuredBase = apiConfig.getBaseUrl();
    trustedOrigin = new URL(
      configuredBase || window.location.origin,
      window.location.origin,
    ).origin;
  } catch {
    headers.delete("Authorization");
  }

  let targetOrigin;
  try {
    targetOrigin = new URL(targetUrl, window.location.origin).origin;
  } catch {
    headers.delete("Authorization");
  }

  let sentToken = false;
  if (skipAuth || targetOrigin !== trustedOrigin) {
    headers.delete("Authorization");
  } else {
    const token = tokenStorage.get();
    if (token && !headers.has("Authorization")) {
      headers.set("Authorization", `Bearer ${token}`);
    }
    sentToken = headers.has("Authorization");
  }

  // One controller combines the caller's signal with the timeout, so a hung
  // backend never leaves a spinner running forever.
  const controller = new AbortController();
  let timedOut = false;
  const timer =
    timeoutMs > 0
      ? setTimeout(() => {
          timedOut = true;
          controller.abort();
        }, timeoutMs)
      : null;
  const onCallerAbort = () => controller.abort();
  if (callerSignal) {
    if (callerSignal.aborted) controller.abort();
    else callerSignal.addEventListener("abort", onCallerAbort, { once: true });
  }

  let response;
  try {
    response = await fetch(targetUrl, {
      ...fetchOptions,
      headers,
      signal: controller.signal,
    });
  } catch (err) {
    if (timedOut) {
      throw buildError({
        message: STATUS_MESSAGES[408],
        status: 0,
        code: "TIMEOUT",
        cause: err,
      });
    }
    if (isAbortError(err) || callerSignal?.aborted) {
      // Preserve the AbortError so callers can ignore cancelled requests.
      throw err;
    }
    throw buildError({
      message: STATUS_MESSAGES[0],
      status: 0,
      code: "NETWORK_ERROR",
      cause: err,
    });
  } finally {
    if (timer) clearTimeout(timer);
    callerSignal?.removeEventListener("abort", onCallerAbort);
  }

  const contentType = response.headers.get("content-type") || "";
  let data;
  try {
    data = contentType.includes("application/json")
      ? await response.json()
      : await response.text();
  } catch {
    data = null;
  }

  if (!response.ok) {
    const isJsonBody = data && typeof data === "object";

    if (response.status === 401 && sentToken) {
      const sentValue = (headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
      // A renewal under way in this or another tab has revoked the token this
      // request carried: let it finish and store the new token first.
      const currentToken = renewsSession
        ? tokenStorage.get()
        : await withSessionLock(async () => tokenStorage.get());
      if (currentToken && currentToken !== sentValue) {
        // The token was replaced while this request was in flight. The newer
        // token is not the one that was rejected, so keep the session: retry
        // once with it when it is the same account's.
        if (!retriedAfterRotation && sameAccount(sentValue, currentToken)) {
          return request(endpoint, { ...options, [RETRIED_AFTER_ROTATION]: true });
        }
      } else {
        tokenStorage.remove();
        try {
          window.dispatchEvent(
            new CustomEvent(SESSION_EXPIRED_EVENT, {
              detail: { code: isJsonBody ? data.code : undefined },
            }),
          );
        } catch {
          // CustomEvent unavailable: the next getMe() call still signs out.
        }
      }
    }

    // Only trust JSON bodies for messages: a proxy or gateway error page
    // (HTML or plain text) must never be shown to the user verbatim.
    const message =
      (isJsonBody && (data.message || data.error)) ||
      friendlyStatusMessage(response.status);

    const details = { ...(isJsonBody && data.details ? data.details : {}) };
    const retryAfter = Number(response.headers.get("retry-after"));
    if (details.retryAfterSeconds === undefined && Number.isFinite(retryAfter) && retryAfter > 0) {
      details.retryAfterSeconds = retryAfter;
    }

    throw buildError({
      message,
      status: response.status,
      code:
        (isJsonBody && data.code) ||
        (response.status >= 500 && !isJsonBody ? "SERVER_UNAVAILABLE" : "REQUEST_FAILED"),
      details,
      data,
    });
  }

  return data;
}

export default request;
