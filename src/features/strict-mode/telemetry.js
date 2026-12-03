/**
 * Typing-rhythm telemetry. Privacy by design (Spec 20.2, Engineering Design 8.3):
 * only timings and counts. Never code text, never which keys were pressed.
 */
export function createTypingStats() {
  let last = 0;
  let intervals = [];
  let keys = 0;
  let deletes = 0;
  let pauses = 0;
  return {
    /** call on keydown; `isDelete` is the only key information kept */
    record(now, isDelete) {
      if (last) {
        const d = now - last;
        if (d < 5000) intervals.push(d);
        else pauses += 1;
      }
      last = now;
      keys += 1;
      if (isDelete) deletes += 1;
    },
    /** 5-second batch summary, then reset */
    flush() {
      const sorted = [...intervals].sort((a, b) => a - b);
      const q = (p) => (sorted.length ? sorted[Math.min(sorted.length - 1, Math.floor(p * sorted.length))] : null);
      const out = { keys, p25: q(0.25), p50: q(0.5), p75: q(0.75), backspaceRatio: keys ? +(deletes / keys).toFixed(3) : 0, pauses };
      intervals = [];
      keys = 0;
      deletes = 0;
      pauses = 0;
      return out;
    },
  };
}
