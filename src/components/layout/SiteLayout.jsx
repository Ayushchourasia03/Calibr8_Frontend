import { Link, Outlet, ScrollRestoration, useLocation } from 'react-router';
import { useMe } from '@/api/hooks';
import { Button } from '@/components/ui';
import { Logo } from './Logo';
import { ThemeToggle } from './ThemeToggle';

/** Marketing / public pages: no app chrome. */
export function SiteLayout({ footer = true }) {
  const { data: me } = useMe();
  const onAuth = useLocation().pathname.startsWith('/auth');
  return (
    <div className="min-h-screen">
      <a href="#main" className="fixed -top-16 left-4 z-100 rounded-pill bg-accent px-4 py-2.5 font-semibold text-on-accent no-underline focus:top-3">Skip to content</a>
      <header className="sticky top-3 z-30 mx-auto mt-3 flex h-[62px] w-[min(1180px,calc(100%-24px))] items-center gap-4 rounded-pill border border-line bg-topbar pr-2.5 pl-5 shadow-glow glass">
        <Logo />
        <div className="ml-auto flex items-center gap-2">
          <ThemeToggle />
          {me ? (
            <Button size="sm" to="/today">Open app</Button>
          ) : (
            !onAuth && <Button size="sm" to="/auth">Get started</Button>
          )}
        </div>
      </header>
      <main id="main" tabIndex={-1} className="focus:outline-none">
        <Outlet />
      </main>
      {footer && <SiteFooter />}
      <ScrollRestoration />
    </div>
  );
}

const FOOTER_COLUMNS = [
  ['Topics', [['/library/array', 'Arrays'], ['/library/string', 'Strings'], ['/library/linked-list', 'Linked list'], ['/library/stack-and-queue', 'Stack and queue'], ['/library/tree', 'Trees'], ['/library/graph', 'Graphs'], ['/library/dynamic-programming', 'Dynamic programming'], ['/library', 'All topics']]],
  ['CS fundamentals', [['/study/dbms', 'DBMS'], ['/study/os', 'Operating systems'], ['/study/cn', 'Computer networks'], ['/study/oops', 'OOPs'], ['/study/system-design', 'System design'], ['/study', 'All subjects']]],
  ['Practice', [['/today', "Today's question"], ['/problems', 'Problem set'], ['/rankings', 'Rankings'], ['/algorithms', 'Algorithms library'], ['/store', 'Theme store']]],
  ['Calibr8', [['/#how', 'How it works'], ['/#scoring', 'Scoring'], ['/#modes', 'Relaxed and strict'], ['/rankings', 'Rankings'], ['/store', 'Store'], ['/privacy', 'Privacy'], ['/terms', 'Terms'], ['/privacy#strict', 'Strict-mode data']]],
];

export function SiteFooter() {
  return (
    <footer className="relative mt-24 border-t border-line bg-topbar text-[13.5px] text-muted glass">
      <div className="mx-auto max-w-[1360px] px-[8vw] max-md:px-5">
        <div className="grid gap-12 py-16 lg:grid-cols-[1.2fr_2.8fr]">
          <div>
            <Logo />
            <p className="mt-4 max-w-[300px] leading-relaxed">Get better quietly. The right question, in the right amount, every day.</p>
            <Button size="sm" to="/problems" className="mt-5">Start free</Button>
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
          <p className="m-0 max-w-[560px]">Company tracks are labelled “style of” and are built from public patterns. Calibr8 is not affiliated with any company.</p>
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
