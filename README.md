# calibr8-web

The Calibr8 web front end is built with React (JSX), Vite, Tailwind CSS and TanStack Query, following the Development Roadmap's "decisions already made". It covers every screen in the Frontend PRD, the Product Specification and the Engineering Design. It talks to the Calibr8 backend, or to an in-browser mock API when you ask for it.

## Run it

```bash
cp .env.example .env      # real backend by default; VITE_USE_MOCKS=true runs without one
npm install
npm run dev               # http://localhost:5173
npm test                  # unit tests (Vitest + Testing Library)
npm run lint
npm run build && npm run preview
```

You need Node 20.19 or newer.

The mock API (`VITE_USE_MOCKS=true`) starts **signed in and onboarded**, so every screen is reachable straight away. To try the sign-up flow, log out from the account menu. Any email and password work.

## Stack

| Concern | Choice | Notes |
|---|---|---|
| UI | React 19, JSX | No TypeScript (Roadmap decision) |
| Build | Vite 7 | `@` alias points to `src/` |
| Styling | Tailwind CSS v4 + design tokens | Tokens are CSS variables in `src/styles/index.css`, exposed to Tailwind through `@theme inline` |
| Routing | React Router v7 (data router) | Lazy route chunks, guards in `src/app/guards.jsx` |
| Server state | TanStack Query v5 | Every call is in `src/api/endpoints.js`; hooks and query keys are in `src/api/hooks.js` |
| Forms | React Hook Form + Zod | Auth, onboarding, report, settings, college verification, checkout |
| Editor | Monaco (`@monaco-editor/react`) | Served from our own build, loaded on solve pages only and prepared when the pointer reaches a problem link. `features/attempts/monacoFeatures.js` lists the editor features we ship. Strict mode turns off autocomplete, snippets and the context menu |
| Fonts | `@fontsource` packages | Served from our own build. `styles/fonts.css` has the default pair; `theme/fonts/<skin>.css` loads only with that theme |
| Icons | lucide-react | |
| Tests | Vitest, Testing Library | `tests/unit` |

## Folder map

```
src/
  app/            App, providers, router (all routes), route guards
  api/            client (fetch, error shape, idempotency keys, mock switch), endpoints, adapters, query hooks,
                  schemas (the shapes both the real and mock API must return)
  content/topics/ the lessons of the coding roadmap: one Markdown file per topic (format: lib/lesson.js), videos.js for their videos
  content/system-design/ the system design course: one Markdown file per lesson, course.js for their order, parts, videos and the old addresses. Drawings: lib/diagram.js, traffic calculator: lib/estimate.js, reading scale: lib/progress.js
  preview/        content for features the backend does not have yet; pages label it as a preview
  mocks/          sample data + mock handlers, left out of builds unless VITE_USE_MOCKS=true
  config/         every tunable product rule: tiers, scoring, strict-mode limits, video speeds, languages…
  lib/            pure logic: scoring, rating, video segments, utils (cn, fmt, storage)
  hooks/          useMediaQuery, usePageVisibility, useFullscreen, useHotkey, useInterval, useCountdown
  theme/          ThemeProvider (light by default, saved choice, store skins, live skin preview), fonts/
  styles/         index.css (Tailwind, tokens, themes, skins, keyframes, reduced motion)
  components/
    ui/           Button, Card, Tag, Status, TierBadge, Form controls, Tabs, Modal, Progress, Toast, CodeView…
    layout/       AppShell (top bar, left rail, glowing panel), SiteLayout, FocusLayout, ThemeToggle, WeekStrip
    modals/       StatDetailsModal (score/tier/coins/streak), LevelPickerModal + StartFromScratchCard
  features/       one folder per domain; each exposes an index.js
    landing/  auth/  today/  problems/  attempts/  strict-mode/  learning/  tracks/  social/  store/  legal/
build/            csp.js, the Content Security Policy added to production builds
tests/unit/       scoring, rating, strict guard, video segments, telemetry, UI
docs/             decisions/ and api-contract.md
```

**Module rule (ESLint `no-restricted-imports`):** code outside a feature imports only from that feature's `index.js` (`@/features/attempts`), never from its internal files.

## Screens and routes

| Route | Screen |
|---|---|
| `/` | Landing |
| `/auth` (`?mode=login`) | Sign up / log in with email and password, Google or GitHub |
| `/onboarding` | Topics, difficulty bar, per-topic levels, "Start from scratch" |
| `/today` | Daily question, concept chain, stretch chain, streak week, tier, revise, weak spots, levels |
| `/reveal` | Rank reveal after calibration |
| `/revise` | Revision queue (3/7/21 days), mistake journal, notes, weakness dashboard |
| `/problems` | Catalog: topics, search, sort, filters, 30 per page, today's problem and the companies beside it (state is kept in the URL). `?company=google` lists the questions reported for one company, most asked first |
| `/problems/:id` | Statement, mode chooser (locks on open), scoring, attempts, report dialog |
| `/solve/:id` | Relaxed solve: hints with cost confirmation, notes autosave, Monaco, run / submit, shortcuts |
| `/solve/:id/strict` | Strict solve (focus layout) with the real guard, see below |
| `/solve/:id/dry-run` | "Visualize code": input picker, then a trace viewer (play, step, slider, ← → keys) |
| `/problems/:id/result` | Verdict, tier ladder, score formula, reflection, complexity quiz, explanation |
| `/sql/:id` | SQL problem with schema and result set |
| `/practice` | MCQ, predict the output, spot the bug, fill in the blank, aptitude |
| `/library` | Areas, topics with health, sample sets, Explorer badge, 30-day challenge, concept chain |
| `/library/:topic` | Learn: videos, the lesson, a quick check. `?view=practice`: every problem of the topic |
| `/study/system-design/:lesson` | The system design course: 35 lessons in six parts, with drawings to step through, real stories, questions and a check at the end. `/study/system-design` opens the last one read |
| `/algorithms`, `/algorithms/:slug` | Index with search and filter; detail with walk-through, thought process, trade-offs |
| `/videos/:topic` | 1× / 1.25× / 1.5× only, no seeking ahead, pauses on tab hide, 90% coverage, comprehension check |
| `/tracks`, `/tracks/:id`, `/tracks/:id/assessment` | Readiness ladder, details dialog, simulated assessment with timer |
| `/rankings` | 7 scopes, 3 periods, strict-only filter, podium, your neighbourhood |
| `/profile`, `/u/:handle` | Rating chart, heatmap, badges, LinkedIn card, Instagram clip |
| `/store`, `/store/checkout` | Themes with live preview, editor looks, avatars, dry runs, coin packs, ledger; UPI and card checkout |
| `/settings` | Account, privacy, college verification, accommodation, consent, theme, notifications, data |
| `/privacy`, `/terms`, `*` | Legal pages and 404 |

The four stat chips in the top bar open the Score, Tier, Coins and Streak dialogs from every page.

## Strict mode

The strict-mode logic is split into three files:

- **`features/strict-mode/guard.js`** is a pure state machine (`OPENED → ACTIVE → AWAY → WARNED → LOCKED`) that mirrors Engineering Design 6.4. It covers:
  - the 15-second rule
  - the second long absence locking the question
  - paste only from the internal clipboard
  - large-insertion detection
  - the paid unlock

  It is fully unit-tested.
- **`useStrictGuard.js`** attaches the browser APIs:
  - fullscreen, visibility, blur/focus
  - paste/drop/copy capture
  - the context menu block
  - Monaco change events
  - a 5-second heartbeat with a telemetry batch, plus `sendBeacon` on page hide
- **`telemetry.js`** sends counts and timings only. It never sends code text or which keys were pressed.

The server stays in charge. It measures heartbeat gaps and uses the larger absence.

## Theming

- `data-theme="dark" | "light"` on `<html>`. The choice is saved to localStorage; with nothing saved, the app is light. To change that default, edit `index.html` and `defaultTheme` in `ThemeProvider`. `index.html` applies it before first paint.
- `data-skin="frost" | "arcade" | …` holds the store skins (list in `src/theme/skins.js`). They work in both themes, and text colours adapt so contrast stays readable.
- To add a colour, add a CSS variable in both theme blocks and map it in `@theme inline`. Then `bg-x`, `text-x` and `border-x` work everywhere. ESLint rejects fixed colours in components; files that need them (brand marks, previews) are listed in `eslint.config.js`.

## Connecting the real API

1. Set `VITE_USE_MOCKS=false` and `VITE_API_BASE_URL`.
2. Make sure the API matches `docs/api-contract.md`. The session is an HttpOnly cookie set by the backend, so page scripts never see it; every request carries `X-Calibr8-Client: web`, which the backend requires for cookie-signed writes. Against an older backend the app falls back to a Bearer token in `localStorage`. Notes, drafts, lessons and study plan ticks sync through `src/api/sync.js`.
3. Mutations send an `Idempotency-Key` header.
4. Polling verdicts can later be swapped for the SSE client (Roadmap P14).

The same shapes are checked for both modes: `src/api/schemas.js` runs in development on every real answer, and `tests/unit/api-contract.test.js` covers the mock.

## Security headers

`npm run build` adds a Content Security Policy to `index.html` (see `build/csp.js`). Scripts, styles and fonts come only from our own origin, and requests go only there and to `VITE_API_BASE_URL`. The sites that lesson videos come from are added by themselves from `src/content/topics/videos.js`.

A policy in the page cannot stop other sites from framing it, so set these headers on the host:

```
Content-Security-Policy: frame-ancestors 'none'
X-Frame-Options: DENY
```

## Accessibility

- A skip link
- Visible focus rings
- Dialogs trap focus, close on Escape and return focus to the opener
- Tabs follow the WAI-ARIA pattern with arrow keys
- Topic health always pairs a colour with a text label
- Live regions for results and toasts
- All motion stops under `prefers-reduced-motion`
