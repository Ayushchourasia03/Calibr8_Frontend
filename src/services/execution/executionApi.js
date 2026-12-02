/**
 * Centralized Execution API Service
 * Conforms to PRD Section 4 and API details.md Section 10.
 *
 * Provides batch-only execution endpoints, submission status polling,
 * and asynchronous complexity analysis.
 */
import { request } from "../apiClient";
import { normalizeSubmission } from "./executionTypes";

// Run is judged synchronously: the backend may wait up to 30 s for a judge
// slot and then spend up to its evaluation budget, so allow for both.
const RUN_TIMEOUT_MS = 180_000;
// Async submit only waits for a judge slot before answering 202.
const SUBMIT_TIMEOUT_MS = 60_000;

const cleanLanguage = (language) =>
  (language || "python").toLowerCase().replace(/[^a-z0-9]/g, "");

export const executionApi = {
  /**
   * List supported execution languages and compilers.
   * GET /api/execution/languages
   */
  getLanguages: async () => {
    return await request("/execution/languages", { method: "GET" });
  },

  /**
   * Run code against visible testcases (synchronous; returns the verdict).
   * POST /api/execution/run
   *
   * @param {Object} params
   * @param {string} params.slug - Problem slug
   * @param {string} [params.problemId] - Problem ID
   * @param {string} params.language - Language key (cpp, c, java, python, javascript)
   * @param {string} params.code - Source code string
   * @param {AbortSignal} [params.signal] - Cancels the request
   */
  run: async ({ slug, problemId, language, code, signal }) => {
    if (!code || !code.trim()) {
      throw new Error("Code string is required.");
    }

    const res = await request("/execution/run", {
      method: "POST",
      signal,
      timeoutMs: RUN_TIMEOUT_MS,
      body: JSON.stringify({
        slug,
        problemId,
        language: cleanLanguage(language),
        code,
      }),
    });

    return normalizeSubmission(res);
  },

  /**
   * Submit code for full multi-tier evaluation against all testcases.
   *
   * Default (wait=false): POST /api/execution/submissions answers 202 with a
   * submission id right away; poll getSubmission() for the verdict.
   * wait=true: POST /api/execution/submit holds the request until judged.
   *
   * @param {Object} params
   * @param {string} params.slug - Problem slug
   * @param {string} [params.problemId] - Problem ID
   * @param {string} params.language - Language key
   * @param {string} params.code - Source code string
   * @param {string} [params.idempotencyKey] - Optional UUID to prevent duplicate execution
   * @param {boolean} [params.wait=false] - Hold connection until complete
   * @param {AbortSignal} [params.signal] - Cancels the request
   */
  submit: async ({ slug, problemId, language, code, idempotencyKey, wait = false, signal }) => {
    if (!code || !code.trim()) {
      throw new Error("Code string is required.");
    }

    const headers = {};
    if (idempotencyKey) {
      headers["Idempotency-Key"] = idempotencyKey;
    }

    const res = await request(wait ? "/execution/submit" : "/execution/submissions", {
      method: "POST",
      headers,
      signal,
      timeoutMs: wait ? RUN_TIMEOUT_MS : SUBMIT_TIMEOUT_MS,
      body: JSON.stringify({
        slug,
        problemId,
        language: cleanLanguage(language),
        code,
      }),
    });

    return normalizeSubmission(res);
  },

  /**
   * Retrieve execution status, verdict, and complexity result.
   * GET /api/execution/submissions/:id
   *
   * @param {string} id - Submission ID
   * @param {{ signal?: AbortSignal }} [options]
   */
  getSubmission: async (id, { signal } = {}) => {
    if (!id) throw new Error("Submission ID is required.");
    const res = await request(`/execution/submissions/${encodeURIComponent(id)}`, {
      method: "GET",
      signal,
    });
    return normalizeSubmission(res);
  },

  /**
   * Empirical complexity profile of an accepted submission.
   * GET /api/execution/submissions/:id/complexity
   */
  getSubmissionComplexity: async (id) => {
    if (!id) throw new Error("Submission ID is required.");
    return await request(
      `/execution/submissions/${encodeURIComponent(id)}/complexity`,
      { method: "GET" },
    );
  },

  /**
   * Standalone complexity analysis endpoint.
   * POST /api/execution/analyze-complexity
   *
   * @param {Object} params
   * @param {string} params.language
   * @param {string} params.code
   */
  analyzeComplexity: async ({ language, code }) => {
    if (!code || !code.trim()) {
      throw new Error("Code string is required.");
    }
    return await request("/execution/analyze-complexity", {
      method: "POST",
      body: JSON.stringify({ language: cleanLanguage(language), code }),
    });
  },
};

export default executionApi;
