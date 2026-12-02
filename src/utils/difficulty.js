import { DIFFICULTY_LABELS } from "../data/constants";

/**
 * Index into DIFFICULTY_LABELS (0 Easy, 1 Medium, 2 Hard).
 * Accepts the backend's strings ("Easy", "MEDIUM", "mid") or an index.
 * @param {string|number} difficulty
 * @param {number} [fallback=0]
 */
export function difficultyIndex(difficulty, fallback = 0) {
  if (typeof difficulty === "number" && DIFFICULTY_LABELS[difficulty]) {
    return difficulty;
  }
  const normalized = String(difficulty ?? "").trim().toLowerCase();
  const index = DIFFICULTY_LABELS.findIndex(
    (label) => label.toLowerCase() === (normalized === "mid" ? "medium" : normalized),
  );
  return index < 0 ? fallback : index;
}

/** "Easy" | "Medium" | "Hard" for any difficulty value. */
export function difficultyLabel(difficulty, fallback = 0) {
  return DIFFICULTY_LABELS[difficultyIndex(difficulty, fallback)];
}

/** Base points, matching the backend catalog (problemResolver.js). */
export function pointsForDifficulty(difficulty) {
  return [10, 25, 50][difficultyIndex(difficulty)];
}
