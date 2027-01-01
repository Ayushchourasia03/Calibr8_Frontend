import { useEffect, useLayoutEffect, useRef } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router';
import { useQueryClient } from '@tanstack/react-query';
import { qk, useActiveTheme, useCompleteGithubLink, useMe, useOAuthComplete } from '@/api/hooks';
import { useToast } from '@/components/ui';
import { safeNext } from '@/lib/auth';
import { OAUTH_ERRORS, startGithubProfileLink, takeOAuthState } from '@/lib/oauth';
import { ThemeProvider, useTheme } from '@/theme/ThemeProvider';
import { AnanyaWidget } from '@/components/ai/AnanyaWidget';
import { SITE_TITLE } from '@/hooks';

/** A theme equipped on one device shows on every device: the account's choice wins over this browser's. */
function SkinSync() {
  const { data: me } = useMe();
  const { data } = useActiveTheme(me?.id);
  const { setSkin } = useTheme();
  const active = data?.activeTheme;
  useEffect(() => {
    if (active) setSkin(active);
  }, [active, setSkin]);
  return null;
}

/** Tab titles for pages with a fixed name and no PageHeader. Everything else sets its own. */
const TITLES = { '/problems': 'Problems', '/library': 'Library', '/tracks': 'Companies', '/rankings': 'Rankings', '/auth': 'Sign up or log in', '/onboarding': 'Choose your topics', '/profile': 'Your profile' };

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

  useLayoutEffect(() => {
    document.title = TITLES[loc.pathname] ? `${TITLES[loc.pathname]} · Calibr8` : SITE_TITLE;
  }, [loc.pathname]);

  useEffect(() => {
    const onSession = (e) => { if (!e.detail?.signedIn) qc.resetQueries(); };
    const onStorage = (e) => { if (e.key === 'calibr8.token' || (e.key === 'calibr8.session' && !e.oldValue !== !e.newValue)) qc.resetQueries(); };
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
    const githubOutcome = p.get('github');
    const githubError = p.get('github_error');
    if (!authCode && !authError && !linkCode && !linkError && !githubOutcome && !githubError) return;
    if (handled.current === loc.search) return; // StrictMode runs effects twice
    handled.current = loc.search;
    const clean = () => {
      ['auth_code', 'auth_error', 'link_code', 'link_error', 'provider', 'github', 'github_error'].forEach((k) => p.delete(k));
      const qs = p.toString();
      return `${loc.pathname}${qs ? `?${qs}` : ''}${loc.hash}`;
    };

    if (authError || linkError) {
      toast(OAUTH_ERRORS[authError || linkError] ?? 'Sign-in did not finish. Please try again.', { tone: 'danger' });
      navigate(linkError ? '/settings#account' : clean(), { replace: true });
      return;
    }
    if (githubError) {
      const messages = {
        ACCESS_DENIED: 'GitHub authorization was cancelled.',
        GITHUB_ALREADY_LINKED: 'That GitHub account is linked to another Calibr8 account.',
        USER_HAS_OTHER_GITHUB: 'Unlink your current GitHub account before connecting another.',
        INVALID_STATE: 'That GitHub authorization expired. Please try again.',
        SESSION_REQUIRED: 'Your session expired. Sign in again before linking GitHub.',
      };
      toast(messages[githubError] ?? 'GitHub could not be connected. Please try again.', { tone: 'danger' });
      navigate('/settings#connections', { replace: true });
      return;
    }
    if (githubOutcome === 'linked') {
      toast('GitHub connected; profile import is starting');
      void qc.invalidateQueries({ queryKey: qk.githubProfile });
      void qc.invalidateQueries({ queryKey: qk.me });
      void qc.invalidateQueries({ queryKey: qk.profile('me') });
      navigate(p.has('next') ? safeNext(p.get('next')) : clean(), { replace: true });
      return;
    }
    if (linkCode) {
      link.mutate(linkCode, {
        onSuccess: () => toast('GitHub linked to your account'),
        onError: (e) => toast(e.message, { tone: 'danger' }),
        onSettled: () => navigate(p.has('next') ? safeNext(p.get('next')) : '/settings#account', { replace: true }),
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
          if (saved.provider === 'github') {
            // The legacy sign-in flow intentionally discards provider tokens.
            // Ask GitHub for the profile-import grant after the Calibr8 session
            // is established; if that optional step fails, keep the user signed in.
            startGithubProfileLink(res.onboarded ? safeNext(saved.next) : '/onboarding').catch(() => {
              toast('Signed in. Connect GitHub from Settings to import your developer profile.', { tone: 'info' });
              navigate(res.onboarded ? safeNext(saved.next) : '/onboarding', { replace: true });
            });
            return;
          }
          navigate(res.onboarded ? safeNext(saved.next) : '/onboarding', { replace: true });
        },
        onError: (e) => {
          toast(OAUTH_ERRORS[e.code] ?? e.message, { tone: 'danger' });
          navigate('/auth', { replace: true });
        },
      },
    );
  }, [loc.search]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <ThemeProvider>
      <SkinSync />
      <Outlet />
      <AnanyaWidget />
    </ThemeProvider>
  );
}
