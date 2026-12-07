import { Navigate, Outlet, useLocation, useSearchParams } from 'react-router';
import { useMe } from '@/api/hooks';
import { safeNext, signInPath } from '@/lib/auth';
import { LogoMark } from '@/components/layout/Logo';

function Splash() {
  return (
    <div className="grid min-h-screen place-items-center" role="status" aria-label="Loading">
      <span className="flex flex-col items-center gap-3">
        <LogoMark size={56} className="logo-loading drop-shadow-[0_10px_30px_rgba(47,139,255,.45)]" />
        <span className="text-[13px] text-muted">Calibrating…</span>
      </span>
    </div>
  );
}

/**
 * Wraps only the pages that need an account (solving, today, profile, checkout…).
 * Browsing pages (problems, library, tracks, rankings, store) sit outside it.
 * Logged out → /auth?next=<here>. Logged in but not onboarded → /onboarding.
 */
export function RequireOnboarded() {
  const { data: me, isPending } = useMe();
  const loc = useLocation();
  if (isPending) return <Splash />;
  if (!me) return <Navigate to={signInPath(loc)} replace />;
  if (!me.onboarded) return <Navigate to="/onboarding" replace />;
  return <Outlet />;
}

export function RequireAuth() {
  const { data: me, isPending } = useMe();
  const loc = useLocation();
  if (isPending) return <Splash />;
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
  if (me) return <Navigate to={me.onboarded ? '/today' : '/onboarding'} replace />;
  return <Outlet />;
}
