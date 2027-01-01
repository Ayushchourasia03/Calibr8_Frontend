import { useEffect, useState } from 'react';
import { Link, Outlet, ScrollRestoration, useLocation } from 'react-router';
import { ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui';
import { cn } from '@/lib/utils';
import { TopBar, useIsGuest } from './AppShell';
import { Logo } from './Logo';

/** Public pages (landing, legal, auth): a site header for visitors, the app's top bar once signed in. */
export function SiteLayout({ footer = true }) {
  const guest = useIsGuest();
  return (
    <div className="flow-root min-h-screen">
      <a href="#main" className="fixed -top-16 left-4 z-100 rounded-pill bg-accent px-4 py-2.5 font-semibold text-on-accent no-underline focus:top-3">Skip to content</a>
      {guest ? <SiteHeader /> : <TopBar />}
      <main id="main" tabIndex={-1} className="focus:outline-none">
        <Outlet />
      </main>
      {footer && <SiteFooter />}
      <ScrollRestoration />
    </div>
  );
}

/**
 * Visitor header, in two states.
 * At the top it is the page's masthead: brand and one way in, on the content column, with a
 * hairline that fades out at both ends. It scrolls away with the hero.
 * Past the hero a small capsule slides in at the top centre, holding the brand and
 * Get started side by side, so the way in is always one tap away without a bar across the page.
 */
/** Landing sections reachable from the docked bar. */
const SECTIONS = [['how-it-works', 'How it works'], ['scoring', 'Scoring'], ['modes', 'Relaxed & strict'], ['concepts', 'Concept videos'], ['ranks', 'Ranks']];

function SiteHeader() {
  const { pathname } = useLocation();
  const [docked, setDocked] = useState(false);
  const [current, setCurrent] = useState(null);
  useEffect(() => {
    let frame = 0;
    const measure = () => {
      frame = 0;
      setDocked(window.scrollY > 160);
      // the section whose top has passed a third of the way down the screen
      let at = null;
      for (const [id] of SECTIONS) {
        const el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top < window.innerHeight / 3) at = id;
      }
      setCurrent(at);
    };
    // at most one measurement per frame, however many scroll events arrive
    const on = () => { frame ||= requestAnimationFrame(measure); };
    measure();
    window.addEventListener('scroll', on, { passive: true });
    return () => { window.removeEventListener('scroll', on); cancelAnimationFrame(frame); };
  }, [pathname]);
  const onAuth = pathname.startsWith('/auth') || pathname.startsWith('/onboarding');
  const cta = (size) => (
    <Button size={size} to="/auth?mode=signup" className="group/cta">
      Get started <ArrowRight size={size === 'sm' ? 15 : 16} aria-hidden="true" className="transition-transform group-hover/cta:translate-x-0.5" />
    </Button>
  );
  return (
    <>
      <header className="relative z-40 mx-auto max-w-[1360px] px-[8vw] max-md:px-5">
        <div className="flex h-[76px] items-center justify-between gap-4 max-md:h-16">
          <Logo />
          {!onAuth && <div className="flex items-center gap-2"><Button variant="ghost" to="/auth?mode=login" className="max-sm:hidden">Log in</Button>{cta('md')}</div>}
        </div>
        <span aria-hidden="true" className="block h-px bg-[linear-gradient(90deg,transparent,var(--line-strong)_18%,var(--line-strong)_82%,transparent)]" />
      </header>
      {!onAuth && (
        <div
          inert={!docked || undefined}
          className={cn(
            'fixed top-3 left-1/2 z-50 flex w-[min(1120px,calc(100%-24px))] -translate-x-1/2 items-center justify-between gap-4 rounded-pill border border-line-strong bg-topbar py-1.5 pr-1.5 pl-3 shadow-glow glass transition-[opacity,translate] duration-300 ease-out max-md:w-auto max-md:gap-6',
            docked ? 'translate-y-0 opacity-100' : 'pointer-events-none -translate-y-[140%] opacity-0',
          )}
        >
          <Logo />
          <nav aria-label="On this page" className="flex items-center gap-0.5 max-md:hidden">
            {SECTIONS.map(([id, label]) => (
              <Link
                key={id}
                to={`/#${id}`}
                aria-current={current === id ? 'location' : undefined}
                className={cn('rounded-pill px-3.5 py-2 text-[13.5px] font-semibold whitespace-nowrap no-underline transition-colors lg:px-4', current === id ? 'bg-fill-2 text-fg' : 'text-muted hover:bg-fill hover:text-fg')}
              >
                {label}
              </Link>
            ))}
          </nav>
          {cta('sm')}
        </div>
      )}
    </>
  );
}

const FOOTER_COLUMNS = [
  ['Topics', [['/library/array', 'Arrays'], ['/library/string', 'Strings'], ['/library/linked-list', 'Linked list'], ['/library/stack-and-queue', 'Stack and queue'], ['/library/tree', 'Trees'], ['/library/graph', 'Graphs'], ['/library/dynamic-programming', 'Dynamic programming'], ['/library', 'All topics']]],
  ['CS fundamentals', [['/study/dbms', 'DBMS'], ['/study/os', 'Operating systems'], ['/study/cn', 'Computer networks'], ['/study/oops', 'OOPs'], ['/study/system-design', 'System design'], ['/study', 'All subjects']]],
  ['Practice', [['/today', "Today's question"], ['/problems', 'Problem set'], ['/rankings', 'Rankings'], ['/algorithms', 'Algorithms library'], ['/store', 'Theme store']]],
  ['Calibr8', [['/#how', 'How it works'], ['/#scoring', 'Scoring'], ['/#modes', 'Relaxed and strict'], ['/#ranks', 'Ranks'], ['/tracks', 'Company tracks'], ['/privacy', 'Privacy'], ['/terms', 'Terms'], ['/privacy#strict', 'Strict-mode data']]],
];

export function SiteFooter() {
  return (
    <footer className="relative mt-24 border-t border-line bg-topbar text-[13.5px] text-muted glass">
      <div className="mx-auto max-w-[1360px] px-[8vw] max-md:px-5">
        <div className="grid gap-12 py-16 lg:grid-cols-[1.2fr_2.8fr]">
          <div>
            <Logo />
            <p className="mt-4 max-w-[300px] leading-relaxed">Get better quietly. The right question, in the right amount, every day.</p>
          </div>
          <nav aria-label="Footer" className="grid grid-cols-2 gap-x-8 gap-y-10 md:grid-cols-4">
            {FOOTER_COLUMNS.map(([title, links]) => (
              <div key={title}>
                <h2 className="mb-4 text-xs font-bold tracking-[0.09em] text-fg uppercase">{title}</h2>
                <ul className="m-0 list-none space-y-2.5 p-0">
                  {links.map(([to, l]) => <li key={to}><Link to={to} className="text-muted no-underline transition-colors hover:text-accent-text">{l}</Link></li>)}
                </ul>
              </div>
            ))}
          </nav>
        </div>
        <div className="flex flex-wrap items-center justify-end gap-3 border-t border-line py-6 text-xs text-subtle">
          <p className="m-0 max-w-[640px]">Company processes and pay are as reported publicly by candidates and change between years. Calibr8 is not affiliated with any company listed.</p>
        </div>
      </div>
    </footer>
  );
}

/** Focus layout: strict solve, assessments, rank reveal. No rail, minimal bar. */
export function FocusLayout({ bar, children }) {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-10 flex flex-wrap items-center gap-3 border-b border-line bg-topbar px-4.5 py-2.5 glass">{bar}</header>
      <main id="main" tabIndex={-1} className="flex-1 px-4.5 pt-4 pb-8 focus:outline-none">{children}</main>
    </div>
  );
}
