import { Link, Outlet, ScrollRestoration } from 'react-router';
import { Button } from '@/components/ui';
import { TopBar } from './AppShell';
import { Logo } from './Logo';

/** Public pages (landing, legal, auth): the same top bar as the app, no side rail. */
export function SiteLayout({ footer = true }) {
  return (
    <div className="min-h-screen">
      <a href="#main" className="fixed -top-16 left-4 z-100 rounded-pill bg-accent px-4 py-2.5 font-semibold text-on-accent no-underline focus:top-3">Skip to content</a>
      <TopBar />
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
            <Button size="sm" to="/auth" className="mt-5">Get started</Button>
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
