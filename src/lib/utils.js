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
  /** Keys that start with a prefix, without the app's own "calibr8." part. */
  keys(prefix = '') {
    try {
      return Object.keys(localStorage).filter((k) => k.startsWith(`calibr8.${prefix}`)).map((k) => k.slice('calibr8.'.length));
    } catch {
      return [];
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

/** Offers a text as a file download. */
export function saveFile(name, text, type = 'application/json') {
  const href = URL.createObjectURL(new Blob([text], { type }));
  Object.assign(document.createElement('a'), { href, download: name }).click();
  setTimeout(() => URL.revokeObjectURL(href), 10_000);
}

/** Names of the modifier keys on this computer, for shortcut hints. */
const MAC = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform ?? '');
export const MOD_KEY = MAC ? '⌘' : 'Ctrl';
export const ALT_KEY = MAC ? '⌥' : 'Alt';

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** An http(s) address, or null. Use it for every link that comes from someone else's data. */
export function safeHttpUrl(value) {
  try {
    const url = new URL(value);
    return ['http:', 'https:'].includes(url.protocol) ? url.href : null;
  } catch {
    return null;
  }
}
