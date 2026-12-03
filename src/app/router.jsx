import { createBrowserRouter, createMemoryRouter, isRouteErrorResponse, useRouteError } from 'react-router';
import { AppShell } from '@/components/layout/AppShell';
import { SiteLayout } from '@/components/layout/SiteLayout';
import { Button } from '@/components/ui';
import { RedirectIfAuthed, RequireAuth, RequireOnboarded } from './guards';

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

function RouteError() {
  const err = useRouteError();
  const notFound = isRouteErrorResponse(err) && err.status === 404;
  return (
    <div className="grid min-h-[60vh] place-items-center p-6 text-center">
      <div>
        <h1 className="text-grad text-5xl font-light">{notFound ? '404' : 'Something went wrong'}</h1>
        <p className="mt-2 text-muted">{notFound ? 'This page wandered off. Your streak is safe.' : 'Please try again. If it keeps happening, report it from the problem page.'}</p>
        <div className="mt-5 flex justify-center gap-2"><Button href="/today">Go to Today</Button></div>
      </div>
    </div>
  );
}

export const routes = [
  {
    errorElement: <RouteError />,
    children: [
      // public, no app chrome
      {
        element: <SiteLayout />,
        children: [
          { path: '/', lazy: page(landing, 'LandingPage') },
          { path: '/privacy', lazy: page(legal, 'PrivacyPage') },
          { path: '/terms', lazy: page(legal, 'TermsPage') },
          { path: '/u/:handle', lazy: page(social, 'PublicProfilePage') },
        ],
      },
      {
        element: <SiteLayout footer={false} />,
        children: [
          { element: <RedirectIfAuthed />, children: [{ path: '/auth', lazy: page(auth, 'AuthPage') }] },
          { element: <RequireAuth />, children: [{ path: '/onboarding', lazy: page(auth, 'OnboardingPage') }] },
        ],
      },
      // signed in + onboarded
      {
        element: <RequireOnboarded />,
        children: [
          // focus layouts (no rail)
          { path: '/solve/:problemId/strict', lazy: page(strict, 'StrictSolvePage') },
          { path: '/tracks/:trackId/assessment', lazy: page(tracks, 'AssessmentPage') },
          { path: '/reveal', lazy: page(today, 'RevealPage') },
          {
            element: <AppShell />,
            children: [
              { path: '/today', lazy: page(today, 'TodayPage') },
              { path: '/revise', lazy: page(today, 'RevisePage') },
              { path: '/problems', lazy: page(problems, 'ProblemsPage') },
              { path: '/problems/:problemId', lazy: page(problems, 'ProblemPage') },
              { path: '/problems/:problemId/result', lazy: page(attempts, 'ResultPage') },
              { path: '/solve/:problemId', lazy: page(attempts, 'SolvePage') },
              { path: '/solve/:problemId/dry-run', lazy: page(attempts, 'DryRunPage') },
              { path: '/sql/:problemId', lazy: page(attempts, 'SqlPage') },
              { path: '/practice', lazy: page(learning, 'PracticePage') },
              { path: '/library', lazy: page(learning, 'LibraryPage') },
              { path: '/library/:topic', lazy: page(learning, 'TopicPage') },
              { path: '/algorithms', lazy: page(learning, 'AlgorithmsPage') },
              { path: '/algorithms/:slug', lazy: page(learning, 'AlgorithmPage') },
              { path: '/videos/:topic', lazy: page(learning, 'VideoPage') },
              { path: '/tracks', lazy: page(tracks, 'TracksPage') },
              { path: '/tracks/:trackId', lazy: page(tracks, 'TrackPage') },
              { path: '/rankings', lazy: page(social, 'RankingsPage') },
              { path: '/profile', lazy: page(social, 'ProfilePage') },
              { path: '/settings', lazy: page(social, 'SettingsPage') },
              { path: '/store', lazy: page(store, 'StorePage') },
              { path: '/store/checkout', lazy: page(store, 'CheckoutPage') },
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
