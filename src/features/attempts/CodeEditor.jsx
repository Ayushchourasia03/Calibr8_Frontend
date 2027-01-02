import { lazy, Suspense, useEffect, useRef } from 'react';
import { MONACO_LANG } from '@/config';
import { useTheme } from '@/theme/ThemeProvider';
import { CodeView } from '@/components/ui';

// Monaco is large: load it only when an editor is on screen (PRD §10). It ships with the app, see ./monaco.js.
const Monaco = lazy(() => import('./monaco'));

/** Monaco only takes #rrggbb(aa); turn any CSS colour into that through the browser. */
function hex(color, fallback) {
  if (!color) return fallback;
  const ctx = hex.ctx ?? (hex.ctx = document.createElement('canvas').getContext('2d'));
  ctx.fillStyle = '#000';
  ctx.fillStyle = color;
  const v = ctx.fillStyle; // '#rrggbb' or 'rgba(r, g, b, a)'
  if (v.startsWith('#')) return v;
  const m = v.match(/[\d.]+/g);
  if (!m) return fallback;
  const [r, g, b, a = 1] = m.map(Number);
  const h = (n) => Math.round(n).toString(16).padStart(2, '0');
  return `#${h(r)}${h(g)}${h(b)}${a < 1 ? h(a * 255) : ''}`;
}

/**
 * Builds a Monaco theme from the active store theme's CSS tokens (--code, --sx-* …),
 * so the editor matches every theme in light and dark. Returns the theme name.
 */
function applyEditorTheme(monaco, mode, skin) {
  const css = getComputedStyle(document.documentElement);
  const v = (n, f) => hex(css.getPropertyValue(n).trim(), f);
  const strip = (c) => c.replace('#', '').slice(0, 6);
  const name = `c8-${skin}-${mode}`;
  monaco.editor.defineTheme(name, {
    base: mode === 'light' ? 'vs' : 'vs-dark',
    inherit: true,
    rules: [
      { token: '', foreground: strip(v('--code-fg', '#e5e5e5')) },
      { token: 'keyword', foreground: strip(v('--sx-kw', '#ffffff')), fontStyle: 'bold' },
      { token: 'type', foreground: strip(v('--sx-fn', '#d4d4d4')) },
      { token: 'identifier', foreground: strip(v('--code-fg', '#e5e5e5')) },
      { token: 'string', foreground: strip(v('--sx-str', '#a8a8a8')) },
      { token: 'number', foreground: strip(v('--sx-num', '#e5e5e5')) },
      { token: 'comment', foreground: strip(v('--sx-com', '#5e5e5e')), fontStyle: 'italic' },
      { token: 'delimiter', foreground: strip(v('--sx-op', '#bdbdbd')) },
      { token: 'operator', foreground: strip(v('--sx-op', '#bdbdbd')) },
    ],
    colors: {
      'editor.background': v('--code', '#0c0c0c'),
      'editor.foreground': v('--code-fg', '#e5e5e5'),
      'editor.lineHighlightBackground': v('--code-line', '#ffffff0d'),
      'editor.lineHighlightBorder': '#00000000',
      'editorLineNumber.foreground': v('--code-gutter', '#575757'),
      'editorLineNumber.activeForeground': v('--code-fg', '#e5e5e5'),
      'editorCursor.foreground': v('--accent', '#ededed'),
      'editor.selectionBackground': v('--fill-2', '#ffffff1a'),
      'editorIndentGuide.background1': v('--line', '#ffffff17'),
      'editorWidget.background': v('--card-solid', '#141414'),
      'editorWidget.border': v('--line-strong', '#ffffff2e'),
      'scrollbarSlider.background': v('--fill-2', '#ffffff1a'),
    },
  });
  monaco.editor.setTheme(name);
  return name;
}

/**
 * Code editor. In strict mode autocomplete, snippets, suggestions and the
 * context menu are off (they insert long text and are a form of help).
 */
export function CodeEditor({ value, onChange, language = 'Python3', strict = false, onMount, height = 420, readOnly = false, label = 'Code editor' }) {
  const { theme, activeSkin } = useTheme();
  const monacoRef = useRef(null);
  // re-theme the editor when the store theme or light/dark changes (after the CSS tokens swap)
  useEffect(() => {
    if (!monacoRef.current) return undefined;
    const id = requestAnimationFrame(() => applyEditorTheme(monacoRef.current, theme, activeSkin));
    return () => cancelAnimationFrame(id);
  }, [theme, activeSkin]);
  // The editor owns the text. What it reports comes back as `value` a moment later, and writing that
  // echo in again would undo keys typed in between, so only text from outside (a reset, another
  // language, a loaded draft) is written.
  const editorRef = useRef(null);
  const echoes = useRef([]);
  const writing = useRef(false); // true while we write, so a reset is not reported as typing
  const wanted = useRef(value);
  useEffect(() => {
    wanted.current = value;
    const at = echoes.current.indexOf(value);
    if (at >= 0) {
      echoes.current.splice(0, at + 1);
      return;
    }
    echoes.current = [];
    const editor = editorRef.current;
    const next = value ?? '';
    if (!editor || editor.getValue() === next) return;
    writing.current = true;
    editor.executeEdits('outside', [{ range: editor.getModel().getFullModelRange(), text: next, forceMoveMarkers: true }]);
    editor.pushUndoStop();
    writing.current = false;
  }, [value]);
  const options = {
    fontSize: 14,
    fontFamily: '"JetBrains Mono", ui-monospace, "Cascadia Code", Consolas, monospace',
    minimap: { enabled: false },
    scrollBeyondLastLine: false,
    padding: { top: 14 },
    tabSize: 4,
    readOnly,
    ariaLabel: label,
    automaticLayout: true,
    editContext: false, // type through a real text area: shortcuts, strict-mode paste rules and screen readers expect one
    ...(strict && {
      quickSuggestions: false,
      suggestOnTriggerCharacters: false,
      wordBasedSuggestions: 'off',
      parameterHints: { enabled: false },
      snippetSuggestions: 'none',
      inlineSuggest: { enabled: false },
      contextmenu: false,
      tabCompletion: 'off',
      acceptSuggestionOnEnter: 'off',
    }),
  };
  const fallback = <CodeView code={value ?? ''} lang={MONACO_LANG[language]} className="rounded-none border-0" label={`${label} (loading)`} />;
  return (
    <Suspense fallback={fallback}>
      <Monaco
        height={height}
        language={MONACO_LANG[language] ?? language.toLowerCase()}
        defaultValue={value}
        onChange={(v = '') => {
          if (writing.current) return;
          echoes.current.push(v);
          onChange?.(v);
        }}
        theme={`c8-${activeSkin}-${theme}`}
        beforeMount={(monaco) => {
          monacoRef.current = monaco;
          applyEditorTheme(monaco, theme, activeSkin);
        }}
        onMount={(editor, monaco) => {
          editorRef.current = editor;
          const text = wanted.current ?? '';
          if (editor.getValue() !== text) editor.setValue(text); // it changed while Monaco loaded
          onMount?.(editor, monaco);
        }}
        options={options}
        loading={fallback}
      />
    </Suspense>
  );
}
