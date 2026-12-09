/**
 * "Continue with Google / GitHub" (backend APIdetails §8.10).
 * 1. Make a random verifier, keep it in this tab (sessionStorage), send SHA-256(verifier) as the challenge.
 * 2. The backend returns the provider URL; the provider sends the browser back to
 *    <frontend>/?auth_code=…&provider=… (or ?auth_error=CODE).
 * 3. OAuthReturn (app/OAuthReturn.jsx) posts { code, verifier } to finish signing in.
 * GitHub profile linking redirects back with ?github=linked (or ?github_error=CODE).
 */
import { endpoints } from '@/api/endpoints';

const KEY = 'calibr8.oauth';

const b64url = (bytes) => btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

export async function startOAuth(provider, next = '/today') {
  const verifier = b64url(crypto.getRandomValues(new Uint8Array(48)));
  const challenge = b64url(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier)));
  sessionStorage.setItem(KEY, JSON.stringify({ verifier, provider, next }));
  const { url } = await endpoints.oauthStart(provider, challenge);
  window.location.assign(url);
}

/** The verifier saved by startOAuth in this tab (read once). */
export function takeOAuthState() {
  try {
    const raw = sessionStorage.getItem(KEY);
    sessionStorage.removeItem(KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

/** Start the authenticated profile-import flow and navigate to GitHub authorization. */
export async function startGithubProfileLink(next) {
  const { url } = await endpoints.githubProfileLinkUrl(next);
  if (typeof url !== 'string' || !url) throw new Error('The server did not return a GitHub authorization URL.');
  window.location.assign(url);
}

export const OAUTH_ERRORS = {
  CANCELLED: 'Sign-in was cancelled.',
  EXPIRED: 'That sign-in link expired. Please try again.',
  UNKNOWN_PROVIDER: 'That sign-in provider is not supported.',
  CONFIGURATION: 'This sign-in provider is not set up on the server yet.',
  AUTH_FAILED: 'The provider did not confirm your account. Please try again.',
  SERVER_ERROR: 'Something went wrong while signing in. Please try again.',
  OAUTH_EMAIL_IN_USE: 'An account with this email already exists. Log in with your password, then link GitHub from Settings.',
  OAUTH_EMAIL_UNVERIFIED: 'Your provider account has no verified email address.',
};
