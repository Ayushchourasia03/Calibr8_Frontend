import { useEffect, useId, useRef, useState } from 'react';
import { cn } from '@/lib/utils';

/**
 * Accessible tabs (WAI-ARIA tabs pattern, arrow keys move focus and selection).
 * tabs: [{ id, label, icon?, content }] — controlled via value/onChange, or uncontrolled (optionally starting at defaultValue).
 */
export function Tabs({ tabs, value, defaultValue, onChange, variant = 'pill', className, panelClassName, label }) {
  const base = useId();
  const refs = useRef([]);
  const [own, setOwn] = useState(defaultValue);
  const current = value ?? own ?? tabs[0]?.id;
  const pick = (id) => {
    setOwn(id);
    onChange?.(id);
  };
  const idx = Math.max(0, tabs.findIndex((t) => t.id === current));

  // On phones the row scrolls sideways: keep the selected tab in view without moving the page
  const bar = useRef(null);
  useEffect(() => {
    const box = bar.current;
    const el = refs.current[idx];
    if (el && box.scrollWidth > box.clientWidth) box.scrollTo?.({ left: el.offsetLeft - 24, behavior: 'smooth' });
  }, [idx]);

  const onKey = (e) => {
    const n = tabs.length;
    const move = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    let next = null;
    if (move) next = (idx + move + n) % n;
    if (e.key === 'Home') next = 0;
    if (e.key === 'End') next = n - 1;
    if (next == null) return;
    e.preventDefault();
    pick(tabs[next].id);
    refs.current[next]?.focus();
  };

  return (
    <div className={className}>
      <div
        ref={bar}
        role="tablist"
        aria-label={label}
        onKeyDown={onKey}
        className={cn(
          'relative flex max-w-full flex-wrap gap-1 max-sm:flex-nowrap max-sm:overflow-x-auto max-sm:[scrollbar-width:none]',
          variant === 'pill' ? 'w-fit rounded-pill border border-line bg-fill p-1' : 'w-full border-b border-line',
        )}
      >
        {tabs.map((t, i) => {
          const on = i === idx;
          const I = t.icon;
          return (
            <button
              key={t.id}
              ref={(el) => (refs.current[i] = el)}
              role="tab"
              id={`${base}-t-${t.id}`}
              aria-selected={on}
              aria-controls={`${base}-p-${t.id}`}
              tabIndex={on ? 0 : -1}
              onClick={() => pick(t.id)}
              className={cn(
                'inline-flex shrink-0 cursor-pointer items-center gap-1.5 text-[13.5px] font-semibold whitespace-nowrap transition',
                variant === 'pill'
                  ? cn('h-[34px] rounded-pill px-3.5', on ? 'bg-card-solid text-fg shadow-seg ring-1 ring-line-strong' : 'text-muted hover:text-fg')
                  : cn('-mb-px h-11 border-b-2 px-3.5', on ? 'border-accent text-fg' : 'border-transparent text-muted hover:text-fg'),
              )}
            >
              {I && <I size={15} aria-hidden="true" />}
              {t.label}
            </button>
          );
        })}
      </div>
      {tabs.map((t, i) =>
        i === idx ? (
          <div key={t.id} role="tabpanel" id={`${base}-p-${t.id}`} aria-labelledby={`${base}-t-${t.id}`} tabIndex={0} className={cn('mt-4 animate-fade focus-visible:outline-none', panelClassName)}>
            {t.content}
          </div>
        ) : null,
      )}
    </div>
  );
}
