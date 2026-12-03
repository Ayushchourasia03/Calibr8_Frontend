import { Link, Outlet, ScrollRestoration } from 'react-router';
import { useMe } from '@/api/hooks';
import { Button } from '@/components/ui';
import { Logo } from './Logo';
import { ThemeToggle } from './ThemeToggle';

/** Marketing / public pages: no app chrome. */
export function SiteLayout({ footer = true }) {
  const { data: me } = useMe();
  return (
    <div className="min-h-screen">
      <a href="#main" className="fixed -top-16 left-4 z-100 rounded-pill bg-accent px-4 py-2.5 font-semibold text-on-accent no-underline focus:top-3">Skip to content</a>
      <header className="sticky top-3 z-30 mx-auto mt-3 flex h-[62px] w-[min(1180px,calc(100%-24px))] items-center gap-4 rounded-pill border border-line bg-topbar pr-2.5 pl-5 shadow-glow glass">
        <Logo />
        <nav aria-label="Primary" className="ml-auto flex gap-1 max-md:hidden">
          {[['/#how', 'How it works'], ['/#scoring', 'Scoring'], ['/#modes', 'Modes'], ['/tracks', 'Tracks'], ['/rankings', 'Rankings']].map(([to, l]) => (
            <Link key={to} to={to} className="rounded-pill px-3.5 py-2 text-sm font-medium text-fg no-underline hover:bg-fill">{l}</Link>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-2 md:ml-0">
          <ThemeToggle />
          {me ? (
            <Button size="sm" to="/today">Open app</Button>
          ) : (
            <>
              <Button size="sm" variant="ghost" to="/auth?mode=login">Log in</Button>
              <Button size="sm" to="/auth">Get started</Button>
            </>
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
  ['Topics', [['/library/arrays', 'Arrays'], ['/library/strings', 'Strings'], ['/library/hashing', 'Hashing'], ['/library/sliding-window', 'Sliding window'], ['/library/dynamic-programming', 'Dynamic programming'], ['/library/trees', 'Trees'], ['/library/graphs', 'Graphs'], ['/library/sql', 'SQL'], ['/library', 'All topics']]],
  ['Company tracks', [['/tracks/service', 'Service-company style'], ['/tracks/mid-tier', 'Mid-tier product style'], ['/tracks/big-tech', 'Big-tech style'], ['/tracks/top-tier', 'Top-tier style'], ['/tracks/service/assessment', 'Practice assessment'], ['/tracks', 'All tracks']]],
  ['Practice', [['/today', "Today's question"], ['/problems', 'Problem set'], ['/sql/second-highest-salary', 'SQL practice'], ['/practice', 'Topic practice'], ['/algorithms', 'Algorithms library'], ['/videos/sliding-window', 'Concept videos'], ['/revise', 'Revision queue']]],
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
            <Button size="sm" to="/auth" className="mt-5">Start free</Button>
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
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line py-6 text-xs text-subtle">
          <p className="m-0">© 2026 Calibr8. Money never buys rank.</p>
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
