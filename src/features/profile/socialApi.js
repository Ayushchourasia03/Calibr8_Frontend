/**
 * Social & GitHub OAuth APIs (/api/social)
 * Conforms strictly to API details.md Section 11.
 *
 * Linking flow:
 * 1. getLinkUrl(provider) returns the provider's authorize URL.
 * 2. The provider redirects to the backend callback, which redirects to the
 *    frontend with ?link_code=<code>&provider=<name> (or ?link_error=<CODE>).
 * 3. complete(provider, code) links the account to the signed-in user.
 *
 * Connected accounts are returned on the user object (user.socialAccounts)
 * by /api/auth/me and /api/users/me; there is no separate list endpoint.
 */
import { request } from "../../services/apiClient";

/** Providers the backend can link. */
export const SUPPORTED_SOCIAL_PROVIDERS = ["github"];

const LINK_ERROR_MESSAGES = {
  CANCELLED: "Linking was cancelled.",
  EXPIRED: "The link request expired. Please try again.",
  UNKNOWN_PROVIDER: "That provider isn't supported.",
  CONFIGURATION: "Account linking isn't configured on the server yet.",
  AUTH_FAILED: "The provider didn't confirm your account. Please try again.",
  SERVER_ERROR: "Something went wrong while linking. Please try again.",
};

/** Readable message for a ?link_error=<CODE> redirect. */
export function linkErrorMessage(code) {
  return LINK_ERROR_MESSAGES[code] || "Account linking failed. Please try again.";
}

export const socialApi = {
  /**
   * Get OAuth Link URL for provider.
   * GET /api/social/:provider/link-url (Protected: Bearer <token>)
   */
  getLinkUrl: async (provider) => {
    return await request(`/social/${encodeURIComponent(provider)}/link-url`, {
      method: "GET",
    });
  },

  /**
   * Finish linking with the one-time code from the OAuth redirect.
   * POST /api/social/:provider/complete (Protected) Body: { code }
   */
  complete: async (provider, code) => {
    return await request(`/social/${encodeURIComponent(provider)}/complete`, {
      method: "POST",
      body: JSON.stringify({ code }),
    });
  },

  /**
   * Unlink a connected social provider account.
   * DELETE /api/social/:provider (Protected: Bearer <token>)
   */
  unlink: async (provider) => {
    return await request(`/social/${encodeURIComponent(provider)}`, {
      method: "DELETE",
    });
  },
};

export default socialApi;
