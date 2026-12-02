/**
 * Authentication APIs (/api/auth)
 * Conforms strictly to API details.md Section 5.
 */
import { request, tokenStorage } from "../../services/apiClient";

/** Providers offered as "Continue with ..." on the sign-in modal. */
export const OAUTH_PROVIDERS = [
  { id: "google", label: "Google" },
  { id: "github", label: "GitHub" },
];

// The verifier proves that the tab finishing a "Continue with ..." sign-in is
// the tab that started it. sessionStorage is per tab and survives the round
// trip through the provider's page.
const OAUTH_VERIFIER_KEY = "calibr8:oauth-verifier";

const OAUTH_ERROR_MESSAGES = {
  CANCELLED: "Sign-in was cancelled.",
  EXPIRED: "The sign-in request expired. Please try again.",
  UNKNOWN_PROVIDER: "That sign-in option isn't supported.",
  CONFIGURATION: "This sign-in option isn't set up on the server yet.",
  AUTH_FAILED: "The provider didn't confirm your account. Please try again.",
  SERVER_ERROR: "Something went wrong while signing in. Please try again.",
};

/** Readable message for a ?auth_error=<CODE> redirect. */
export function oauthErrorMessage(code) {
  return OAUTH_ERROR_MESSAGES[code] || "Sign-in failed. Please try again.";
}

function base64url(bytes) {
  let binary = "";
  bytes.forEach((b) => {
    binary += String.fromCharCode(b);
  });
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export const authApi = {
  /**
   * Start "Continue with Google / GitHub". Returns the provider URL to
   * navigate to; the provider sends the browser back with ?auth_code.
   * POST /api/auth/oauth/:provider/start  Body: { challenge }
   */
  startOAuth: async (provider) => {
    if (!window.crypto?.subtle) {
      throw new Error("This sign-in option needs a secure (https) connection.");
    }
    const verifier = base64url(window.crypto.getRandomValues(new Uint8Array(32)));
    const digest = await window.crypto.subtle.digest(
      "SHA-256",
      new TextEncoder().encode(verifier),
    );

    const res = await request(`/auth/oauth/${encodeURIComponent(provider)}/start`, {
      method: "POST",
      skipAuth: true,
      body: JSON.stringify({ challenge: base64url(new Uint8Array(digest)) }),
    });
    if (!res?.url) {
      throw new Error("Could not start sign-in. Please try again.");
    }

    try {
      sessionStorage.setItem(OAUTH_VERIFIER_KEY, verifier);
    } catch {
      throw new Error("Your browser blocked session storage, which this sign-in option needs.");
    }
    return res.url;
  },

  /**
   * Finish "Continue with Google / GitHub" with the ?auth_code from the
   * redirect. Responds like login (isNewUser is true for a new account).
   * POST /api/auth/oauth/complete  Body: { code, verifier }
   */
  completeOAuth: async (code) => {
    let verifier = null;
    try {
      verifier = sessionStorage.getItem(OAUTH_VERIFIER_KEY);
      sessionStorage.removeItem(OAUTH_VERIFIER_KEY);
    } catch {
      // Treated as a missing verifier below.
    }
    if (!verifier) {
      throw new Error("This sign-in was started in another tab or has expired. Please try again.");
    }

    const res = await request("/auth/oauth/complete", {
      method: "POST",
      skipAuth: true,
      body: JSON.stringify({ code, verifier }),
    });
    if (res?.token) {
      tokenStorage.set(res.token);
    }
    return res;
  },

  /**
   * Register a new user account.
   * POST /api/auth/register
   * Body: { email, password, name }
   */
  register: async ({ name, email, password }) => {
    // Client-side security sanitization & validation
    const cleanEmail = (email || "").toLowerCase().trim();
    const cleanName = (name || "").trim();

    if (!cleanEmail || !/^\S+@\S+\.\S+$/.test(cleanEmail)) {
      throw new Error("Invalid email format.");
    }
    if (!password || password.length < 8) {
      throw new Error("Password must be at least 8 characters long.");
    }
    if (password.length > 72) {
      throw new Error("Password cannot exceed 72 bytes.");
    }
    if (password.toLowerCase() === cleanEmail.toLowerCase()) {
      throw new Error("Password must differ from the email address.");
    }

    const res = await request("/auth/register", {
      method: "POST",
      skipAuth: true,
      body: JSON.stringify({ name: cleanName, email: cleanEmail, password }),
    });

    if (res?.token) {
      tokenStorage.set(res.token);
    }
    return res;
  },

  /**
   * Log in an existing user.
   * POST /api/auth/login
   * Body: { email, password }
   */
  login: async ({ email, password }) => {
    const cleanEmail = (email || "").toLowerCase().trim();
    if (!cleanEmail || !password) {
      throw new Error("Email and password are required.");
    }

    const res = await request("/auth/login", {
      method: "POST",
      skipAuth: true,
      body: JSON.stringify({ email: cleanEmail, password }),
    });

    if (res?.token) {
      tokenStorage.set(res.token);
    }
    return res;
  },

  /**
   * Verify session & get authenticated user.
   * GET /api/auth/me (Protected: Bearer <token>)
   */
  getMe: async () => {
    return await request("/auth/me", { method: "GET" });
  },

  /**
   * Refresh JWT token.
   * POST /api/auth/refresh (Protected: Bearer <token>)
   */
  refresh: async () => {
    const res = await request("/auth/refresh", { method: "POST", renewsSession: true });
    if (res?.token) {
      tokenStorage.set(res.token);
    }
    return res;
  },

  /**
   * Change current account password. Other sessions are signed out and the
   * backend returns a replacement token for this one.
   * POST /api/auth/change-password (Protected: Bearer <token>)
   */
  changePassword: async ({ currentPassword, newPassword, oldPassword }) => {
    const finalCurrent = currentPassword || oldPassword;
    if (!finalCurrent || !newPassword) {
      throw new Error("Current and new password are required.");
    }
    if (newPassword.length < 8) {
      throw new Error("New password must be at least 8 characters long.");
    }

    const res = await request("/auth/change-password", {
      method: "POST",
      body: JSON.stringify({
        currentPassword: finalCurrent,
        newPassword,
      }),
    });
    if (res?.token) {
      tokenStorage.set(res.token);
    }
    return res;
  },

  /**
   * Log out user and revoke token.
   * POST /api/auth/logout (Protected: Bearer <token>)
   */
  logout: async () => {
    try {
      await request("/auth/logout", { method: "POST" });
    } catch (err) {
      console.warn("Logout warning:", err.message);
    } finally {
      tokenStorage.remove();
    }
    return { success: true, message: "Logged out successfully." };
  },

  /**
   * End every session of the account, including this one. On failure the
   * token is kept (a 401 already clears it), so the user can try again rather
   * than being signed out here while other devices stay signed in.
   * POST /api/auth/logout-all (Protected: Bearer <token>)
   */
  logoutAll: async () => {
    const res = await request("/auth/logout-all", { method: "POST" });
    tokenStorage.remove();
    return res;
  },

  /**
   * Permanently delete the account.
   * DELETE /api/users/me (Protected) Body: { password, confirm: "DELETE" }
   */
  deleteAccount: async ({ password }) => {
    if (!password) {
      throw new Error("Enter your password to delete your account.");
    }
    const res = await request("/users/me", {
      method: "DELETE",
      body: JSON.stringify({ password, confirm: "DELETE" }),
    });
    tokenStorage.remove();
    return res;
  },
};

export default authApi;
