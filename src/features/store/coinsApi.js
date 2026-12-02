/**
 * Coins APIs (/api/coins)
 * The backend is the only source of truth for balances.
 */
import { request } from "../../services/apiClient";

export const coinsApi = {
  /**
   * Coin balance and streak metrics.
   * GET /api/coins/balance (Protected)
   */
  getBalance: async () => {
    return await request("/coins/balance", { method: "GET" });
  },

  /**
   * Paginated coin transaction history, newest first.
   * GET /api/coins/history?limit=&offset= (Protected)
   */
  getHistory: async ({ limit = 20, offset = 0 } = {}) => {
    const params = new URLSearchParams({
      limit: String(limit),
      offset: String(offset),
    });
    return await request(`/coins/history?${params.toString()}`, {
      method: "GET",
    });
  },
};

export default coinsApi;
