/**
 * Daily Problem APIs (/api/daily-problem)
 * Optional auth: anonymous callers get the problem; signed-in callers also get
 * their completion status and streak.
 */
import { request } from "../../services/apiClient";

export const dailyProblemApi = {
  /**
   * Today's daily problem (IST day) with the caller's completion and streak.
   * GET /api/daily-problem
   * Response: { success, istDate, problem: { id, slug, title, difficulty, tags,
   *   solvedCount }, reward, completed, completedAt, streak, longestStreak,
   *   nextRefreshAt, nextRefreshMs }
   */
  getToday: async ({ signal } = {}) => {
    return await request("/daily-problem", { method: "GET", signal });
  },

  /**
   * Past daily problems up to today, newest first.
   * GET /api/daily-problem/history?page=&limit=
   * Response: { success, page, limit, total, totalPages,
   *   history: [{ istDate, problem, completed, completedAt }] }
   */
  getHistory: async ({ page = 1, limit = 30, signal } = {}) => {
    const params = new URLSearchParams({
      page: String(page),
      limit: String(limit),
    });
    return await request(`/daily-problem/history?${params.toString()}`, {
      method: "GET",
      signal,
    });
  },
};

export default dailyProblemApi;
