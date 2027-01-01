import { useState } from 'react';
import { Link } from 'react-router';
import { Menu } from 'lucide-react';
import { IconButton, Modal } from '@/components/ui';
import { cn } from '@/lib/utils';
import { useIsGuest } from './AppShell';
import { SECTIONS } from './sections';

/** Three-line menu for the question pages, where the side rail is hidden to give the work more room. */
export function SectionMenu({ className }) {
  const [open, setOpen] = useState(false);
  const guest = useIsGuest();
  const close = () => setOpen(false);
  return (
    <>
      <IconButton label="Open menu" aria-haspopup="dialog" aria-expanded={open} onClick={() => setOpen(true)} className={cn('size-9 shrink-0', className)}>
        <Menu size={18} aria-hidden="true" />
      </IconButton>
      <Modal open={open} onClose={close} title="Go to" className="fixed top-2 bottom-2 left-2 h-auto max-h-none w-[min(280px,calc(100vw-16px))] self-stretch p-4 [animation:drawer-in_0.22s_cubic-bezier(0.23,1,0.32,1)_both]! sm:p-4">
        <nav aria-label="Sections" className="mt-5 grid gap-1">
          {SECTIONS.filter(([to]) => !(guest && to === '/today')).map(([to, label, I]) => {
            const here = to === '/problems';
            return (
              <Link key={to} to={to} onClick={close} className={cn('flex h-11 items-center gap-3 rounded-[12px] px-3 text-[15px] font-semibold no-underline transition-colors', here ? 'bg-fill-2 text-fg' : 'text-muted hover:bg-fill hover:text-fg')}>
                <I size={18} aria-hidden="true" /> {label}
              </Link>
            );
          })}
        </nav>
      </Modal>
    </>
  );
}
