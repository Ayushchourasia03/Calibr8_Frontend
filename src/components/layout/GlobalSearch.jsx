import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import { Search } from 'lucide-react';
import { useAlgorithms, useProblems } from '@/api/hooks';
import { CODING_TOPICS } from '@/config';
import { DESIGN_LESSONS } from '@/content/system-design';
import { useHotkey, useMediaQuery } from '@/hooks';
import { cn } from '@/lib/utils';
import { IconButton, Kbd, Modal } from '@/components/ui';

/** Input plus suggestions: problems from the API, topics and algorithms from what is already loaded. */
function SearchField({ inputRef, autoFocus, onDone, hint, inline }) {
  const navigate = useNavigate();
  const id = useId();
  const [text, setText] = useState('');
  const [term, setTerm] = useState('');
  const [open, setOpen] = useState(false);
  const [at, setAt] = useState(-1);
  const box = useRef(null);
  useEffect(() => {
    const t = setTimeout(() => setTerm(text.trim()), 250);
    return () => clearTimeout(t);
  }, [text]);
  useEffect(() => {
    if (!open) return undefined;
    const away = (e) => !box.current?.contains(e.target) && setOpen(false);
    document.addEventListener('pointerdown', away);
    return () => document.removeEventListener('pointerdown', away);
  }, [open]);

  const active = term.length >= 2;
  const problems = useProblems({ q: term, page: 1, limit: 5 }, { enabled: active, placeholderData: undefined });
  const algorithms = useAlgorithms().data;
  const options = useMemo(() => {
    if (!active) return [];
    const t = term.toLowerCase();
    const hit = (s) => s.toLowerCase().includes(t);
    const topics = CODING_TOPICS.filter((x) => hit(x.name)).slice(0, 3);
    const designs = DESIGN_LESSONS.filter((l) => hit(l.name) || hit('System design')).slice(0, 3);
    const algos = Object.values(algorithms ?? {}).flat().filter(([, name]) => hit(name)).slice(0, 3);
    return [
      ...(problems.data?.items ?? []).slice(0, 5).map((p) => ({ group: 'Problems', label: p.title, to: `/problems/${p.id}`, note: p.topic })),
      ...topics.map((x) => ({ group: 'Topics', label: x.name, to: `/library/${x.slug}` })),
      ...designs.map((l) => ({ group: 'System design', label: l.name, to: `/study/system-design/${l.slug}` })),
      ...algos.map(([slug, name]) => ({ group: 'Algorithms', label: name, to: `/algorithms/${slug}` })),
      { group: 'All', label: `See every problem for “${term}”`, to: `/problems?q=${encodeURIComponent(term)}` },
    ];
  }, [active, term, problems.data, algorithms]);

  const go = (to) => {
    setOpen(false);
    setText('');
    setAt(-1);
    onDone?.();
    navigate(to);
  };
  const onKeyDown = (e) => {
    if (e.key === 'Escape' && open && inline) setOpen(false);
    if (!options.length || (e.key !== 'ArrowDown' && e.key !== 'ArrowUp')) return;
    e.preventDefault();
    setOpen(true);
    setAt((i) => (i + (e.key === 'ArrowDown' ? 1 : -1) + options.length) % options.length);
  };
  const shown = open && active;
  return (
    <div ref={box} className="relative w-full">
      <form role="search" onSubmit={(e) => { e.preventDefault(); if (shown && options[at]) go(options[at].to); else if (text.trim()) go(`/problems?q=${encodeURIComponent(text.trim())}`); }}>
        <Search size={15} aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-subtle" />
        <input
          ref={inputRef}
          type="search"
          role="combobox"
          aria-label="Search problems, topics and algorithms"
          aria-expanded={shown}
          aria-controls={`${id}-list`}
          aria-autocomplete="list"
          aria-activedescendant={shown && at >= 0 ? `${id}-${at}` : undefined}
          data-autofocus={autoFocus || undefined}
          autoComplete="off"
          value={text}
          onChange={(e) => { setText(e.target.value); setOpen(true); setAt(-1); }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKeyDown}
          placeholder="Search problems, topics, algorithms"
          className="h-10 w-full rounded-pill border border-line bg-fill pr-11 pl-10 text-[14px] text-fg placeholder:text-subtle hover:border-accent focus:border-accent focus:ring-4 focus:ring-accent/20 focus:outline-none"
        />
        {hint && !text && <span className="pointer-events-none absolute top-1/2 right-2.5 -translate-y-1/2"><Kbd>/</Kbd></span>}
      </form>
      {shown && (
        <ul id={`${id}-list`} role="listbox" aria-label="Suggestions" className={cn('m-0 max-h-[60vh] list-none overflow-y-auto p-1.5', inline ? 'absolute top-[calc(100%+10px)] right-0 left-0 z-10 min-w-[320px] rounded-lg border border-line-strong bg-card-solid shadow-pop' : 'mt-3')}>
          {options.map((o, i) => (
            <li key={o.to} role="presentation">
              {o.group !== 'All' && o.group !== options[i - 1]?.group && <span className="block px-3 pt-2 pb-1 text-[11px] font-bold tracking-[0.08em] text-subtle uppercase">{o.group}</span>}
              <div
                id={`${id}-${i}`}
                role="option"
                aria-selected={i === at}
                onPointerDown={(e) => e.preventDefault()}
                onClick={() => go(o.to)}
                onPointerMove={() => i !== at && setAt(i)}
                className={cn('flex cursor-pointer items-center gap-3 rounded-md px-3 py-2 text-[14px]', i === at && 'bg-fill-2', o.group === 'All' && 'mt-1 border-t border-line text-muted')}
              >
                <span className="min-w-0 grow truncate">{o.label}</span>
                {o.note && <span className="shrink-0 text-[12px] text-subtle">{o.note}</span>}
              </div>
            </li>
          ))}
          {problems.isFetching && <li className="px-3 py-2 text-[13px] text-muted" role="presentation">Searching problems…</li>}
        </ul>
      )}
    </div>
  );
}

/** A field in the top bar on laptops, a button that opens the same search in a dialog below 1280 px. "/" works everywhere. */
export function GlobalSearch() {
  const wide = useMediaQuery('(min-width: 1280px)');
  const input = useRef(null);
  const [dialog, setDialog] = useState(false);
  useHotkey('/', () => (wide ? input.current?.focus() : setDialog(true)));
  if (wide) return <div className="ml-auto max-w-[400px] flex-[1_1_260px]"><SearchField inputRef={input} inline hint /></div>;
  return (
    <>
      <IconButton label="Search" onClick={() => setDialog(true)} className="ml-auto"><Search size={18} aria-hidden="true" /></IconButton>
      <Modal open={dialog} onClose={() => setDialog(false)} title="Search" size="md"><SearchField autoFocus onDone={() => setDialog(false)} /></Modal>
    </>
  );
}
