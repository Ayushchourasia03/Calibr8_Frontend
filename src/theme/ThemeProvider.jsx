import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

/**
 * Theme = dark | light (saved; falls back to the system setting when nothing is saved).
 * Skin  = default | pixel | neon | race (store cosmetics).
 * Both are attributes on <html>, so every token swaps in CSS — no re-render needed.
 * index.html applies the saved values before first paint to avoid a flash.
 */
const ThemeCtx = createContext(null);
const KEY_THEME = 'calibr8.theme';
const KEY_SKIN = 'calibr8.skin';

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
const systemTheme = () => (matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark');

export function ThemeProvider({ children }) {
  const [saved, setSaved] = useState(() => read(KEY_THEME));
  const [system, setSystem] = useState(systemTheme);
  const [skin, setSkinState] = useState(() => read(KEY_SKIN) ?? 'default');
  const [previewSkin, setPreviewSkin] = useState(null);
  const theme = saved ?? system;

  useEffect(() => {
    const m = matchMedia('(prefers-color-scheme: light)');
    const on = () => setSystem(systemTheme());
    m.addEventListener('change', on);
    return () => m.removeEventListener('change', on);
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  const activeSkin = previewSkin ?? skin;
  useEffect(() => {
    const d = document.documentElement;
    if (activeSkin === 'default') delete d.dataset.skin;
    else d.dataset.skin = activeSkin;
  }, [activeSkin]);

  const setTheme = useCallback((t) => {
    write(KEY_THEME, t);
    setSaved(t);
  }, []);
  const toggleTheme = useCallback(() => setTheme(theme === 'dark' ? 'light' : 'dark'), [theme, setTheme]);
  const setSkin = useCallback((s) => {
    write(KEY_SKIN, s);
    setSkinState(s);
    setPreviewSkin(null);
  }, []);

  const value = useMemo(
    () => ({ theme, setTheme, toggleTheme, followsSystem: saved == null, followSystem: () => (write(KEY_THEME, null), setSaved(null)), skin, setSkin, previewSkin, setPreviewSkin }),
    [theme, setTheme, toggleTheme, saved, skin, setSkin, previewSkin],
  );
  return <ThemeCtx.Provider value={value}>{children}</ThemeCtx.Provider>;
}

export function useTheme() {
  const ctx = useContext(ThemeCtx);
  if (!ctx) throw new Error('useTheme must be used inside <ThemeProvider>');
  return ctx;
}
