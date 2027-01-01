import { NavLink } from 'react-router';
import { cn } from '@/lib/utils';

const TABS = [['/library', 'Library'], ['/prep', 'Study plans'], ['/tracks', 'Companies']];

/** One "Learn" section in the rail; these switch between its three parts. */
export function LearnTabs() {
  return (
    <nav aria-label="Learn" className="mb-6 flex w-fit max-w-full gap-1 overflow-x-auto rounded-pill border border-line bg-fill p-1 [scrollbar-width:none]">
      {TABS.map(([to, label]) => (
        <NavLink
          key={to}
          to={to}
          end
          className={({ isActive }) =>
            cn('inline-flex h-9 shrink-0 items-center rounded-pill px-4 text-[13.5px] font-semibold whitespace-nowrap no-underline transition-colors', isActive ? 'bg-grad text-on-accent shadow-btn' : 'text-muted hover:text-fg')
          }
        >
          {label}
        </NavLink>
      ))}
    </nav>
  );
}

export const LEARN_TAB_PATHS = TABS.map(([to]) => to);
