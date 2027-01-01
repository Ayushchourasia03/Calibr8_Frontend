import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, ScrollRestoration, useLocation, useNavigate } from 'react-router';
import { BarChart3, CalendarCheck, Check, Coins, Code2, Flame, Gem, GraduationCap, List as ListIcon, Search, ShoppingBag, Star, User } from 'lucide-react';
import { useDaily, useMe } from '@/api/hooks';
import { rankFor } from '@/lib/scoring';
import { cn, fmt } from '@/lib/utils';
import { useHotkey } from '@/hooks';
import { Avatar, Button, IconButton, Kbd } from '@/components/ui';
import { signInPath } from '@/lib/auth';
import { getToken } from '@/lib/session';
import { StatDetailsModal } from '@/components/modals/StatDetailsModal';
import { LearnTabs, LEARN_TAB_PATHS } from './LearnTabs';
import { Logo } from './Logo';
import { ThemeToggle } from './ThemeToggle';
import { ThemeScene } from './scene/ThemeScene';
import { RaceTrack } from './scene/RaceCar';
import { useTheme } from '@/theme/ThemeProvider';

/** `also` lists the other routes that belong to a section; `account` hides it from signed-out visitors;
 *  `wide` drops it on phones, where the avatar in the top bar already goes there. */
const RAIL = [
  { to: '/today', label: 'Today', icon: CalendarCheck, also: ['/revise'], account: true },
  { to: '/problems', label: 'Problems', icon: ListIcon },
  { to: '/library', label: 'Learn', icon: GraduationCap, also: ['/prep', '/tracks', '/study', '/algorithms', '/videos', '/practice'] },
  { to: '/rankings', label: 'Rankings', icon: BarChart3 },
  { to: '/store', label: 'Store', icon: ShoppingBag },
  { to: '/profile', label: 'Profile', icon: User, also: ['/settings'], account: true, wide: true },
];

/** The one thing to do today: solve the daily question, or see that it is done. */
function DailyButton({ done, problemId }) {
  if (done) {
    return (
      <Link to="/today" aria-label="Daily question done. Go to Today" className="ml-2 inline-flex h-[38px] items-center gap-2 rounded-pill border border-line-strong bg-fill px-3.5 text-sm font-medium whitespace-nowrap text-fg no-underline transition hover:border-accent max-md:ml-0 max-md:px-2.5">
        <span className="grid size-[18px] place-items-center rounded-full bg-success text-[#04120b]"><Check size={12} strokeWidth={3} aria-hidden="true" /></span>
        Daily done
      </Link>
    );
  }
  return (
    <Button to={problemId ? `/solve/${problemId}` : '/problems'} aria-label="Solve today's question" className="ml-2 h-[38px] px-4 max-md:ml-0 max-md:px-3.5">
      <Code2 size={17} aria-hidden="true" /> Solve<span className="-ml-1 max-lg:hidden"> today's question</span>
    </Button>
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
  const loc = useLocation();
  const [stat, setStat] = useState(null);
  const tier = me ? rankFor(me.rating).name : '—';
  // signed-out visitors get search, the theme switch and both ways in
  const guest = useIsGuest();
  return (
    <header className="sticky top-2.5 z-30 col-span-full mx-3.5 mt-2.5 mb-3.5 flex h-[60px] items-center gap-3 rounded-pill border border-line bg-topbar pr-2.5 pl-4.5 shadow-glow glass max-md:mx-2 max-md:gap-1.5 max-md:pl-3">
      <Logo compact />
      {guest && <><SearchBox /><span className="grow xl:hidden" /><ThemeToggle /></>}
      {!guest && (
        <>
        <DailyButton done={me?.dailyDone} problemId={daily?.problemId} />
        <SearchBox />
        <IconButton label="Search" to="/problems" className="ml-auto xl:hidden max-md:ml-0">
          <Search size={18} aria-hidden="true" />
        </IconButton>
        {me && (
          <div className="flex gap-1.5 max-md:ml-auto" role="group" aria-label="Your stats">
            <StatChip icon={Star} label="Score" value={fmt(me.score)} onClick={() => setStat('score')} className="max-sm:hidden" />
            <StatChip icon={Gem} label="Tier" value={me.calibrating ? 'Calibrating' : tier} onClick={() => setStat('tier')} className="max-md:hidden" />
            <StatChip icon={Coins} label="Coins" value={fmt(me.coins)} onClick={() => setStat('coins')} className="max-md:hidden" />
            <StatChip icon={Flame} label="Streak" value={me.streak} onClick={() => setStat('streak')} iconClass="text-[#ff8a3d]" />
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
        <>
          <Button size="sm" variant="ghost" to={`${signInPath(loc)}&mode=login`}>Log in</Button>
          <Button size="sm" to={signInPath(loc)}>Get started</Button>
        </>
      )}
      <StatDetailsModal kind={stat} me={me} onClose={() => setStat(null)} />
    </header>
  );
}

export function LeftRail() {
  const guest = useIsGuest();
  const { pathname } = useLocation();
  // the marker on the rail's ruler slides to the current section
  const nav = useRef(null);
  const mark = useRef(null);
  useLayoutEffect(() => {
    const on = nav.current?.querySelector('[data-on]');
    mark.current.style.opacity = on ? 1 : 0;
    if (on) mark.current.style.transform = `translateY(${on.offsetTop + 26}px)`;
  }, [pathname, guest]);
  return (
    <nav
      ref={nav}
      aria-label="Sections"
      className="app-rail sticky top-[94px] z-25 col-start-1 row-start-2 flex flex-col items-center gap-1.5 self-start px-2 pt-2 pb-6 max-md:fixed max-md:inset-x-2 max-md:top-auto max-md:bottom-2 max-md:flex-row max-md:justify-around max-md:rounded-[22px] max-md:border max-md:border-line max-md:bg-topbar max-md:p-1.5 max-md:shadow-glow max-md:glass"
    >
      <span ref={mark} aria-hidden="true" className="rail-mark" />
      {RAIL.filter((r) => !(r.account && guest)).map(({ to, label, icon: I, also, wide }) => {
        const within = !!also?.some((p) => pathname === p || pathname.startsWith(`${p}/`));
        return (
          <NavLink
            key={to}
            to={to}
            data-on={pathname === to || pathname.startsWith(`${to}/`) || within || undefined}
            className={({ isActive }) =>
              cn(
                'group flex w-[72px] flex-col items-center gap-1.5 rounded-[18px] px-1 pt-2.5 pb-2 text-[11.5px] font-semibold whitespace-nowrap no-underline transition max-md:w-auto max-md:min-w-0 max-md:flex-1 max-md:px-0 max-md:py-1.5 max-md:text-[11px]',
                wide && 'max-md:hidden',
                isActive || within ? 'text-fg' : 'text-muted hover:text-fg',
              )
            }
          >
            {({ isActive }) => (
              <>
                <span className={cn('grid h-[34px] w-[42px] place-items-center rounded-[12px] transition max-md:h-7 max-md:w-9', isActive || within ? 'bg-grad text-on-accent shadow-btn' : 'group-hover:bg-fill')}>
                  <I size={18} aria-hidden="true" />
                </span>
                {label}
              </>
            )}
          </NavLink>
        );
      })}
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
      <TopBar />
      <LeftRail />
      <main id="main" tabIndex={-1} className="app-panel col-start-2 row-start-2 min-h-[calc(100vh-94px)] min-w-0 focus:outline-none max-md:col-start-1 max-md:pb-24">
        {scene && <ThemeScene skin={activeSkin} still={!motion} />}
        <div ref={page} className={wide ? 'px-3 pt-3 pb-3 max-md:pb-6' : cn('mx-auto px-8.5 pt-7.5 pb-18 max-md:px-4 max-md:pt-5.5', pathname === '/tracks' ? 'max-w-none' : listWide ? 'max-w-[1560px]' : 'max-w-[1240px]')}>
          {LEARN_TAB_PATHS.includes(pathname) && (
            <div className={pathname === '/tracks' ? 'mx-auto max-w-[1172px]' : undefined}><LearnTabs /></div>
          )}
          <Outlet />
        </div>
        {scene && activeSkin === 'racer' && <RaceTrack />}
      </main>
      <ScrollRestoration />
    </div>
  );
}
