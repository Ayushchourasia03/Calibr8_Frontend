import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

/** Join class names; later Tailwind utilities win over earlier conflicting ones. */
export const cn = (...args) => twMerge(clsx(...args));

const nf = new Intl.NumberFormat('en-IN');
export const fmt = (n) => (typeof n === 'number' ? nf.format(n) : n);

export const pct = (x, digits = 0) => `${(x * 100).toFixed(digits)}%`;

export function duration(sec) {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function idempotencyKey() {
  return globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

export const storage = {
  get(key, fallback = null) {
    try {
      const v = localStorage.getItem(`calibr8.${key}`);
      return v === null ? fallback : JSON.parse(v);
    } catch {
      return fallback;
    }
  },
  set(key, value) {
    try {
      localStorage.setItem(`calibr8.${key}`, JSON.stringify(value));
    } catch {
      /* storage can be unavailable (private mode, quota) — the app still works */
    }
  },
  remove(key) {
    try {
      localStorage.removeItem(`calibr8.${key}`);
    } catch {
      /* ignore */
    }
  },
};

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
