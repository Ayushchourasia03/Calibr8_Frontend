import { lazy, Suspense } from 'react';
import { MONACO_LANG } from '@/config';
import { useTheme } from '@/theme/ThemeProvider';
import { CodeView } from '@/components/ui';

// Monaco is ~2 MB: load it only when an editor is on screen (PRD §10).
// Note: @monaco-editor/react loads Monaco from a CDN by default. For a strict
// Content-Security-Policy, self-host it with loader.config({ monaco }) (open question in the PRD).
const Monaco = lazy(() => import('@monaco-editor/react'));

function defineThemes(monaco) {
  const css = getComputedStyle(document.documentElement);
  const v = (n) => css.getPropertyValue(n).trim() || undefined;
  monaco.editor.defineTheme('calibr8-dark', {
    base: 'vs-dark', inherit: true,
    rules: [{ token: 'keyword', foreground: 'c792ea' }, { token: 'string', foreground: 'c3e88d' }, { token: 'number', foreground: 'f78c6c' }, { token: 'comment', foreground: '5c6b86', fontStyle: 'italic' }],
    colors: { 'editor.background': '#030712', 'editor.lineHighlightBackground': '#0d1a36', 'editorLineNumber.foreground': '#4a5a78' },
  });
  monaco.editor.defineTheme('calibr8-light', {
    base: 'vs', inherit: true,
    rules: [{ token: 'keyword', foreground: '7c3aed' }, { token: 'string', foreground: '15803d' }, { token: 'number', foreground: 'c2410c' }, { token: 'comment', foreground: '8a96ad', fontStyle: 'italic' }],
    colors: { 'editor.background': v('--code') ?? '#f7f9ff', 'editor.lineHighlightBackground': '#e8efff' },
  });
}

/**
 * Code editor. In strict mode autocomplete, snippets, suggestions and the
 * context menu are off (they insert long text and are a form of help).
 */
export function CodeEditor({ value, onChange, language = 'Python3', strict = false, onMount, height = 420, readOnly = false, label = 'Code editor' }) {
  const { theme } = useTheme();
  const options = {
    fontSize: 14,
    fontFamily: 'ui-monospace, "JetBrains Mono", "Cascadia Code", Consolas, monospace',
    minimap: { enabled: false },
    scrollBeyondLastLine: false,
    padding: { top: 14 },
    tabSize: 4,
    readOnly,
    ariaLabel: label,
    automaticLayout: true,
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
  const fallback = <CodeView code={value ?? ''} className="rounded-none border-0" label={`${label} (loading)`} />;
  return (
    <Suspense fallback={fallback}>
      <Monaco
        height={height}
        language={MONACO_LANG[language] ?? language.toLowerCase()}
        value={value}
        onChange={(v) => onChange?.(v ?? '')}
        theme={theme === 'light' ? 'calibr8-light' : 'calibr8-dark'}
        beforeMount={defineThemes}
        onMount={onMount}
        options={options}
        loading={fallback}
      />
    </Suspense>
  );
}
