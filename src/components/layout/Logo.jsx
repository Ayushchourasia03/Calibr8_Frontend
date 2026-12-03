import { Link } from 'react-router';
import { cn } from '@/lib/utils';

export function Logo({ className, compact }) {
  return (
    <Link to="/" aria-label="Calibr8 home" className={cn('inline-flex items-center gap-2 font-display text-xl font-bold tracking-[-0.03em] whitespace-nowrap text-fg no-underline', className)}>
      <span className="grid size-[30px] place-items-center rounded-[10px] bg-grad text-[15px] text-white shadow-btn">8</span>
      <span className={cn(compact && 'max-sm:hidden')}>
        Calibr<b className="text-accent-text">8</b>
      </span>
    </Link>
  );
}
