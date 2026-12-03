# calibr8-web

The Calibr8 web front end is built with React (JSX), Vite, Tailwind CSS and TanStack Query, following the Development Roadmap's "decisions already made". It covers every screen in the Frontend PRD, the Product Specification and the Engineering Design. Until `calibr8-api` exists, it runs against an in-browser mock API.

## Run it

```bash
cp .env.example .env      # VITE_USE_MOCKS=true by default
npm install
npm run dev               # http://localhost:5173
npm test                  # unit tests (Vitest + Testing Library)
npm run lint
npm run build && npm run preview
```

You need Node 20.19 or newer.

The mock API starts **signed in and onboarded**, so every screen is reachable straight away. To try the sign-up flow, go to **Settings → Log out**. Any email works, and any 6-digit code verifies.

## Stack

| Concern | Choice | Notes |
|---|---|---|
| UI | React 19, JSX | No TypeScript (Roadmap decision) |
| Build | Vite 7 | `@` alias points to `src/` |
| Styling | Tailwind CSS v4 + design tokens | Tokens are CSS variables in `src/styles/index.css`, exposed to Tailwind through `@theme inline` |
| Routing | React Router v7 (data router) | Lazy route chunks, guards in `src/app/guards.jsx` |
| Server state | TanStack Query v5 | Every call is in `src/api/endpoints.js`; hooks and query keys are in `src/api/hooks.js` |
| Forms | React Hook Form + Zod | Auth, onboarding, report, settings, college verification, checkout |
| Editor | Monaco (`@monaco-editor/react`) | Lazy-loaded on solve pages only. Strict mode turns off autocomplete, snippets and the context menu |
| Icons | lucide-react | |
| Tests | Vitest, Testing Library | `tests/unit` |

## Folder map

```
src/
  app/            App, providers, router (all routes), route guards
  api/            client (fetch, error shape, idempotency keys, mock switch), endpoints, query hooks
  mocks/          sample data + mock handlers (VITE_USE_MOCKS=true)
  config/         every tunable product rule: tiers, scoring, strict-mode limits, video speeds, languages…
  lib/            pure logic: scoring, rating, video segments, utils (cn, fmt, storage)
  hooks/          useMediaQuery, usePageVisibility, useFullscreen, useHotkey, useInterval, useCountdown
  theme/          ThemeProvider (dark/light saved + system fallback, store skins, live skin preview)
  styles/         index.css (Tailwind, tokens, themes, skins, keyframes, reduced motion)
  components/
    ui/           Button, Card, Tag, Status, TierBadge, Form controls, Tabs, Modal, Progress, Toast, CodeView…
    layout/       AppShell (top bar, left rail, glowing panel), SiteLayout, FocusLayout, ThemeToggle, WeekStrip
    modals/       StatDetailsModal (score/tier/coins/streak), LevelPickerModal + StartFromScratchCard
  features/       one folder per domain; each exposes an index.js
    landing/  auth/  today/  problems/  attempts/  strict-mode/  learning/  tracks/  social/  store/  legal/
tests/unit/       scoring, rating, strict guard, video segments, telemetry, UI
docs/             decisions/ and api-contract.md
```

**Module rule (ESLint `no-restricted-imports`):** code outside a feature imports only from that feature's `index.js` (`@/features/attempts`), never from its internal files.

## Screens and routes

| Route | Screen |
|---|---|
| `/` | Landing |
| `/auth` (`?mode=login`) | Sign up / log in with an email code (OTP dialog) |
| `/onboarding` | Topics, difficulty bar, per-topic levels, "Start from scratch" |
| `/today` | Daily question, concept chain, stretch chain, streak week, tier, revise, weak spots, levels |
| `/reveal` | Rank reveal after calibration |
| `/revise` | Revision queue (3/7/21 days), mistake journal, notes, weakness dashboard |
| `/problems` | Catalog: search, filters, sort, 25 per page, "picked for you" (state is kept in the URL) |
| `/problems/:id` | Statement, mode chooser (locks on open), scoring, attempts, report dialog |
| `/solve/:id` | Relaxed solve: hints with cost confirmation, notes autosave, Monaco, run / submit, shortcuts |
| `/solve/:id/strict` | Strict solve (focus layout) with the real guard, see below |
| `/solve/:id/dry-run` | Pay-before-run picker, then a trace viewer (play, step, slider, ← → keys) |
| `/problems/:id/result` | Verdict, tier ladder, score formula, reflection, complexity quiz, explanation |
| `/sql/:id` | SQL problem with schema and result set |
| `/practice` | MCQ, predict the output, spot the bug, fill in the blank, aptitude |
| `/library`, `/library/:topic` | Areas, topics with health, sample sets, Explorer badge, 30-day challenge, concept chain |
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

- `data-theme="dark" | "light"` on `<html>`. The choice is saved to localStorage; with nothing saved, the system setting is used. `index.html` applies it before first paint.
- `data-skin="pixel" | "neon" | "race"` holds the store skins. They work in both themes, and text colours adapt so contrast stays readable.
- To add a colour, add a CSS variable in both theme blocks and map it in `@theme inline`. Then `bg-x`, `text-x` and `border-x` work everywhere.

## Connecting the real API

1. Set `VITE_USE_MOCKS=false` and `VITE_API_BASE_URL`.
2. Make sure the API matches `docs/api-contract.md`. Errors are `{ error: { code, message, requestId } }`, and session cookies are httpOnly (`credentials: 'include'`).
3. Mutations send an `Idempotency-Key` header.
4. Polling verdicts can later be swapped for the SSE client (Roadmap P14).

## Accessibility

- A skip link
- Visible focus rings
- Dialogs trap focus, close on Escape and return focus to the opener
- Tabs follow the WAI-ARIA pattern with arrow keys
- Topic health always pairs a colour with a text label
- Live regions for results and toasts
- All motion stops under `prefers-reduced-motion`
