import { useEffect, useRef, useState } from 'react';
import { ArrowUpDown, ListFilter, Search, X } from 'lucide-react';
import { cn } from '@/lib/utils';

const TOOL = 'relative inline-flex h-9 shrink-0 cursor-pointer items-center gap-2 rounded-pill px-3 text-[13.5px] whitespace-nowrap transition-colors';
const IDLE = 'bg-fill text-muted hover:bg-fill-2 hover:text-fg';
const SET = 'bg-fill-2 font-semibold text-fg';

export function SearchField({ value, onChange }) {
  return (
    <label className="relative min-w-[55%] flex-1 sm:max-w-[280px] sm:min-w-[160px]">
      <span className="sr-only">Search questions</span>
      <Search size={15} aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-subtle" />
      <input type="search" value={value} onChange={(e) => onChange(e.target.value)} placeholder="Search questions" className="h-9 w-full rounded-pill border border-transparent bg-fill pr-3 pl-10 text-[13.5px] text-fg placeholder:text-subtle focus:border-accent focus:outline-none" />
    </label>
  );
}

/** Looks like a button, with a native select underneath for keyboards, phones and screen readers. `idle` is its text before a choice. */
export function SortMenu({ value, onChange, options, idle }) {
  const label = (value && options.find(([v]) => v === value)?.[1]) || idle;
  return (
    <label className={cn(TOOL, value ? SET : IDLE, 'max-sm:w-9 max-sm:justify-center max-sm:px-0')}>
      <span className="sr-only">Sort</span>
      <ArrowUpDown size={15} aria-hidden="true" />
      <span aria-hidden="true" className="max-sm:hidden">{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)} className="absolute inset-0 cursor-pointer opacity-0">
        {options.map(([v, l]) => <option key={v || 'first'} value={v}>{l}</option>)}
      </select>
    </label>
  );
}

/** Every filter behind one button. `groups`: [{ key, label, value, options: [[value, label]] }], '' means any. */
export function FilterMenu({ groups, onPick }) {
  const [open, setOpen] = useState(false);
  const box = useRef(null);
  const button = useRef(null);
  const used = groups.filter((g) => g.value).length;

  useEffect(() => {
    if (!open) return undefined;
    const away = (e) => !box.current?.contains(e.target) && setOpen(false);
    const onKey = (e) => {
      if (e.key !== 'Escape') return;
      setOpen(false);
      button.current?.focus();
    };
    document.addEventListener('pointerdown', away);
    document.addEventListener('focusin', away);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', away);
      document.removeEventListener('focusin', away);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div ref={box} className="relative shrink-0">
      <button ref={button} type="button" aria-label={used ? `Filter, ${used} in use` : 'Filter'} aria-expanded={open} aria-controls="problem-filters" onClick={() => setOpen((v) => !v)} className={cn(TOOL, used ? SET : IDLE, 'max-sm:w-9 max-sm:justify-center max-sm:px-0')}>
        <ListFilter size={16} aria-hidden="true" />
        <span className="max-sm:hidden">Filter</span>
        {used > 0 && <span className="grid size-[18px] place-items-center rounded-full bg-grad text-[11px] font-bold text-on-accent max-sm:absolute max-sm:-top-1 max-sm:-right-1">{used}</span>}
      </button>
      {open && (
        <div id="problem-filters" className="absolute top-[calc(100%+8px)] right-0 z-30 w-[304px] animate-fade rounded-lg border border-line-strong bg-card-solid p-4 shadow-pop sm:right-auto sm:left-0">
          {groups.map((g) => (
            <div key={g.key} role="group" aria-label={g.label} className="mb-4 last:mb-0">
              <p aria-hidden="true" className="m-0 mb-2 text-[13px] font-semibold">{g.label}</p>
              <div className="flex flex-wrap gap-1.5">
                {g.options.map(([v, l]) => (
                  <button key={v || 'any'} type="button" aria-pressed={g.value === v} onClick={() => onPick(g.key, v)} className={cn('h-8 cursor-pointer rounded-pill px-3 text-[13px] transition-colors', g.value === v ? 'bg-grad font-semibold text-on-accent' : 'bg-fill text-muted hover:bg-fill-2 hover:text-fg')}>{l}</button>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/** A filter in use, with its own way out. */
export function FilterChip({ label, onRemove }) {
  return (
    <button type="button" onClick={onRemove} aria-label={`Remove filter: ${label}`} className="inline-flex h-8 shrink-0 cursor-pointer items-center gap-1.5 rounded-pill border border-line-strong pr-2 pl-3 text-[13px] max-sm:order-1 transition-colors hover:border-accent">
      {label}<X size={13} aria-hidden="true" className="text-subtle" />
    </button>
  );
}
