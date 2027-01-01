import { Navigate, Outlet, useLocation, useNavigate, useSearchParams } from 'react-router';
import { useMe } from '@/api/hooks';
import { safeNext, signInPath } from '@/lib/auth';
import { LogoMark } from '@/components/layout/Logo';
import { Button } from '@/components/ui';
import { SignInGateModal } from '@/components/modals/SignInGateModal';
import { hasSession } from '@/lib/session';

export function Splash() {
  return (
    <div className="grid min-h-screen place-items-center" role="status" aria-label="Loading">
      <span className="flex flex-col items-center gap-3">
        <LogoMark size={56} className="logo-loading drop-shadow-[0_10px_30px_color-mix(in_srgb,var(--accent)_30%,transparent)]" />
        <span className="text-[13px] text-muted">Calibrating…</span>
      </span>
    </div>
  );
}

/** The server could not tell us who you are. That is not the same as being signed out. */
function CannotReach({ onRetry }) {
  return (
    <div className="grid min-h-screen place-items-center p-6 text-center" role="alert">
      <div className="max-w-[440px]">
        <LogoMark size={56} className="mx-auto mb-4" />
        <h1 className="m-0 text-2xl">We can’t reach Calibr8 right now</h1>
        <p className="mt-2 text-muted">You are still signed in. Check your connection and try again in a moment.</p>
        <div className="mt-5 flex justify-center gap-2"><Button onClick={onRetry}>Try again</Button><Button variant="ghost" to="/problems">Browse problems</Button></div>
      </div>
    </div>
  );
}

/**
 * Wraps only the pages that need an account (solving, today, profile, checkout…).
 * Browsing pages (problems, library, tracks, rankings, store) sit outside it.
 * Logged out → /auth?next=<here>. Logged in but not onboarded → /onboarding.
 */
export function RequireOnboarded() {
  const { data: me, isPending, refetch } = useMe();
  const loc = useLocation();
  if (isPending) return <Splash />;
  if (me === undefined) return <CannotReach onRetry={refetch} />;
  if (!me) return <Navigate to={signInPath(loc)} replace />;
  if (!me.onboarded) return <Navigate to="/onboarding" replace />;
  return <Outlet />;
}

export function RequireAuth() {
  const { data: me, isPending, refetch } = useMe();
  const loc = useLocation();
  if (isPending) return <Splash />;
  if (me === undefined) return <CannotReach onRetry={refetch} />;
  if (!me) return <Navigate to={signInPath(loc)} replace />;
  return <Outlet />;
}

/** Auth pages bounce signed-in users onward, back to where they were headed. */
export function RedirectIfAuthed() {
  const { data: me, isPending } = useMe();
  const [params] = useSearchParams();
  if (isPending) return <Splash />;
  if (me) return <Navigate to={me.onboarded ? safeNext(params.get('next')) : '/onboarding'} replace />;
  return <Outlet />;
}

/** The marketing page is for guests. Signed-in users land on Today instead. */
export function RedirectHomeIfAuthed() {
  const { data: me, isPending } = useMe();
  if (isPending) return <Splash />;
  // keep the splash up while the next page's code loads, or the footer jumps to the top
  if (me) return <><Splash /><Navigate to={me.onboarded ? '/today' : '/onboarding'} replace /></>;
  return <Outlet />;
}

/**
 * Members-only pages (problems, learn, prepare, rankings, store…). Guests see none of the page,
 * only a log-in prompt. While /me loads, a stored session counts as signed in so nobody flashes a gate.
 */
export function RequireAccount() {
  const { data: me } = useMe();
  const navigate = useNavigate();
  const guest = me === null || (me === undefined && !hasSession());
  if (guest) return <div className="min-h-[60vh]"><SignInGateModal onClose={() => navigate('/', { replace: true })} /></div>;
  return <Outlet />;
}
