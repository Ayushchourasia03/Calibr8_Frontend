import { Link } from 'react-router';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { pageSlots } from '@/lib/pages';
import { cn } from '@/lib/utils';

const cell = 'inline-flex h-9 min-w-9 items-center justify-center rounded-pill px-2 max-sm:min-w-8.5 max-sm:px-1 text-[13px] font-semibold tabular-nums no-underline transition-colors';
const plain = 'text-muted hover:bg-fill-2 hover:text-fg';

/**
 * Numbered pages as real links, so they can be opened in a new tab and the Back button works.
 * to(n) gives the link for a page, onGo runs after a page is chosen, onAim when the pointer or focus reaches one.
 */
export function Pager({ page, pages, to, onGo, onAim, label = 'Pages', className }) {
  if (pages < 2) return null;
  const link = (n) => ({
    to: to(n),
    preventScrollReset: true,
    onPointerEnter: () => onAim?.(n),
    onFocus: () => onAim?.(n),
    // a modified click opens another tab: this page stays where it is
    onClick: (e) => { if (!e.ctrlKey && !e.metaKey && !e.shiftKey) onGo?.(n); },
  });
  const step = (n, name, children) => (n >= 1 && n <= pages
    ? <Link {...link(n)} aria-label={`${name} page`} className={cn(cell, plain, 'sm:px-3')}>{children}</Link>
    : <span aria-hidden="true" className={cn(cell, 'text-subtle opacity-50 sm:px-3')}>{children}</span>);
  return (
    <nav aria-label={label} className={className}>
      <ul className="m-0 flex list-none items-center gap-0.5 p-0 sm:gap-1">
        <li>{step(page - 1, 'Previous', <><ChevronLeft size={16} aria-hidden="true" /><span className="max-sm:hidden">Previous</span></>)}</li>
        {pageSlots(page, pages).map((n, i) => (
          // phones keep the first, the last and the numbers next to this page
          <li key={n ?? `gap-${i}`} className={cn(n && n !== 1 && n !== pages && Math.abs(n - page) > 1 && 'max-sm:hidden')}>
            {n == null ? <span aria-hidden="true" className={cn(cell, 'text-subtle max-sm:min-w-5 max-sm:px-0')}>…</span>
              : n === page ? <Link {...link(n)} aria-current="page" aria-label={`Page ${n}`} className={cn(cell, 'bg-grad text-on-accent shadow-btn')}>{n}</Link>
                : <Link {...link(n)} aria-label={`Page ${n}`} className={cn(cell, plain)}>{n}</Link>}
          </li>
        ))}
        <li>{step(page + 1, 'Next', <><span className="max-sm:hidden">Next</span><ChevronRight size={16} aria-hidden="true" /></>)}</li>
      </ul>
    </nav>
  );
}
