/**
 * Calibr8 Execution Polling & Submission Lifecycle Controller
 * Conforms to PRD Section 9 & 10.
 *
 * Coordinates submission status polling, trailing asynchronous complexity
 * polling, network retry backoff, and submission recovery.
 */
import { executionApi } from "./executionApi";
import { ComplexityStatus } from "./executionTypes";

const SUBMISSION_STORAGE_PREFIX = "calibr8_active_sub_";

/**
 * Stores active submission info for recovery across refreshes/navigation.
 * @param {string} problemKey - Problem slug or ID
 * @param {Object} subData - Submission details { id, problemKey, language, submittedAt }
 */
export function saveActiveSubmission(problemKey, subData) {
  if (!problemKey || !subData?.id) return;
  try {
    sessionStorage.setItem(
      `${SUBMISSION_STORAGE_PREFIX}${problemKey}`,
      JSON.stringify({
        ...subData,
        timestamp: Date.now(),
      }),
    );
  } catch {
    // SessionStorage may be restricted
  }
}

/**
 * Retrieves any pending submission for the given problem.
 * @param {string} problemKey
 * @returns {Object|null}
 */
export function getActiveSubmission(problemKey) {
  if (!problemKey) return null;
  try {
    const raw = sessionStorage.getItem(`${SUBMISSION_STORAGE_PREFIX}${problemKey}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    // Discard submissions older than 10 minutes as expired
    if (Date.now() - parsed.timestamp > 10 * 60 * 1000) {
      clearActiveSubmission(problemKey);
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

/**
 * Clears active submission reference from storage upon completion or abandon.
 * @param {string} problemKey
 */
export function clearActiveSubmission(problemKey) {
  if (!problemKey) return;
  try {
    sessionStorage.removeItem(`${SUBMISSION_STORAGE_PREFIX}${problemKey}`);
  } catch {
    // Ignore
  }
}

/**
 * Polls a submission until execution reaches a terminal state, then seamlessly
 * transitions to a slower polling interval for asynchronous complexity analysis
 * if complexity is still pending.
 *
 * @param {string} submissionId - Backend submission ID
 * @param {Object} options
 * @param {Function} [options.onExecutionProgress] - Callback on every poll update
 * @param {Function} [options.onExecutionComplete] - Callback when verdict is reached
 * @param {Function} [options.onComplexityUpdate] - Callback when complexity resolves
 * @param {AbortSignal} [options.signal] - Abort signal to cancel polling on unmount
 * @param {number} [options.executionIntervalMs=1000] - Interval for the first polls
 * @param {number} [options.slowExecutionIntervalMs=2000] - Interval once judging runs long
 * @param {number} [options.complexityIntervalMs=2000] - Slower interval for trailing complexity
 * @param {number} [options.maxExecutionWaitMs=240000] - Give up waiting for a verdict after this
 *   long. The backend may queue a submission for up to 30 s and then judge it
 *   for up to its 120 s evaluation budget, so this must exceed both.
 * @param {number} [options.maxComplexityAttempts=15] - Max polling cycles for complexity (~30s)
 * @returns {Promise<Object>} Final complete submission result
 */
export async function pollSubmissionWithComplexity(
  submissionId,
  {
    onExecutionProgress,
    onExecutionComplete,
    onComplexityUpdate,
    signal,
    executionIntervalMs = 1000,
    slowExecutionIntervalMs = 2000,
    complexityIntervalMs = 2000,
    maxExecutionWaitMs = 240_000,
    maxComplexityAttempts = 15,
  } = {},
) {
  if (!submissionId) {
    throw new Error("Cannot poll without a submission ID.");
  }

  let consecutiveErrors = 0;
  const maxConsecutiveErrors = 4;
  // Total time spent waiting on 429 answers before treating them as errors.
  const MAX_RATE_LIMITED_WAIT_MS = 120_000;
  let rateLimitedWaitMs = 0;
  let latestSubmission = null;
  let executionResolved = false;
  const startedAt = Date.now();

  // Phase 1: Execution Polling (Waiting for Verdict)
  for (let attempt = 0; Date.now() - startedAt < maxExecutionWaitMs; attempt++) {
    if (signal?.aborted) {
      throw new Error("Polling cancelled.");
    }

    try {
      latestSubmission = await executionApi.getSubmission(submissionId, { signal });
      consecutiveErrors = 0; // reset error counter on success
    } catch (err) {
      if (signal?.aborted) {
        throw new Error("Polling cancelled.", { cause: err });
      }
      // Gone (expired, other account) or signed out: retrying cannot help.
      if (err?.status === 404 || err?.status === 401) {
        throw new Error(
          err.status === 404
            ? "This submission is no longer available. Please submit again."
            : err.message || "Please sign in again to see your result.",
          { cause: err },
        );
      }
      // Rate limited (429): the submission is still being judged. Wait as long
      // as the server asks instead of giving up after a few quick retries
      // (many students can share one campus IP). Bounded in total.
      if (err?.status === 429 && rateLimitedWaitMs < MAX_RATE_LIMITED_WAIT_MS) {
        const retryAfterMs = Math.min(
          15_000,
          Math.max(1_000, Number(err.details?.retryAfterSeconds) * 1000 || 2_000),
        );
        rateLimitedWaitMs += retryAfterMs;
        await new Promise((r) => setTimeout(r, retryAfterMs));
        continue;
      }
      consecutiveErrors++;
      if (consecutiveErrors >= maxConsecutiveErrors) {
        throw new Error(
          err.message || "Failed to reach execution service after multiple retries.",
          { cause: err },
        );
      }
      // Bounded backoff retry
      await new Promise((r) => setTimeout(r, 1000 * consecutiveErrors));
      continue;
    }

    if (onExecutionProgress) {
      onExecutionProgress(latestSubmission);
    }

    if (latestSubmission.isTerminal) {
      executionResolved = true;
      if (onExecutionComplete) {
        onExecutionComplete(latestSubmission);
      }
      break;
    }

    await new Promise((r) =>
      setTimeout(r, attempt < 15 ? executionIntervalMs : slowExecutionIntervalMs),
    );
  }

  if (!executionResolved && !latestSubmission?.isTerminal) {
    throw new Error(
      "Judging is taking longer than usual. Your submission is still being processed; check back in a moment.",
    );
  }

  // Phase 2: Trailing details polling.
  // The backend saves the verdict row first, then caches the per-case results,
  // rewards and (for accepted code only) complexity once they are computed, so
  // the first terminal poll can arrive without them. Poll briefly until they
  // land; a submission that already has them needs no further requests.
  if (!submissionDetailsSettled(latestSubmission)) {
    consecutiveErrors = 0;
    for (let cAttempt = 0; cAttempt < maxComplexityAttempts; cAttempt++) {
      if (signal?.aborted) break;

      await new Promise((r) => setTimeout(r, complexityIntervalMs));
      if (signal?.aborted) break;

      try {
        latestSubmission = await executionApi.getSubmission(submissionId, { signal });
      } catch {
        consecutiveErrors++;
        if (consecutiveErrors >= maxConsecutiveErrors) break;
        continue;
      }

      const currentComplexity = latestSubmission.complexity;
      if (onComplexityUpdate && currentComplexity) {
        onComplexityUpdate(currentComplexity);
      }

      if (submissionDetailsSettled(latestSubmission)) break;
    }
  }

  return latestSubmission;
}

/**
 * True once a terminal submission carries its final details (results,
 * rewards, complexity) or can never get them.
 * @param {Object} submission - normalized submission
 */
export function submissionDetailsSettled(submission) {
  if (!submission?.isTerminal) return false;
  if (["ERROR", "CANCELLED", "INTERNAL_ERROR"].includes(submission.status)) return true;
  // The backend caches results, rewards and complexity in one write, so any
  // of them being present means the details are final.
  return (
    (submission.cases?.length ?? 0) > 0 ||
    Boolean(submission.reward) ||
    Boolean(submission.firstFailure) ||
    Boolean(submission.complexity && submission.complexity.status !== ComplexityStatus.PENDING)
  );
}
