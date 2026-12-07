import { useState } from 'react';
import { Link, NavLink, Outlet, ScrollRestoration, useLocation, useNavigate } from 'react-router';
import { BarChart3, BookOpen, CalendarCheck, Check, Code2, Coins, Flame, Gem, GraduationCap, List as ListIcon, Route, Search, ShoppingBag, Star, User } from 'lucide-react';
import { useDaily, useMe } from '@/api/hooks';
import { rankFor } from '@/lib/scoring';
import { cn, fmt } from '@/lib/utils';
import { useHotkey } from '@/hooks';
import { Avatar, Button, IconButton, Kbd } from '@/components/ui';
import { signInPath } from '@/lib/auth';
import { getToken } from '@/lib/session';
import { StatDetailsModal } from '@/components/modals/StatDetailsModal';
import { Logo } from './Logo';
import { ThemeToggle } from './ThemeToggle';

const RAIL = [
  ['/problems', 'Problems', ListIcon],
  ['/library', 'Library', BookOpen],
  ['/prep', 'Prep Hub', GraduationCap],
  ['/tracks', 'Tracks', Route],
  ['/rankings', 'Rankings', BarChart3],
  ['/profile', 'Profile', User],
  ['/store', 'Store', ShoppingBag],
];

function TopNavLink({ to, icon: I, children }) {
  return (
    <NavLink
      to={to}
      className={({ isActive }) =>
        cn(
          'inline-flex h-[38px] items-center gap-2 rounded-pill px-3.5 text-sm font-medium whitespace-nowrap text-fg no-underline transition max-lg:px-2.5',
          isActive ? 'bg-grad text-on-accent shadow-btn' : 'hover:bg-fill',
        )
      }
    >
      <I size={18} aria-hidden="true" />
      <span className="max-lg:sr-only">{children}</span>
    </NavLink>
  );
}

function StatChip({ icon: I, label, value, onClick, className, iconClass }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={`${label} ${value}, open details`}
      className={cn('inline-flex h-10 cursor-pointer items-center gap-2 rounded-pill border border-line bg-card-2 pr-3 pl-2.5 text-[13px] whitespace-nowrap transition hover:-translate-y-px hover:border-accent max-md:h-9 max-md:px-2.5', className)}
    >
      <I size={15} aria-hidden="true" className={cn('text-accent-text', iconClass)} />
      <span className="text-muted max-2xl:hidden">{label}</span>
      <b className="tabular-nums">{value}</b>
    </button>
  );
}

function SearchBox() {
  const navigate = useNavigate();
  const [q, setQ] = useState('');
  useHotkey('/', () => document.getElementById('global-search')?.focus());
  return (
    <form
      role="search"
      className="relative ml-auto max-w-[340px] flex-[1_1_220px] max-xl:hidden"
      onSubmit={(e) => {
        e.preventDefault();
        navigate(`/problems?q=${encodeURIComponent(q)}`);
      }}
    >
      <Search size={15} aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-subtle" />
      <label htmlFor="global-search" className="sr-only">Search problems, topics and algorithms</label>
      <input
        id="global-search"
        type="search"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Search problems, topics…"
        className="h-10 w-full rounded-pill border border-line bg-fill pr-12 pl-10 text-fg placeholder:text-subtle hover:border-accent focus:border-accent focus:ring-4 focus:ring-accent/20 focus:outline-none"
      />
      <span className="absolute top-1/2 right-2.5 -translate-y-1/2"><Kbd>/</Kbd></span>
    </form>
  );
}

/**
 * True for signed-out visitors. While /me is still loading, a stored token means
 * "probably signed in", so signed-in chrome doesn't flash away on reload.
 */
export function useIsGuest() {
  const { data: me } = useMe();
  return me === null || (me === undefined && !getToken());
}

export function TopBar() {
  const { data: me } = useMe();
  const { data: daily } = useDaily();
  const dailyHref = daily?.problemId ? `/problems/${daily.problemId}` : '/problems';
  const loc = useLocation();
  const [stat, setStat] = useState(null);
  const tier = me ? rankFor(me.rating).name : '—';
  // signed-out visitors get just the logo and one way in
  const guest = useIsGuest();
  return (
    <header className="sticky top-2.5 z-30 col-span-full mx-3.5 mt-2.5 mb-3.5 flex h-[60px] items-center gap-3 rounded-pill border border-line bg-topbar pr-2.5 pl-4.5 shadow-glow glass max-md:mx-2 max-md:gap-1.5 max-md:pl-3">
      <Logo compact />
      {!guest && (
        <>
        <nav aria-label="Primary" className="ml-2 flex gap-1 max-md:ml-0">
          <TopNavLink to="/today" icon={CalendarCheck}>Today</TopNavLink>
          <TopNavLink to={daily?.problemId ? `/solve/${daily.problemId}` : '/problems'} icon={Code2}>Solve</TopNavLink>
        </nav>
        <Link
          to={me?.dailyDone ? '/today' : dailyHref}
          className="inline-flex h-[38px] items-center gap-2 rounded-pill border border-line-strong bg-fill px-3.5 text-sm font-medium whitespace-nowrap text-fg no-underline hover:border-accent max-lg:px-2.5 max-sm:hidden"
          aria-label={me?.dailyDone ? 'Daily question done' : "Open today's daily question"}
        >
          {me?.dailyDone ? (
            <span className="grid size-[18px] place-items-center rounded-full bg-success text-[#04120b]"><Check size={12} strokeWidth={3} aria-hidden="true" /></span>
          ) : (
            <span className="size-2 rounded-full bg-accent-2 shadow-[0_0_0_4px_color-mix(in_srgb,var(--accent-2)_25%,transparent)]" />
          )}
          <span className="max-lg:sr-only">{me?.dailyDone ? 'Daily done' : 'Daily'}</span>
        </Link>
        <SearchBox />
        <IconButton label="Search" to="/problems" className="ml-auto xl:hidden max-md:ml-0">
          <Search size={18} aria-hidden="true" />
        </IconButton>
        {me && (
          <div className="flex gap-1.5 max-md:ml-auto" role="group" aria-label="Your stats">
            <StatChip icon={Star} label="Score" value={fmt(me.score)} onClick={() => setStat('score')} className="max-sm:hidden" />
            <StatChip icon={Gem} label="Tier" value={me.calibrating ? 'Calibrating' : tier} onClick={() => setStat('tier')} className="max-md:hidden" />
            <StatChip icon={Coins} label="Coins" value={fmt(me.coins)} onClick={() => setStat('coins')} className="max-md:hidden" />
            <StatChip icon={Flame} label="Streak" value={me.streak} onClick={() => setStat('streak')} iconClass="text-[#ff8a3d] animate-flame origin-bottom" />
          </div>
        )}
        <ThemeToggle />
        </>
      )}
      {me ? (
        <Link to="/profile" aria-label="Your profile" className="no-underline">
          <Avatar initials={me.initials ?? '··'} />
        </Link>
      ) : (
        <Button size="sm" to={signInPath(loc)} className={guest ? 'ml-auto' : 'max-md:ml-auto'}>Get started</Button>
      )}
      <StatDetailsModal kind={stat} me={me} onClose={() => setStat(null)} />
    </header>
  );
}

export function LeftRail() {
  return (
    <nav
      aria-label="Sections"
      className="sticky top-[94px] z-25 col-start-1 row-start-2 flex flex-col items-center gap-1.5 self-start px-2 pt-2 pb-6 max-md:fixed max-md:inset-x-2 max-md:top-auto max-md:bottom-2 max-md:flex-row max-md:justify-around max-md:rounded-[22px] max-md:border max-md:border-line max-md:bg-topbar max-md:p-1.5 max-md:shadow-glow max-md:glass"
    >
      {RAIL.map(([to, label, I]) => (
        <NavLink
          key={to}
          to={to}
          className={({ isActive }) =>
            cn(
              'group flex w-[72px] flex-col items-center gap-1.5 rounded-[18px] px-1 pt-2.5 pb-2 text-[11.5px] font-semibold whitespace-nowrap no-underline transition max-md:w-auto max-md:min-w-0 max-md:flex-1 max-md:px-0 max-md:py-1.5 max-md:text-[10px]',
              isActive ? 'text-fg' : 'text-muted hover:text-fg',
            )
          }
        >
          {({ isActive }) => (
            <>
              <span className={cn('grid h-[34px] w-[42px] place-items-center rounded-[12px] transition max-md:h-7 max-md:w-9', isActive ? 'bg-grad text-on-accent shadow-btn' : 'group-hover:bg-fill')}>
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
  // the problem list has a side column, so it gets a wider page
  const listWide = pathname === '/problems';
  return (
    <div className="grid min-h-screen grid-cols-[92px_minmax(0,1fr)] grid-rows-[auto_1fr] max-md:grid-cols-[minmax(0,1fr)]">
      <a href="#main" className="fixed -top-16 left-4 z-100 rounded-pill bg-accent px-4 py-2.5 font-semibold text-on-accent no-underline focus:top-3">Skip to content</a>
      <TopBar />
      <LeftRail />
      <main id="main" tabIndex={-1} className="app-panel col-start-2 row-start-2 min-h-[calc(100vh-94px)] min-w-0 focus:outline-none max-md:col-start-1 max-md:pb-24">
        <div className={wide ? 'px-3 pt-3 pb-3 max-md:pb-6' : cn('mx-auto px-8.5 pt-7.5 pb-18 max-md:px-4 max-md:pt-5.5', listWide ? 'max-w-[1560px]' : 'max-w-[1240px]')}>
          <Outlet />
        </div>
      </main>
      <ScrollRestoration />
    </div>
  );
}
