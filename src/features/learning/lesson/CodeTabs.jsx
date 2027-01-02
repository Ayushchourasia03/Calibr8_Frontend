import { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { CodeView } from '@/components/ui';
import { CODE_LANGS } from '@/lib/lesson';
import { cn } from '@/lib/utils';

/** One program in several languages. Choosing a language changes every program of the lesson. */
export function CodeTabs({ code, output, lang, onLang }) {
  const shown = code[lang] ? lang : Object.keys(code)[0];
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code[shown]);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch { /* the code can still be selected by hand */ }
  };
  return (
    <div className="my-5 overflow-hidden rounded-lg border border-line-strong">
      <div className="flex items-center justify-between gap-2 border-b border-line bg-fill px-2 py-1.5">
        <div role="group" aria-label="Language" className="flex gap-0.5">
          {Object.keys(CODE_LANGS).filter((l) => code[l]).map((l) => (
            <button key={l} type="button" aria-pressed={shown === l} onClick={() => onLang(l)} className={cn('h-8 cursor-pointer rounded-pill px-3.5 text-[13px] font-semibold transition-colors', shown === l ? 'bg-card-solid shadow-card' : 'text-muted hover:text-fg')}>{CODE_LANGS[l]}</button>
          ))}
        </div>
        <button type="button" onClick={copy} className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-pill px-3 text-[12.5px] font-semibold text-muted hover:bg-fill-2 hover:text-fg">{copied ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}{copied ? 'Copied' : 'Copy'}</button>
      </div>
      <CodeView code={code[shown]} lang={shown} label={`${CODE_LANGS[shown]} code`} className="rounded-none border-0 [scrollbar-width:thin]" />
      {output && (
        <div className="border-t border-line bg-fill px-4 py-2.5">
          <p className="m-0 mb-1 text-[12px] font-semibold text-muted">Prints</p>
          <pre className="m-0 overflow-x-auto font-mono text-[13px] leading-relaxed">{output}</pre>
        </div>
      )}
    </div>
  );
}
