import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { loadThemeFonts, normaliseSkin } from './skins';

/**
 * Theme = dark | light (saved; light until the user picks one, or follows the system when selected).
 * Skin  = a store theme from ./skins.js ('default' is Monochrome).
 * Both are attributes on <html>, so every token swaps in CSS — no re-render needed.
 * index.html applies the saved values before first paint to avoid a flash.
 */
const ThemeCtx = createContext(null);
const KEY_THEME = 'calibr8.theme';
const KEY_SKIN = 'calibr8.skin';
const KEY_MOTION = 'calibr8.motion';

function read(key) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}
function write(key, value) {
  try {
    if (value == null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch {
    /* ignore */
  }
}
const reduced = () => !!window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
const systemTheme = () => (matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark');

export function ThemeProvider({ children, defaultTheme = 'light' }) {
  const [saved, setSaved] = useState(() => read(KEY_THEME));
  const [system, setSystem] = useState(systemTheme);
  const [skin, setSkinState] = useState(() => normaliseSkin(read(KEY_SKIN)));
  const [previewSkin, setPreviewSkin] = useState(null);
  const [motionOn, setMotionOn] = useState(() => read(KEY_MOTION) !== 'off');
  const [lessMotion, setLessMotion] = useState(reduced);
  const theme = saved === 'system' ? system : saved ?? defaultTheme;

  useEffect(() => {
    const m = matchMedia('(prefers-color-scheme: light)');
    const on = () => setSystem(systemTheme());
    m.addEventListener('change', on);
    return () => m.removeEventListener('change', on);
  }, []);

  // Background motion: off when the learner says so here, or when the device asks for less
  const motion = motionOn && !lessMotion;
  useEffect(() => {
    const m = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    const on = () => setLessMotion(reduced());
    m?.addEventListener?.('change', on);
    return () => m?.removeEventListener?.('change', on);
  }, []);
  useEffect(() => {
    document.documentElement.dataset.motion = motion ? 'on' : 'off';
  }, [motion]);
  const setMotion = useCallback((on) => {
    write(KEY_MOTION, on ? null : 'off');
    setMotionOn(on);
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  const activeSkin = normaliseSkin(previewSkin ?? skin);
  useEffect(() => {
    loadThemeFonts(activeSkin);
    const d = document.documentElement;
    if (activeSkin === 'default') delete d.dataset.skin;
    else d.dataset.skin = activeSkin;
  }, [activeSkin]);

  // the browser's own bar takes the page background of the chosen theme, not the system's
  useEffect(() => {
    const bg = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim();
    if (bg) document.querySelector('meta[name="theme-color"]')?.setAttribute('content', bg);
  }, [theme, activeSkin]);

  const setTheme = useCallback((t) => {
    write(KEY_THEME, t);
    setSaved(t);
  }, []);
  const toggleTheme = useCallback(() => setTheme(theme === 'dark' ? 'light' : 'dark'), [theme, setTheme]);
  const followSystem = useCallback(() => setTheme('system'), [setTheme]);
  const setSkin = useCallback((s) => {
    const id = normaliseSkin(s);
    write(KEY_SKIN, id);
    setSkinState(id);
    setPreviewSkin(null);
  }, []);

  const value = useMemo(
    () => ({ theme, setTheme, toggleTheme, followsSystem: saved === 'system', followSystem, skin, setSkin, previewSkin, setPreviewSkin, activeSkin, motion, motionOn, lessMotion, setMotion }),
    [theme, setTheme, toggleTheme, saved, followSystem, skin, setSkin, previewSkin, activeSkin, motion, motionOn, lessMotion, setMotion],
  );
  return <ThemeCtx.Provider value={value}>{children}</ThemeCtx.Provider>;
}

export function useTheme() {
  const ctx = useContext(ThemeCtx);
  if (!ctx) throw new Error('useTheme must be used inside <ThemeProvider>');
  return ctx;
}
