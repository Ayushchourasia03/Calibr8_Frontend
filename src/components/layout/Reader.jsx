import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { ArrowLeft, ArrowRight, Check, ChevronLeft, ChevronRight, Menu } from 'lucide-react';
import { Modal } from '@/components/ui';
import { cn, storage } from '@/lib/utils';

const SHOWN = 'reader.contents'; // whether the list is open beside the lesson, remembered on this device
const round = 'grid size-9 shrink-0 cursor-pointer place-items-center rounded-full text-muted transition-colors hover:bg-fill-2 hover:text-fg';

function Entry({ it, number, on, onPick, onAim }) {
  return (
    <Link
      to={it.to}
      aria-current={on ? 'page' : undefined}
      data-autofocus={on || undefined}
      onClick={onPick}
      onPointerEnter={() => onAim?.(it)}
      onFocus={() => onAim?.(it)}
      className={cn('flex items-start gap-2.5 rounded-[10px] px-2.5 py-2 text-[13.5px] leading-snug no-underline transition-colors', on ? 'bg-grad font-semibold text-on-accent shadow-btn' : 'font-medium text-muted hover:bg-fill-2 hover:text-fg')}
    >
      {number != null && <span aria-hidden="true" className="w-5 shrink-0 text-[12px] leading-[1.55] tabular-nums opacity-70">{number}</span>}
      <span className="min-w-0 grow">{it.label}</span>
      {it.note && <span className={cn('shrink-0 rounded-pill px-2 text-[11px] leading-[1.7] font-semibold', on ? 'border border-current' : 'bg-success-bg text-success')}>{it.note}</span>}
      {it.done && <Check size={15} strokeWidth={3} role="img" aria-label="Check passed" className={cn('mt-0.5 shrink-0', !on && 'text-subtle')} />}
    </Link>
  );
}

/** Every lesson at once: nothing to open or close. A group without a title is a single lesson. */
function Contents({ groups, current, label, onPick, onAim }) {
  const nav = useRef(null);
  // bring the open lesson into the list's own view; the page itself never moves
  useEffect(() => {
    const on = nav.current.querySelector('[aria-current="page"]');
    const box = nav.current.closest('[data-list],[role="dialog"]');
    if (!on || !box) return;
    const [a, b] = [on.getBoundingClientRect(), box.getBoundingClientRect()];
    if (a.top < b.top + 8 || a.bottom > b.bottom - 48) box.scrollTop += a.top - b.top - box.clientHeight / 2;
  }, [current, groups]);
  const entry = (it, number) => <Entry key={it.slug} it={it} number={number} on={it.slug === current} onPick={onPick} onAim={onAim} />;
  return (
    <nav ref={nav} aria-label={label}>
      <ol className="m-0 grid list-none gap-0.5 p-0">
        {groups.map((g) => (
          <li key={g.id}>
            {g.title ? (
              <>
                <p className="m-0 flex gap-2.5 px-2.5 pt-2 pb-1 text-[13.5px] leading-snug font-semibold text-fg">
                  {g.number != null && <span aria-hidden="true" className="w-5 shrink-0 text-[12px] leading-[1.55] font-medium text-subtle tabular-nums">{g.number}</span>}
                  {g.title}
                </p>
                <ol className={cn('m-0 mb-1 grid list-none gap-0.5 border-l border-line-strong p-0 pl-[9px]', g.number != null ? 'ml-5' : 'ml-3')}>
                  {g.items.map((it) => <li key={it.slug}>{entry(it)}</li>)}
                </ol>
              </>
            ) : entry(g.items[0], g.number)}
          </li>
        ))}
      </ol>
    </nav>
  );
}

/**
 * The sections of the open lesson, with the one being read marked.
 * With a reading scale (`scale`) above them, the mark slides from section to section.
 */
export function Outline({ items, scale }) {
  const [at, setAt] = useState(items[0]?.id);
  const list = useRef(null);
  const mark = useRef(null);
  useEffect(() => {
    let frame = 0;
    const read = () => {
      frame = 0;
      const found = items.map(({ id }) => document.getElementById(id)).filter(Boolean);
      const end = window.scrollY > 0 && window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
      setAt((end ? found.at(-1) : found.filter((el) => el.getBoundingClientRect().top < 170).at(-1) ?? found[0])?.id);
    };
    const soon = () => { frame ||= requestAnimationFrame(read); };
    soon();
    window.addEventListener('scroll', soon, { passive: true });
    return () => { cancelAnimationFrame(frame); window.removeEventListener('scroll', soon); };
  }, [items]);
  useEffect(() => {
    if (!mark.current) return;
    const place = () => {
      const box = list.current;
      const on = box.querySelector('[aria-current]');
      if (!on) return;
      mark.current.style.transform = `translateY(${on.offsetTop}px)`;
      mark.current.style.height = `${on.offsetHeight}px`;
      // a list longer than the screen follows along
      if (box.scrollHeight > box.clientHeight) box.scrollTop = on.offsetTop - box.clientHeight / 2;
    };
    place();
    window.addEventListener('resize', place);
    return () => window.removeEventListener('resize', place);
  }, [at]);
  if (scale) {
    return (
      <nav aria-label="On this page" className="flex max-h-[calc(100vh-112px)] flex-col rounded-xl border border-line bg-card p-3.5 shadow-card card-glass">
        {scale}
        <p className="m-0 mt-4 mb-1.5 px-2.5 text-[13px] font-semibold text-fg">On this page</p>
        <div ref={list} className="relative min-h-0 overflow-y-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <span ref={mark} aria-hidden="true" className="toc-mark absolute inset-x-0 top-0 rounded-md bg-fill-2" />
          <ol className="m-0 list-none p-0">
            {items.map(({ id, label, done }) => (
              <li key={id}>
                <Link replace to={{ hash: id }} aria-current={at === id ? 'true' : undefined} className={cn('relative flex items-start gap-1.5 rounded-md px-2.5 py-1.5 text-[12.5px] leading-snug no-underline transition-colors', at === id ? 'font-semibold text-fg' : 'text-muted hover:text-fg')}>
                  <span className="min-w-0 grow">{label}</span>
                  {done && <Check size={13} strokeWidth={3} role="img" aria-label="Check passed" className="mt-0.5 shrink-0 text-subtle" />}
                </Link>
              </li>
            ))}
          </ol>
        </div>
      </nav>
    );
  }
  return (
    <nav aria-label="On this page" className="rounded-xl border border-line bg-card p-3.5 shadow-card card-glass">
      <p className="m-0 mb-2 text-[13px] font-semibold text-fg">On this page</p>
      <ol className="m-0 list-none border-l border-line-strong p-0">
        {items.map(({ id, label }) => (
          <li key={id}>
            <Link replace to={{ hash: id }} aria-current={at === id ? 'true' : undefined} className={cn('-ml-px block border-l-2 py-1.5 pl-3 text-[12.5px] leading-snug no-underline transition-colors', at === id ? 'border-fg font-semibold text-fg' : 'border-transparent text-muted hover:text-fg')}>{label}</Link>
          </li>
        ))}
      </ol>
    </nav>
  );
}

/**
 * Lessons with their contents beside them, so moving around a subject never means leaving the page.
 * Computers keep the list open on the left (the three-line button hides it); phones open it from a bar that stays in reach.
 * groups: [{ id, number?, title?, items: [{ slug, to, label, done?, note? }] }]
 * `scale` is the reading scale of the lesson: it is in the bar while there is no room for a column beside the text.
 */
export function Reader({ title, groups, current, top, status, scale, onAim, end, children }) {
  const all = groups.flatMap((g) => g.items);
  const at = all.findIndex((it) => it.slug === current);
  const [prev, next] = at < 0 ? [] : [all[at - 1], all[at + 1]];
  const [shown, setShown] = useState(() => storage.get(SHOWN, true) !== false);
  const [drawer, setDrawer] = useState(false);
  const root = useRef(null);
  const asked = useRef(false);
  const show = (v) => { asked.current = true; storage.set(SHOWN, v); setShown(v); };
  // the pressed button goes away with its bar: focus moves to the one that brings it back
  useEffect(() => {
    if (asked.current) root.current.querySelector(shown ? '[data-hide]' : '[data-show]')?.focus();
    asked.current = false;
  }, [shown]);
  const list = (onPick) => <Contents groups={groups} current={current} label={`${title} lessons`} onPick={onPick} onAim={onAim} />;
  const step = (it, name, I) => (it
    ? <Link to={it.to} aria-label={`${name}: ${it.label}`} title={it.label} onPointerEnter={() => onAim?.(it)} className={round}><I size={18} aria-hidden="true" /></Link>
    : <span aria-hidden="true" className="grid size-9 shrink-0 place-items-center text-subtle opacity-40"><I size={18} /></span>);
  const open = 'h-9 shrink-0 cursor-pointer items-center gap-2 rounded-pill bg-grad px-4 text-[13px] font-semibold text-on-accent shadow-btn';

  return (
    <div ref={root} className={cn('grid grid-cols-[minmax(0,1fr)] items-start gap-5', shown && 'lg:grid-cols-[264px_minmax(0,1fr)] xl:grid-cols-[292px_minmax(0,1fr)]')}>
      {shown && (
        <aside aria-label="Contents" className="flex max-h-[calc(100vh-112px)] flex-col overflow-hidden rounded-xl border border-line bg-card shadow-card card-glass max-lg:hidden lg:sticky lg:top-[94px] lg:-mb-14">
          <div className="border-b border-line p-3">
            <div className="flex items-center gap-2">
              <button type="button" data-hide="" onClick={() => show(false)} aria-label="Hide contents" title="Hide contents" className={round}><Menu size={18} aria-hidden="true" /></button>
              <div className="min-w-0 grow">{top ?? <b className="text-[14.5px]">{title}</b>}</div>
            </div>
            {status && <div className="px-2.5 pt-2.5">{status}</div>}
          </div>
          <div data-list="" className="min-h-0 overflow-y-auto p-2 pb-7 [mask-image:linear-gradient(#000_calc(100%-28px),transparent)] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">{list()}</div>
        </aside>
      )}

      <div className="@container min-w-0">
        <div className={cn('sticky top-[78px] z-20 mb-4 flex items-center gap-1.5 rounded-pill border border-line-strong bg-card-solid p-1 shadow-card', shown && (scale ? 'lg:@min-[860px]:hidden' : 'lg:hidden'))}>
          <button type="button" data-show="" onClick={() => show(true)} className={cn(open, 'hidden', !shown && 'lg:inline-flex')}><Menu size={16} aria-hidden="true" /> Contents</button>
          <button type="button" aria-haspopup="dialog" aria-expanded={drawer} onClick={() => setDrawer(true)} className={cn(open, 'inline-flex lg:hidden')}><Menu size={16} aria-hidden="true" /> Contents</button>
          {scale && <div className="min-w-0 grow pr-1 pl-2.5 @min-[860px]:hidden">{scale}</div>}
          <span className={cn('min-w-0 grow truncate px-1 text-center text-[13px] font-medium text-muted tabular-nums', scale && '@max-[860px]:hidden')}><span className="max-sm:hidden">{title}{at >= 0 && ', '}</span>{at >= 0 && `${at + 1} of ${all.length}`}</span>
          {step(prev, 'Previous', ChevronLeft)}
          {step(next, 'Next', ChevronRight)}
        </div>
        {children}
        {at >= 0 && (
          <nav aria-label="Next and previous" className="mt-5 grid gap-3 sm:grid-cols-2">
            {prev ? (
              <Link to={prev.to} className="group flex items-center gap-3 rounded-xl border border-line bg-card px-4 py-3 text-fg no-underline shadow-card transition-colors card-glass hover:border-line-strong max-sm:order-2">
                <ArrowLeft size={16} aria-hidden="true" className="shrink-0 text-subtle group-hover:text-accent-text" />
                <span className="min-w-0"><span className="block text-[12px] text-subtle">Previous</span><b className="line-clamp-2 text-[14px]">{prev.label}</b></span>
              </Link>
            ) : <span className="max-sm:hidden" />}
            {(next || end) && (
              <Link to={next ? next.to : end.to} onPointerEnter={() => next && onAim?.(next)} className="group flex items-center justify-end gap-3 rounded-xl border border-line-strong bg-card px-4 py-3 text-right text-fg no-underline shadow-card transition-colors card-glass hover:border-accent">
                <span className="min-w-0"><span className="block text-[12px] text-subtle">{next ? 'Next' : 'You reached the end'}</span><b className="line-clamp-2 text-[14px]">{next ? next.label : end.label}</b></span>
                <ArrowRight size={16} aria-hidden="true" className="shrink-0 text-subtle group-hover:text-accent-text" />
              </Link>
            )}
          </nav>
        )}
      </div>

      <Modal open={drawer} onClose={() => setDrawer(false)} title={top ? 'Contents' : title} className="fixed top-2 bottom-2 left-2 h-auto max-h-none w-[min(350px,calc(100vw-16px))] self-stretch p-4 [animation:drawer-in_0.22s_cubic-bezier(0.23,1,0.32,1)_both]! [scrollbar-width:none]! sm:p-4 [&::-webkit-scrollbar]:hidden">
        <div className="mt-4 mb-3 grid gap-3">{top}{status}</div>
        {list(() => setDrawer(false))}
      </Modal>
    </div>
  );
}
