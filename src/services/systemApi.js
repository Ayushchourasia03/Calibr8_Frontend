/**
 * System & Health APIs
 * Conforms strictly to API details.md Section 4.
 */
import { request } from "./apiClient";

export const systemApi = {
  /**
   * Root API service manifest.
   * GET /
   */
  getInfo: () => request("/", { headers: { Accept: "application/json" } }),

  /**
   * Liveness check (no dependencies).
   * GET /api/health
   */
  health: () => request("/api/health", { timeoutMs: 8_000 }),

  /**
   * Readiness check: database and CodeBox reachability. Answers 503 with the
   * same body while a dependency is down, so callers get the checks either way.
   * GET /api/health/ready
   */
  ready: async () => {
    try {
      return await request("/api/health/ready", { timeoutMs: 8_000 });
    } catch (err) {
      if (err?.status === 503 && err.data && typeof err.data === "object") {
        return err.data;
      }
      throw err;
    }
  },

  /**
   * Ping / pong probe.
   * GET /api/ping or GET /ping
   */
  ping: () => request("/api/ping", { timeoutMs: 8_000 }),
};

export default systemApi;
