import { useEffect, useRef } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router';
import { useQueryClient } from '@tanstack/react-query';
import { useCompleteGithubLink, useOAuthComplete } from '@/api/hooks';
import { useToast } from '@/components/ui';
import { safeNext } from '@/lib/auth';
import { OAUTH_ERRORS, takeOAuthState } from '@/lib/oauth';

/**
 * Root of every route.
 * - Finishes Google / GitHub sign-in and GitHub linking when the backend redirects back with
 *   ?auth_code / ?auth_error / ?link_code / ?link_error (on any page, usually "/").
 * - When the session ends (sign out in another tab, expired token), drops cached personal data.
 */
export function RootLayout() {
  const loc = useLocation();
  const navigate = useNavigate();
  const toast = useToast();
  const qc = useQueryClient();
  const complete = useOAuthComplete();
  const link = useCompleteGithubLink();
  const handled = useRef('');

  useEffect(() => {
    const onSession = (e) => { if (!e.detail?.signedIn) qc.resetQueries(); };
    const onStorage = (e) => { if (e.key === 'calibr8.token') qc.resetQueries(); };
    window.addEventListener('calibr8:session', onSession);
    window.addEventListener('storage', onStorage);
    return () => { window.removeEventListener('calibr8:session', onSession); window.removeEventListener('storage', onStorage); };
  }, [qc]);

  useEffect(() => {
    const p = new URLSearchParams(loc.search);
    const authCode = p.get('auth_code');
    const authError = p.get('auth_error');
    const linkCode = p.get('link_code');
    const linkError = p.get('link_error');
    if (!authCode && !authError && !linkCode && !linkError) return;
    if (handled.current === loc.search) return; // StrictMode runs effects twice
    handled.current = loc.search;
    const clean = () => {
      ['auth_code', 'auth_error', 'link_code', 'link_error', 'provider'].forEach((k) => p.delete(k));
      const qs = p.toString();
      return `${loc.pathname}${qs ? `?${qs}` : ''}${loc.hash}`;
    };

    if (authError || linkError) {
      toast(OAUTH_ERRORS[authError || linkError] ?? 'Sign-in did not finish. Please try again.', { tone: 'danger' });
      navigate(linkError ? '/settings#account' : clean(), { replace: true });
      return;
    }
    if (linkCode) {
      link.mutate(linkCode, {
        onSuccess: () => toast('GitHub linked to your account'),
        onError: (e) => toast(e.message, { tone: 'danger' }),
        onSettled: () => navigate('/settings#account', { replace: true }),
      });
      return;
    }
    const saved = takeOAuthState();
    if (!saved?.verifier) {
      toast('Please start sign-in again from this tab.', { tone: 'danger' });
      navigate('/auth', { replace: true });
      return;
    }
    complete.mutate(
      { code: authCode, verifier: saved.verifier },
      {
        onSuccess: (res) => {
          toast(res.isNewUser ? 'Welcome to Calibr8!' : 'Signed in');
          navigate(res.onboarded ? safeNext(saved.next) : '/onboarding', { replace: true });
        },
        onError: (e) => {
          toast(OAUTH_ERRORS[e.code] ?? e.message, { tone: 'danger' });
          navigate('/auth', { replace: true });
        },
      },
    );
  }, [loc.search]); // eslint-disable-line react-hooks/exhaustive-deps

  return <Outlet />;
}
