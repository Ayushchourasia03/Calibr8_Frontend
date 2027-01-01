import { useEffect, useRef, useState } from 'react';
import { Link, Outlet, ScrollRestoration, useLocation } from 'react-router';
import { Button } from '@/components/ui';
import { cn } from '@/lib/utils';
import { TopBar, useIsGuest } from './AppShell';
import { Logo } from './Logo';
import { ThemeToggle } from './ThemeToggle';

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
 * Visitor header: one floating bar that stays with you, the logo in the middle.
 * A soft marker slides between links (hovered first, then the section you are in), and the
 * line along the bottom edge fills with how far down the page you are.
 */
/** Landing sections reachable from the bar. */
const SECTIONS = [['how-it-works', 'How it works'], ['scoring', 'Scoring'], ['modes', 'Relaxed & strict'], ['inside', 'Every round']];
const MARKED = ['how-it-works', 'scoring', 'modes', 'inside', 'concepts', 'ranks'];

function SiteHeader() {
  const { pathname } = useLocation();
  const [current, setCurrent] = useState(null);
  const [hover, setHover] = useState(null);
  const [mark, setMark] = useState(null);
  const line = useRef(null);
  const links = useRef({});
  useEffect(() => {
    let raf = 0;
    const read = () => {
      raf = 0;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      if (line.current) line.current.style.transform = `scaleX(${max > 0 ? window.scrollY / max : 0})`;
      // the section whose top has passed a third of the way down the screen
      let at = null;
      for (const id of MARKED) {
        const el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top < window.innerHeight / 3) at = id;
      }
      setCurrent(at);
    };
    const on = () => { if (!raf) raf = requestAnimationFrame(read); };
    read();
    window.addEventListener('scroll', on, { passive: true });
    window.addEventListener('resize', on);
    return () => { cancelAnimationFrame(raf); window.removeEventListener('scroll', on); window.removeEventListener('resize', on); };
  }, [pathname]);
  const target = hover ?? current;
  useEffect(() => {
    const el = links.current[target];
    setMark(el ? { x: el.offsetLeft, w: el.offsetWidth } : null);
  }, [target]);
  const onAuth = pathname.startsWith('/auth') || pathname.startsWith('/onboarding');
  return (
    <header className="sticky top-3 z-50 mx-auto w-[min(1080px,calc(100%-24px))]">
      <div className="relative grid h-14 grid-cols-[1fr_auto_1fr] items-center gap-3 overflow-hidden rounded-pill border border-line-strong bg-sheet px-2 shadow-pop">
        <div className="flex items-center gap-1">
          <nav aria-label="On this page" onMouseLeave={() => setHover(null)} className="relative flex items-center max-lg:hidden">
            <span aria-hidden="true" className={cn('absolute inset-y-0 left-0 rounded-pill bg-fill-2 transition-[transform,width,opacity] duration-300 ease-out', mark ? 'opacity-100' : 'opacity-0')} style={mark ? { width: mark.w, transform: `translateX(${mark.x}px)` } : undefined} />
            {SECTIONS.map(([id, label]) => (
              <Link key={id} ref={(el) => { links.current[id] = el; }} to={`/#${id}`} onMouseEnter={() => setHover(id)} aria-current={current === id ? 'location' : undefined} className={cn('relative rounded-pill px-3.5 py-2 text-[13.5px] font-medium whitespace-nowrap no-underline transition-colors', target === id ? 'text-fg' : 'text-muted')}>{label}</Link>
            ))}
          </nav>
          <span className="lg:hidden"><ThemeToggle /></span>
          {!onAuth && <Link to="/auth?mode=login" className="rounded-pill px-2.5 py-2.5 text-[13.5px] font-medium whitespace-nowrap no-underline lg:hidden">Log in</Link>}
        </div>
        <Logo />
        <div className="flex items-center justify-end gap-1">
          <Link to="/tracks" className="rounded-pill px-3.5 py-2 text-[13.5px] font-medium text-muted no-underline transition-colors hover:text-fg max-lg:hidden">Companies</Link>
          <span className="max-lg:hidden"><ThemeToggle /></span>
          {!onAuth && <Link to="/auth?mode=login" className="rounded-pill px-3.5 py-2 text-[13.5px] font-medium whitespace-nowrap no-underline transition-colors hover:bg-fill-2 max-lg:hidden">Log in</Link>}
          {!onAuth && <Button size="sm" to="/auth?mode=signup">Start free</Button>}
        </div>
        <span ref={line} aria-hidden="true" className="absolute inset-x-0 bottom-0 h-0.5 origin-left scale-x-0 bg-fg" />
      </div>
    </header>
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
      <div className="mx-auto max-w-[1280px] px-6 max-md:px-5">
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

/** Focus layout: strict solve, assessments, rank reveal. No rail, minimal bar. `fill`: on computers the page is exactly one screen tall. */
export function FocusLayout({ bar, children, fill }) {
  return (
    <div className={cn('flex min-h-screen flex-col', fill && 'lg:h-screen')}>
      <header className={cn('sticky top-0 z-10 flex flex-wrap items-center gap-3 border-b border-line bg-topbar px-4.5 py-2.5 glass', fill && 'lg:flex-nowrap lg:px-3 lg:py-1.5')}>{bar}</header>
      <main id="main" tabIndex={-1} className={cn('flex-1 px-4.5 pt-4 pb-8 focus:outline-none', fill && 'flex flex-col max-md:px-2.5 lg:min-h-0 lg:p-2')}>{children}</main>
    </div>
  );
}
