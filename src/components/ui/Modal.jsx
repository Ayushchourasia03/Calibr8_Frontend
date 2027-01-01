import { useEffect, useId, useRef } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { cn } from '@/lib/utils';

const FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]),select,textarea,[tabindex]:not([tabindex="-1"])';

/**
 * Accessible dialog: focus moves in and is trapped, Escape closes, focus returns
 * to the opener, background scroll is locked. `dismissable={false}` for blocking
 * states such as a locked strict-mode question.
 */
export function Modal({ open, onClose, title, icon, children, footer, size = 'md', dismissable = true, role = 'dialog', className, center }) {
  const ref = useRef(null);
  const titleId = useId();
  // kept in a ref so a parent re-render (a ticking timer, a new onClose) never re-runs the focus effect
  const latest = useRef({ onClose, dismissable });
  useEffect(() => {
    latest.current = { onClose, dismissable };
  });
  useEffect(() => {
    if (!open) return;
    const opener = document.activeElement;
    const el = ref.current;
    // a field marked data-autofocus goes first (a search box), otherwise the first control
    const first = el?.querySelector('[data-autofocus]') ?? el?.querySelector(FOCUSABLE);
    (first ?? el)?.focus();
    const prevOverflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    const onKey = (e) => {
      if (e.key === 'Escape' && latest.current.dismissable) {
        e.stopPropagation();
        latest.current.onClose?.();
      }
      if (e.key === 'Tab' && el) {
        const items = [...el.querySelectorAll(FOCUSABLE)];
        if (!items.length) return;
        const [a, z] = [items[0], items[items.length - 1]];
        if (e.shiftKey && document.activeElement === a) (e.preventDefault(), z.focus());
        else if (!e.shiftKey && document.activeElement === z) (e.preventDefault(), a.focus());
      }
    };
    document.addEventListener('keydown', onKey, true);
    return () => {
      document.removeEventListener('keydown', onKey, true);
      document.documentElement.style.overflow = prevOverflow;
      opener?.focus?.();
    };
  }, [open]);

  if (!open) return null;
  const widths = { sm: 'w-[min(440px,100%)]', md: 'w-[min(560px,100%)]', lg: 'w-[min(820px,100%)]', xl: 'w-[min(1000px,100%)]' };
  return createPortal(
    <div className="fixed inset-0 z-60 grid animate-fade place-items-center bg-scrim p-4 backdrop-blur-sm">
      {dismissable && <div className="absolute inset-0" onClick={onClose} aria-hidden="true" />}
      <div
        ref={ref}
        role={role}
        aria-modal="true"
        aria-labelledby={title ? titleId : undefined}
        tabIndex={-1}
        className={cn(
          'relative max-h-[calc(100vh-32px)] animate-pop overflow-auto overscroll-contain [scrollbar-color:var(--line-strong)_transparent] [scrollbar-width:thin] rounded-xl border border-line-strong bg-sheet p-6 shadow-pop focus:outline-none sm:p-8',
          widths[size],
          center && 'text-center',
          className,
        )}
      >
        {dismissable && (
          <button type="button" onClick={onClose} aria-label="Close" className="absolute top-4 right-4 z-10 grid size-[38px] cursor-pointer place-items-center rounded-full border border-line-strong bg-card-2 hover:border-accent">
            <X size={18} aria-hidden="true" />
          </button>
        )}
        {icon}
        {title && <h2 id={titleId} className={cn('mb-2 text-xl', !center && 'pr-10')}>{title}</h2>}
        {children}
        {footer && <div className={cn('mt-6 flex flex-wrap gap-2', center ? 'justify-center' : 'justify-end')}>{footer}</div>}
      </div>
    </div>,
    document.body,
  );
}

/** Big icon used at the top of state dialogs. tone: accent | warn | danger */
export function StateIcon({ icon: I, tone = 'accent' }) {
  const bg = { accent: 'bg-grad', warn: 'bg-[linear-gradient(135deg,#d97706,#fbbf24)]', danger: 'bg-[linear-gradient(135deg,#e5384f,#ff6b81)]' }[tone];
  return (
    <div className={cn('mx-auto mb-4 grid size-[76px] place-items-center rounded-[24px] text-white shadow-btn', bg)}>
      <I size={34} aria-hidden="true" />
    </div>
  );
}
