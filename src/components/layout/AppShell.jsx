import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, ScrollRestoration, useLocation } from 'react-router';
import { BarChart3, BookOpen, Building2, CalendarCheck, Check, Coins, Flame, GraduationCap, List as ListIcon, ShoppingBag, Star } from 'lucide-react';
import { useDaily, useMe } from '@/api/hooks';
import { cn, fmt } from '@/lib/utils';
import { Button } from '@/components/ui';
import { signInPath } from '@/lib/auth';
import { hasSession } from '@/lib/session';
import { StatDetailsModal } from '@/components/modals/StatDetailsModal';
import { AccountMenu } from './AccountMenu';
import { GlobalSearch } from './GlobalSearch';
import { RaceTrack } from './scene/RaceCar';
import { ThemeScene } from './scene/ThemeScene';
import { useTheme } from '@/theme/ThemeProvider';
import { Logo } from './Logo';
import { ThemeToggle } from './ThemeToggle';

/** The one place to move between sections. Account pages live in the avatar menu. */
const RAIL = [
  ['/today', 'Today', CalendarCheck],
  ['/problems', 'Problems', ListIcon],
  ['/library', 'Learn', BookOpen],
  ['/prep', 'Prepare', GraduationCap],
  ['/tracks', 'Companies', Building2],
  ['/rankings', 'Rankings', BarChart3],
  ['/store', 'Store', ShoppingBag],
];
/** Pages that belong to a section but live at another address, so the rail still shows where you are. */
const SECTION_OF = [[/^\/(solve|sql)\//, '/problems'], [/^\/(study|algorithms|videos|practice)(\/|$)/, '/library'], [/^\/revise/, '/today']];

function StatChip({ icon: I, label, value, onClick, className, iconClass }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={`${label} ${value}, open details`}
      title={`${label}: see details`}
      className={cn('inline-flex h-10 cursor-pointer items-center gap-2 rounded-pill border border-line bg-card-2 pr-3 pl-2.5 text-[13px] whitespace-nowrap transition hover:-translate-y-px hover:border-accent max-md:h-9 max-md:px-2.5', className)}
    >
      <I size={15} aria-hidden="true" className={cn('text-accent-text', iconClass)} />
      <span className="text-muted max-lg:hidden">{label}</span>
      <b className="tabular-nums">{value}</b>
    </button>
  );
}

/**
 * True for signed-out visitors. While /me is still loading, a stored token means
 * "probably signed in", so signed-in chrome doesn't flash away on reload.
 */
export function useIsGuest() {
  const { data: me } = useMe();
  return me === null || (me === undefined && !hasSession());
}

export function TopBar({ slim }) {
  const { data: me } = useMe();
  const { data: daily } = useDaily();
  const loc = useLocation();
  const [stat, setStat] = useState(null);
  // signed-out visitors get just the logo and one way in
  const guest = useIsGuest();
  return (
    <header className={cn('sticky top-2.5 z-30 col-span-full mx-3.5 mt-2.5 mb-3.5 flex h-[60px] items-center gap-3 rounded-pill border border-line bg-topbar pr-2.5 pl-4.5 shadow-glow glass max-md:mx-2 max-md:gap-1.5 max-md:pl-3', slim && 'short:top-1.5 short:mt-1.5 short:mb-1.5 short:h-[50px]')}>
      <Logo compact />
      {!guest && (
        <>
        <Link
          to={!daily?.done && daily?.problemId ? `/solve/${daily.problemId}` : '/today'}
          className="ml-3 inline-flex h-[38px] items-center gap-2 rounded-pill border border-line-strong bg-fill px-3.5 text-sm font-medium whitespace-nowrap text-fg no-underline hover:border-accent max-sm:hidden"
          aria-label={daily?.done ? "Today's question is done. Open Today" : "Open today's question"}
        >
          {daily?.done ? (
            <span className="grid size-[18px] place-items-center rounded-full bg-success text-on-success"><Check size={12} strokeWidth={3} aria-hidden="true" /></span>
          ) : (
            <span className="size-2 rounded-full bg-accent-2 shadow-[0_0_0_4px_color-mix(in_srgb,var(--accent-2)_25%,transparent)]" />
          )}
          <span>{daily?.done ? 'Done for today' : 'Today’s question'}</span>
        </Link>
        <GlobalSearch />
        {me && <StatChip icon={Star} label="Points" value={fmt(me.score)} onClick={() => setStat('score')} />}
        {me && <StatChip icon={Coins} label="Coins" value={fmt(me.coins)} onClick={() => setStat('coins')} />}
        {me && <StatChip icon={Flame} label="Streak" value={`${me.streak} day${me.streak === 1 ? '' : 's'}`} onClick={() => setStat('streak')} iconClass="text-streak animate-flame origin-bottom" />}
        <ThemeToggle />
        </>
      )}
      {me ? (
        <AccountMenu me={me} onStat={setStat} />
      ) : guest ? (
        <div className="ml-auto flex items-center gap-2">
          <ThemeToggle />
          <Button size="sm" variant="ghost" to={signInPath(loc)}>Log in</Button>
          <Button size="sm" to={signInPath(loc, 'signup')}>Get started</Button>
        </div>
      ) : null}
      <StatDetailsModal kind={stat} me={me} onClose={() => setStat(null)} />
    </header>
  );
}

export function LeftRail({ slim }) {
  const { pathname } = useLocation();
  const guest = useIsGuest();
  const section = SECTION_OF.find(([re]) => re.test(pathname))?.[1];
  // the marker on the rail's ruler slides to the current section
  const nav = useRef(null);
  const mark = useRef(null);
  useLayoutEffect(() => {
    const on = nav.current?.querySelector('[data-on]');
    mark.current.style.opacity = on ? 1 : 0;
    if (on) mark.current.style.transform = `translateY(${on.offsetTop + 26}px)`;
  }, [pathname, guest, slim]);
  return (
    <nav
      ref={nav}
      aria-label="Sections"
      className={cn('app-rail sticky top-[94px] z-25 col-start-1 row-start-2 flex flex-col items-center gap-1.5 self-start px-2 pt-2 pb-6 max-md:fixed max-md:inset-x-2 max-md:top-auto max-md:bottom-2 max-md:flex-row max-md:justify-around max-md:rounded-[22px] max-md:border max-md:border-line max-md:bg-card-solid max-md:p-1.5 max-md:shadow-glow', slim && 'short:top-[62px] short:gap-0 short:pt-1')}
    >
      <span ref={mark} aria-hidden="true" className="rail-mark" />
      {RAIL.filter(([to]) => !(guest && to === '/today')).map(([to, label, I]) => (
        <NavLink
          key={to}
          to={to}
          data-on={pathname === to || pathname.startsWith(`${to}/`) || section === to || undefined}
          className={({ isActive }) =>
            cn(
              'group flex w-[72px] flex-col items-center gap-1.5 rounded-[18px] px-1 pt-2.5 pb-2 text-[11.5px] font-semibold whitespace-nowrap no-underline transition max-md:w-auto max-md:min-w-0 max-md:flex-1 max-md:px-0 max-md:py-1.5 max-md:text-[10px]',
              isActive || section === to ? 'text-fg' : 'text-muted hover:text-fg',
            )
          }
        >
          {({ isActive }) => (
            <>
              <span className={cn('grid h-[34px] w-[42px] place-items-center rounded-[12px] transition max-md:h-7 max-md:w-9', isActive || section === to ? 'bg-grad text-on-accent shadow-btn' : 'group-hover:bg-fill')}>
                <I size={18} aria-hidden="true" />
              </span>
              {label}
            </>
          )}
        </NavLink>
      ))}
    </nav>
  );
}

/** App shell: floating top bar, labelled left rail, glowing content panel. */
export function AppShell() {
  // The solve workspace (problem + editor side by side) uses the full width.
  const { pathname } = useLocation();
  const wide = /^\/(problems|solve)\/[^/]+\/?$/.test(pathname);
  const { activeSkin, motion } = useTheme();
  // the workspaces stay plain: nothing should move next to code
  const scene = !wide && !/^\/sql\/|\/dry-run$/.test(pathname);
  // a new page fades in quickly; opacity only, so nothing shifts under the pointer
  const page = useRef(null);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    if (motion) page.current?.animate?.([{ opacity: 0.25 }, { opacity: 1 }], { duration: 180, easing: 'ease-out' });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);
  return (
    <div className="grid min-h-screen grid-cols-[92px_minmax(0,1fr)] grid-rows-[auto_1fr] max-md:grid-cols-[minmax(0,1fr)]">
      <a href="#main" className="fixed -top-16 left-4 z-100 rounded-pill bg-accent px-4 py-2.5 font-semibold text-on-accent no-underline focus:top-3">Skip to content</a>
      <TopBar slim={wide} />
      <LeftRail slim={wide} />
      <main id="main" tabIndex={-1} className="app-panel col-start-2 row-start-2 min-h-[calc(100vh-94px)] min-w-0 focus:outline-none max-md:col-start-1 max-md:pb-24">
        {scene && <ThemeScene skin={activeSkin} still={!motion} />}
        <div ref={page} className={wide ? 'p-3 max-md:pb-6 short:p-2' : 'px-8.5 pt-7.5 pb-18 max-md:px-4 max-md:pt-5.5'}>
          <Outlet />
        </div>
        {scene && activeSkin === 'racer' && <RaceTrack />}
      </main>
      <ScrollRestoration />
    </div>
  );
}
