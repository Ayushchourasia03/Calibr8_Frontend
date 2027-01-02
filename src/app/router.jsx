import { createBrowserRouter, createMemoryRouter, isRouteErrorResponse, useRouteError } from 'react-router';
import { AppShell } from '@/components/layout/AppShell';
import { SiteLayout } from '@/components/layout/SiteLayout';
import { Button } from '@/components/ui';
import { RedirectHomeIfAuthed, RedirectIfAuthed, RequireAccount, RequireAuth, RequireOnboarded, Splash } from './guards';
import { RootLayout } from './OAuthReturn';
import { LogoMark } from '@/components/layout/Logo';

/** Each page is its own chunk; Monaco only loads with the solve pages. */
const page = (load, name) => async () => ({ Component: (await load())[name] });
const landing = () => import('@/features/landing');
const auth = () => import('@/features/auth');
const today = () => import('@/features/today');
const problems = () => import('@/features/problems');
const attempts = () => import('@/features/attempts');
const strict = () => import('@/features/strict-mode');
const learning = () => import('@/features/learning');
const tracks = () => import('@/features/tracks');
const social = () => import('@/features/social');
const store = () => import('@/features/store');
const legal = () => import('@/features/legal');
const study = () => import('@/features/study');
const prep = () => import('@/features/prep');

function RouteError() {
  const err = useRouteError();
  const notFound = isRouteErrorResponse(err) && err.status === 404;
  const detail = import.meta.env.DEV
    ? (err instanceof Error ? err.message : err?.data?.message || err?.statusText)
    : null;
  return (
    <div className="grid min-h-[60vh] place-items-center p-6 text-center">
      <div>
        <LogoMark size={64} animate className="mx-auto mb-4" />
        <h1 className="text-grad text-5xl font-light">{notFound ? '404' : 'Something went wrong'}</h1>
        <p className="mt-2 text-muted">{notFound ? 'This page wandered off. Your streak is safe.' : 'Please try again. If it keeps happening, reload the page.'}</p>
        {detail && <pre className="mx-auto mt-3 max-w-2xl overflow-auto rounded-md border border-line bg-card-2 p-3 text-left text-xs text-muted">{detail}</pre>}
        <div className="mt-5 flex justify-center gap-2"><Button href="/">Go home</Button><Button variant="ghost" href="/problems">Browse problems</Button></div>
      </div>
    </div>
  );
}

export const routes = [
  {
    element: <RootLayout />,
    errorElement: <RouteError />,
    HydrateFallback: Splash, // shown while the first page's code loads
    children: [
      // public, no app chrome
      {
        element: <SiteLayout />,
        children: [
          { element: <RedirectHomeIfAuthed />, children: [{ path: '/', lazy: page(landing, 'LandingPage') }] },
          { path: '/privacy', lazy: page(legal, 'PrivacyPage') },
          { path: '/terms', lazy: page(legal, 'TermsPage') },
          { path: '/u/:handle', lazy: page(social, 'PublicProfilePage') },
        ],
      },
      {
        element: <SiteLayout footer={false} />,
        children: [
          { element: <RedirectIfAuthed />, children: [{ path: '/auth', lazy: page(auth, 'AuthPage') }] },
          { path: '/reset-password', lazy: page(auth, 'ResetPasswordPage') },
        ],
      },
      // focus layouts (no rail): always need an account
      { element: <RequireAuth />, children: [{ path: '/onboarding', lazy: page(auth, 'OnboardingPage') }] },
      {
        element: <RequireOnboarded />,
        children: [
          { path: '/solve/:problemId/strict', lazy: page(strict, 'StrictSolvePage') },
          { path: '/tracks/:trackId/assessment', lazy: page(tracks, 'AssessmentPage') },
          { path: '/reveal', lazy: page(today, 'RevealPage') },
        ],
      },
      {
        element: <AppShell />,
        children: [
          // the company bubbles are visible to everyone; opening a company asks guests to log in (TracksPage)
          { path: '/tracks', lazy: page(tracks, 'TracksPage') },
          // every other page needs an account: guests get a log-in prompt instead of the page
          {
            element: <RequireAccount />,
            children: [
          { path: '/problems', lazy: page(problems, 'ProblemsPage') },
          // opening a problem goes straight into the workspace: statement left, editor right
          { path: '/problems/:problemId', lazy: page(attempts, 'SolvePage') },
          { path: '/library', lazy: page(learning, 'LibraryPage') },
          { path: '/library/:topic', lazy: page(learning, 'TopicPage') },
          { path: '/algorithms', lazy: page(learning, 'AlgorithmsPage') },
          { path: '/algorithms/:slug', lazy: page(learning, 'AlgorithmPage') },
          { path: '/videos/:topic', lazy: page(learning, 'VideoPage') },
          { path: '/prep', lazy: page(prep, 'PrepHubPage') },
          { path: '/prep/planner', lazy: page(prep, 'PlannerPage') },
          { path: '/prep/topics', lazy: page(prep, 'PrepTopicsPage') },
          { path: '/prep/:slug', lazy: page(prep, 'PrepPlanPage') },
          { path: '/practice', lazy: page(learning, 'PracticePage') },
          { path: '/sql/:problemId', lazy: page(attempts, 'SqlPage') },
          { path: '/study', lazy: page(study, 'StudyHomePage') },
          { path: '/study/system-design', lazy: page(learning, 'DesignStartPage') },
          { path: '/study/system-design/:lesson', lazy: page(learning, 'DesignLessonPage') },
          { path: '/study/:subject', lazy: page(study, 'StudySubjectPage') },
          { path: '/study/:subject/:topic', lazy: page(study, 'StudyTopicPage') },
          { path: '/rankings', lazy: page(social, 'RankingsPage') },
          { path: '/store', lazy: page(store, 'StorePage') },
          // the editor opens for guests; Run, Submit and hints ask them to sign in
          { path: '/solve/:problemId', lazy: page(attempts, 'SolvePage') },

          // signed in + onboarded: solving, personal progress, account, payments
          {
            element: <RequireOnboarded />,
            children: [
              { path: '/today', lazy: page(today, 'TodayPage') },
              { path: '/revise', lazy: page(today, 'RevisePage') },
              { path: '/solve/:problemId/dry-run', lazy: page(attempts, 'DryRunPage') },
              { path: '/tracks/:trackId', lazy: page(tracks, 'TrackPage') },
              { path: '/problems/:problemId/result', lazy: page(attempts, 'ResultPage') },
              { path: '/profile', lazy: page(social, 'ProfilePage') },
              { path: '/settings', lazy: page(social, 'SettingsPage') },
              { path: '/store/checkout', lazy: page(store, 'CheckoutPage') },
            ],
          },
            ],
          },
        ],
      },
      { path: '*', element: <SiteLayout footer={false} />, children: [{ path: '*', lazy: page(legal, 'NotFoundPage') }] },
    ],
  },
];

/** VITE_ROUTER=memory is only for embedded previews (no address bar). */
export const router =
  import.meta.env?.VITE_ROUTER === 'memory' ? createMemoryRouter(routes, { initialEntries: [globalThis.location?.hash.startsWith('#/') ? globalThis.location.hash.slice(1) : '/'] }) : createBrowserRouter(routes);
