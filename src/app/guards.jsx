import { Navigate, Outlet, useLocation } from 'react-router';
import { useMe } from '@/api/hooks';

function Splash() {
  return (
    <div className="grid min-h-screen place-items-center" role="status" aria-label="Loading">
      <span className="size-10 animate-spin rounded-full border-4 border-fill-2 border-t-accent" />
    </div>
  );
}

/** Logged out → /auth. Logged in but not onboarded → /onboarding. (Roadmap P1) */
export function RequireOnboarded() {
  const { data: me, isPending } = useMe();
  const loc = useLocation();
  if (isPending) return <Splash />;
  if (!me) return <Navigate to={`/auth?next=${encodeURIComponent(loc.pathname)}`} replace />;
  if (!me.onboarded) return <Navigate to="/onboarding" replace />;
  return <Outlet />;
}

export function RequireAuth() {
  const { data: me, isPending } = useMe();
  if (isPending) return <Splash />;
  if (!me) return <Navigate to="/auth" replace />;
  return <Outlet />;
}

/** Auth pages bounce signed-in users onward. */
export function RedirectIfAuthed() {
  const { data: me, isPending } = useMe();
  if (isPending) return <Splash />;
  if (me) return <Navigate to={me.onboarded ? '/today' : '/onboarding'} replace />;
  return <Outlet />;
}
