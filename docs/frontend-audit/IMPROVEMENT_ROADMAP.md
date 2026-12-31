# Improvement roadmap

Built from the 84 findings in [MASTER_AUDIT_REPORT.md](MASTER_AUDIT_REPORT.md). Target: laptop. Phone work is excluded.

**Complexity:**
- **S** is under half a day.
- **M** is 1 to 3 days.
- **L** is a week or more, or needs backend work.

**Type:**
- **Independent** items can ship alone, in any order.
- **Architectural** items change data flow or need backend endpoints, and should be planned.

## P0: Fix before inviting more users (correctness and trust)

| # | Issue | Category | Files | Solution | Depends on | Size | Type | Verification |
|---|---|---|---|---|---|---|---|---|
| 1 | BUG-001 | Functional | `features/attempts/SolvePage.jsx`, `app/router.jsx` | Key the Solve page by `problemId`, or reset attempt, language and code when it changes | — | S | Independent | In-app navigation from a to b shows b's code; Run hits `/problems/b/run`; router test added |
| 1b | BUG-019 | Functional | `features/attempts/SolvePage.jsx` | Choose the starting language only once both problem and `me` have settled; fall back to a language with starter code | — | S | Independent | With `/auth/me` delayed by 1 s, the editor opens in the preferred language with code |
| 2 | BUG-002 | Functional | `app/guards.jsx`, `api/hooks.js` | Redirect only on a confirmed guest (401 or no token); otherwise show a retry state | — | S | Independent | Stubbed 503 on `/auth/me` with a token keeps the URL and shows retry |
| 3 | A11Y-001 | Accessibility | `components/ui/Modal.jsx` | Keep `onClose` in a ref; run focus logic only when `open` changes | — | S | Independent | Focus a later button, wait 3 s, `activeElement` unchanged (re-run the F01 test in `screenshots/laptop/`) |
| 6 | UX-001, UX-002, UX-003, BUG-007 | Product trust | `api/endpoints.js`, `DryRunPage.jsx`, `SqlPage.jsx`, `RevealPage.jsx`, `RevisePage.jsx`, `social/ProfilePage.jsx` | Short term: in real mode, hide or label every preview-backed screen ("Coming soon" or "Example") and remove coin pricing on fake features | — | M | Independent (first step of ARCH-001) | No screen in real mode presents mock data as the user's own |
| 7 | UX-004 | Product trust | `strict-mode/StrictSolvePage.jsx`, `social/RankingsPage.jsx` | Remove claims the server cannot back (1.5×, server timer, Connected, coin unlock) until P2 #3 lands | — | S | Independent | Every strict-mode claim maps to a backend field, or is gone |
| 8 | BUG-008, UX-008 | Functional / UX | `SolvePage.jsx`, `hooks/index.js` | Guest drafts in localStorage by slug; a "Sign in to run" dialog; wait while the session is pending | — | S–M | Independent | Guest, code, Run, sign in: code restored |
| 9 | BUG-012 | Quality | `mocks/handlers.js` and the warning sites | Fix the lint error and warnings; CI runs `eslint --max-warnings 0` | — | S | Independent | `npx eslint . --max-warnings 0` exits 0 |
| 10 | UX-012 | UX | `features/landing/LandingPage.jsx` | Primary "Try today's question" and secondary "Create free account" in the hero; repeat in a closing band | — | S | Independent | A primary button is visible in the hero at 1280×720, and again at the page end |
| 11 | UX-024 | UX | `features/attempts/SolvePage.jsx` | Guest banner; hide guest-useless controls (Submissions, Strict, Dry run, "Draft autosaves") | P0 #8 | S | Independent | Guest sees the banner; no control silently redirects |
| 12 | UX-017 | UX | `features/attempts/ResultDrawer.jsx` | "Next problem" opens the first "Up next" problem by id, with its title on the button | P0 #1 | S | Independent | After Accepted, one click opens a new problem with its own starter code |
| 13 | UX-018 | Product trust | `api/adapters.js`, `features/attempts/SolvePage.jsx`, landing copy | Map backend hints if they exist; otherwise hide the Hints tab and `Alt+H`, and remove the hint-ladder promise | Backend hint data (verify) | S | Independent | No empty Hints tab; landing claims match the product |
| 14 | UX-019 | UX | `SolvePage.jsx`, `StrictSolvePage.jsx`, `AssessmentPage.jsx`, a new `hooks/useLeaveGuard.js` | `useBlocker` plus `beforeunload` when there is unsaved work | — | S | Independent | Unsaved guest code: navigating away shows a confirmation |
| 15 | UX-025 | Product trust | `learning/VideoPage.jsx`, `learning/AlgorithmPage.jsx`, `learning/PracticePage.jsx` | Take breadcrumb, video, hint and lesson from the loaded item; remove the visible placeholder sentence and "Made by the founder" | — | S | Independent | Two videos, algorithms and practice sets each show their own breadcrumb, video, hint and lesson; no "Placeholder" text |
| 16 | UX-027 | UX | `learning/TopicPage.jsx`, `config/index.js` | Add an `api` value to all 16 topics; fall back to the category name, never `__none__`; 404 for unknown slugs; unit test | — | S | Independent | `/library/hashing`, `/library/sliding-window` and `/library/greedy` list their problems; `/library/arrays` is a 404 |

## P1: Next (core journey speed and polish)

| # | Issue | Category | Files | Solution | Depends on | Size | Type | Verification |
|---|---|---|---|---|---|---|---|---|
| 1 | PERF-001 | Performance | `api/endpoints.js`, `problems/ProblemsPage.jsx` | Stop unpaged `/problems` calls; get neighbour and number data from a small endpoint | Backend field or endpoint for neighbours | M | Architectural (light) | No unpaged `/problems` in the network log for detail, profile or list |
| 2 | PERF-003, SEC-002 | Performance / Security | `attempts/CodeEditor.jsx`, `vite.config.js` | Bundle Monaco locally with only the offered languages; preload on problem-link hover | — | M | Independent | No jsdelivr requests; throttled cold TBT on Solve under 1 s |
| 3 | PERF-002 | Performance | `api/endpoints.js`, `api/hooks.js` | Daily problem gets its own shared query; `me()` makes 1–2 calls | — | S | Independent | One daily request per cold load |
| 4 | PERF-006 | Performance | `SolvePage.jsx`, `today/DailyPractice.jsx` | Move the timer and countdown into leaf components | — | S | Independent | Profiler shows only the leaf committing every second |
| 5 | BUG-005 | Functional | `components/ui/Button.jsx` | Spread `rest` first, then set `disabled` | — | S | Independent | Test: `loading` + `disabled={false}` renders a disabled button |
| 6 | BUG-009 | Functional | `strict-mode/StrictSolvePage.jsx` | Reuse relaxed-mode language and draft logic; catch submit errors | P0 #7 | S | Independent | Failing submit shows an error; preferred language is used |
| 7 | UX-005 | UX | `components/ai/AnanyaWidget.jsx`, `app/OAuthReturn.jsx`, `components/ui/Toast.jsx` | Dock Ananya on Solve; hide it on strict, onboarding and auth; move toasts to top-center | — | S–M | Independent | Nothing overlaps the result panel at 1280×800 |
| 8 | UX-006 | UX | `auth/OnboardingPage.jsx`, layouts | Focus layout, one clear question, correct progress label, reserved heights | — | S | Independent | CLS under 0.1; no stats chrome |
| 9 | UX-007 | UX | `lib/auth.js`, `auth/AuthPage.jsx` | Gate redirects open on Log in; add a reset-password flow | Backend reset endpoint (for reset only) | S + M | Independent | `/auth?next=…` opens on Log in; reset works end to end |
| 10 | A11Y-002 | Accessibility | `styles/index.css`, `theme/skins.css` | Retune `--subtle`, `--code-gutter` and `--sx-com` in both themes | — | S | Independent | All text tokens ≥ 4.5:1, gutter ≥ 3:1 |
| 11 | BUG-006 | Functional | `theme/ThemeProvider.jsx` | Apply the server's `applied` skin when it differs from local storage | — | S | Independent | Stubbed `applied: frost` sets `data-skin=frost` |
| 12 | BUG-010 | Functional | `api/endpoints.js`, `api/hooks.js` | Send partial level updates, or serialise them | Backend partial update (verify) | S | Independent | Two fast changes both persist |
| 13 | BUG-003 | Functional | `features/store/CheckoutPage.jsx` | Empty state when no pack matches | — | S | Independent | `/store/checkout?pack=nope` with no packs shows no route error |
| 14 | BUG-004 | Functional | `features/strict-mode/guard.js`, `useStrictGuard.js` | Store a waived-fullscreen flag; `RETURN` does not require fullscreen when waived | — | S | Independent | Reducer test: waived, LEAVE, RETURN resumes |
| 15 | BUG-020 | Functional | `features/tracks/AssessmentPage.jsx` | Persist answers and start time; derive remaining time from the start; auto-submit at zero; catch finish errors; drop the auto-save claim until it is true | — | S–M | Independent | Reload keeps answers and the timer; expiry submits |
| 16 | UX-010 | UX | `components/layout/AppShell.jsx`, `features/attempts/SolvePage.jsx`, `ResultDrawer.jsx` | On Solve, merge the top bar and problem bar into one row; remember the editor/results split; collapse results until there is new output | UX-005 (docking Ananya) | M | Independent | At 1280×720 with results open, the editor shows at least 20 lines |
| 17 | UX-015 | Navigation | `components/layout/AppShell.jsx`, `features/social/SettingsPage.jsx` | One left rail (Today, Problems, Learn, Prepare, Rankings); top bar = search, streak, account menu (Profile, Settings, Store, Theme, Log out); drop the Solve link and Daily chip | — | M | Independent | Log out reachable in 2 clicks; each destination appears once |
| 18 | UX-016 | Navigation | `app/router.jsx`, `features/learning/*`, `features/prep/*`, `features/study/*`, `features/tracks/*` | Merge into Practice / Learn / Prepare; remove duplicate cards; keep old routes as redirects | UX-015 | M–L | Architectural (information architecture) | Rail has at most 5 items; no card appears in two sections |
| 19 | UX-022 | UX | `components/layout/AppShell.jsx`, `features/today/TodayPage.jsx` | Keep only the streak chip in the top bar, labelled; move score, tier and coins to Today and the account menu | UX-015 | S | Independent | Every number in the top bar has a label at 1366×768 |
| 20 | UX-014 | UX | `features/auth/AuthPage.jsx`, `features/auth/schemas.js` | Real provider logos; hide unconfigured providers; optional name; one error per field; fix terms spacing | Backend provider flag (optional) | S | Independent | At most 2 required inputs; no provider leads to a "not set up" error |
| 21 | UX-020 | UX | `features/tracks/TracksPage.jsx`, `CompanyCloud.jsx` | Replace the bubble cloud with a searchable, grouped list using full names and monochrome marks | — | S–M | Independent | Every name fully readable; "tcs" finds TCS first; keyboard order is logical |
| 22 | UX-034 | UX | `api/client.js`, `components/ui/Feedback.jsx` | Map error codes to student copy; request id behind a "Details" disclosure; always offer Try again | — | S | Independent | Offline: no page says "backend", "mock" or "GET" |
| 23 | UX-028 | UX | `today/TodayPage.jsx`, `today/DailyPractice.jsx` | Daily card and week strip above the fold; at most three sections; fix link labels; feedback on wrong MCQ | UX-022 | M | Independent | Daily start button visible at 1366×768; no number repeated; labels match destinations |
| 24 | UX-029 | Product trust | `prep/PrepPages.jsx`, `lib/localData.js`, `social/GithubProjectsPanel.jsx` | Match items by slug from the API; one count; save progress or say it is device-only; app Modal instead of `window.confirm` | ARCH-002 for server storage | M | Independent | One consistent count; DB problems solvable; no native dialogs |
| 25 | UX-031 | UX | `social/ProfilePage.jsx` (`PublicProfilePage`), layouts | Fixed-height skeleton; one layout signed in or out; one source for solve counts | BUG-007 | S–M | Independent | CLS < 0.1 on `/u/<handle>`; same layout signed in and out |
| 26 | A11Y-004 | Accessibility | `components/ui/Form.jsx`, `styles/index.css` | Light theme: white text on selected level pills (5.1–6.3:1), set per theme | — | S | Independent | Every selected level pill is at least 4.5:1 in the light theme |

## P2: Planned (architecture and design system)

| # | Issue | Category | Files | Solution | Depends on | Size | Type | Verification |
|---|---|---|---|---|---|---|---|---|
| 1 | ARCH-001, SEC-007 | Architecture | `api/endpoints.js`, `mocks/*` | Replace every `preview()` call with a real endpoint, or remove the feature; make `preview()` throw in production; tree-shake the mocks | P0 #6; backend endpoints | L | Architectural | No `preview(` in real paths; no `handlers` chunk in the build |
| 2 | ARCH-002 | Architecture | `lib/localData.js`, `api/endpoints.js` | Server-side attempts, drafts and notes; localStorage as a cache only | Backend endpoints | L | Architectural | A draft appears in a second browser |
| 3 | UX-004 (full) | Product | strict-mode feature, backend submit | Real strict mode: mode on submit, server timer and lock, server-side unlocks, accommodation setting in Settings | ARCH-002; backend | L | Architectural | Backend records mode; multiplier applied server-side |
| 4 | UI-001, UI-002, UI-003 | Visual | `styles/index.css`, `components/ui/*`, `AppShell.jsx`, 8 component files with glow literals | Adopt the design system in UI_UX_AUDIT.md: flat cards, state-only colour, a slimmer top bar, visible modal scrollbar; add a lint rule against colour literals | — | M | Independent (component by component) | Grep finds no colour literals outside `styles/`; design review |
| 5 | SEC-001, SEC-005 | Security | `index.html`, `theme/skins.js`, hosting config, `api/client.js` | Self-host fonts; hash the inline script; ship the CSP (report-only first); later move to an HttpOnly cookie session | P1 #2 (Monaco local); backend for cookies | M + L | Architectural | CSP header present with no violations; no token in localStorage (cookie phase) |
| 6 | ARCH-003, BUG-011 | Architecture | `api/adapters.js`, `mocks/handlers.js`, a new `api/schemas.js` | Shared zod response schemas; a test that parses mock output | — | M | Independent | A mock that no longer matches the schema fails `npm test` |
| 7 | PERF-004, UX-013 | Performance / UX | `landing/*` | Simplify the intro and aurora; split authenticated code out of the main chunk; cut the page to 5 blocks with body text at 16 px or more | — | M | Independent | Throttled landing LCP under 2.5 s, TBT under 600 ms |
| 8 | PERF-005 | Performance | `store/StorePage.jsx`, `theme/skins.js` | Load preview fonts on hover or visibility; self-host | P2 #5 (self-hosted fonts) | S | Independent | Store loads under 60 KB of fonts on first view |
| 9 | PERF-007 | Performance | `today/DailyPractice.jsx` | Run independent queries in parallel, or use an aggregate endpoint | — | S–M | Independent | Waterfall at most 2 levels deep |

## P3: Nice to have and hygiene

| # | Issue | Category | Files | Solution | Depends on | Size | Type | Verification |
|---|---|---|---|---|---|---|---|---|
| 1 | BUG-013 | Functional | `social/ProfilePage.jsx` | Implement or hide Download and Instagram | — | S (hide) or M | Independent | Buttons work or are gone |
| 2 | BUG-014 | Functional | `SolvePage.jsx` | Undo toast after Reset | — | S | Independent | Code recoverable after Reset |
| 3 | BUG-015 | Quality | `app/router.jsx` | Add a root `HydrateFallback` | — | S | Independent | Clean console on cold load |
| 4 | BUG-016 | Quality | `components/ui/Tabs.jsx` | Support uncontrolled use, or fix the doc comment | — | S | Independent | Tabs works without `value` |
| 5 | BUG-017 | Functional | `api/adapters.js` | Bucket heatmap days by the agreed day boundary | Backend streak rule (verify) | S | Independent | A solve at 01:00 IST lands on the correct day |
| 6 | BUG-018 | Quality | `problems/ProblemPage.jsx`, `App.jsx`, `package.json`, `api/client.js` | Delete dead code and the stray comment; drop `simple-icons`; fix the session comment | — | S | Independent | Lint and build clean; no unused dependency |
| 7 | SEC-003 | Security | `social/GithubProjectsPanel.jsx` | Run all links through `safeHttpUrl` | — | S | Independent | `javascript:` or `data:` homepage renders no link |
| 8 | SEC-004 | Privacy | `api/adapters.js`, backend | Backend-issued usernames | Backend | M | Architectural | Handle contains no part of the email |
| 9 | SEC-006 | Security | `package.json` | Upgrade vitest and monaco-editor; consider lucide 1.x | — | S | Independent | `npm audit --omit=dev` clean |
| 10 | PERF-008 | Performance | `layout/SiteLayout.jsx`, `api/hooks.js`, profile, onboarding | rAF-throttle the scroll handler; skeletons of the final size; don't await invalidations | — | S | Independent | CLS under 0.1 on all routes; verdict shows on response |
| 11 | A11Y-003 | Accessibility | `components/ui/Toast.jsx` | Separate `role="alert"` region for errors | — | S | Independent | Screen reader announces errors assertively |
| 12 | UX-009 | UX | `theme/ThemeProvider.jsx`, landing | One default theme across landing and app | — | S | Independent | No theme flip at sign-in |
| 13 | UX-011 | Product trust | `features/legal/index.jsx`, `features/social/SettingsPage.jsx` | Add a data export (backend), or change the Privacy text to describe what exists | Backend export endpoint (for the export) | S (text) or M | Independent | Every right on the Privacy page can be exercised in the product |
| 14 | UX-021 | UX | `features/social/SettingsPage.jsx` | Log out as the normal button, Delete as a danger link; label the Save state; leave guard | UX-019 | S | Independent | Log out outweighs Delete; every Save shows its state |
| 15 | UX-023 | UX | `features/learning/LibraryPage.jsx` | Hide empty sections; two-line descriptions; compact algorithm cards; neutral stage icons | — | S | Independent | No empty headings; no cut-off titles at 1366 px |
| 16 | UI-004 | Visual | `LibraryPage.jsx`, `PrepPages.jsx`, `RankingsPage.jsx`, `CompanyCloud.jsx`, Problems sidebar | Apply the colour rule: colour only for state, difficulty and tiers; neutral icon tiles; monochrome company marks | P2 #4 | S–M | Independent | Only state, difficulty and tier colours remain on these pages |
| 17 | UX-030 | UX | `components/modals/StatDetailsModal.jsx` | State-aware footers (stretch question when the daily is done); honest button labels; hide empty freezes | — | S | Independent | With the daily solved, the streak modal does not say "Do today's question" |
| 18 | UX-032 | UX | `tracks/TracksPage.jsx`, `tracks/ats.js` | Accept PDF (lazy `pdfjs-dist`) and optionally DOCX, all in the browser | — | M | Independent | PDF resume loads and checks with no upload |
| 19 | UX-035 | Navigation | `components/layout/AppShell.jsx` | Type-ahead results for problems, topics and algorithms; icon button and dialog below 1280 px | — | M | Independent | "window" shows problems and the topic; `/` works at 1200 px |
| 20 | UX-036 | UX | `tracks/TracksPage.jsx` (CompanyModal) | Sticky "Choose a role" footer, or roles under the header | — | S | Independent | A role link is visible without scrolling at 1366×768 |
| 21 | UX-037 | UX | `social/ProfilePage.jsx`, `social/GithubProfilePanel.jsx` | Stats first; one-row GitHub prompt; badge criteria and progress; one Share | — | S | Independent | First screen shows stats; locked badges show requirements |
| 22 | UX-026 | Product trust | `strict-mode/StrictSolvePage.jsx`, `tracks/AssessmentPage.jsx` | Quick-check line from the submitted code, plus Skip; assessment suggests its weakest section (latent: real mode never reaches the quick check today) | Backend line pick (preferred) | S–M | Independent | Stubbed pending result shows a line from that submission |
| 23 | UX-033 | UX | `attempts/ResultPage.jsx` | Submission id in the result URL; server fallback for the latest submission | Backend submission-by-id (NV) | S | Independent | Result URL opened in a second browser shows the result |
| 24 | UI-005 | Visual | `components/ui/Modal.jsx`, `styles/index.css`, `AuthPage.jsx`, `OnboardingPage.jsx`, `ProblemsPage.jsx`, `CheckoutPage.jsx` | Consistent vertical gap in modal and form stacks; default heading margin; one-row Problems toolbar; equal button sizes in a row | — | S | Independent | No text touches the next control at 1280 and 1366 px; toolbar is one row |
| 25 | §7 small fixes | UX | see UI_UX_AUDIT.md §7.1–§7.3 | Per-page and per-modal fixes without IDs (Run with no samples, clickable submissions, shortcuts on macOS, payment polling, and so on) | — | S each | Independent | Each §7 entry's fix is visible on that screen |

## Suggested order

1. **Week 1:** all of P0. Every item is independent and S-sized except #6 and #8. BUG-003 and BUG-004 were downgraded to Medium after closer tracing, so they now sit in P1 (#13, #14).
2. **For the UI/UX work specifically**, follow §9 of UI_UX_AUDIT.md. It orders the same items by user impact.
3. **Weeks 2–3:** P1, with P1 #2 (local Monaco) first, because it unlocks the CSP work.
4. **After that:** the P2 architecture items. Decide first which preview features to keep (ARCH-001) and whether strict mode gets a server (UX-004). Those two decisions shape the backend work.
5. **P3:** pick up alongside other work.
6. **Alongside all of the above:** the checks, terminology table, measurement and tracker in [FURTHER_RECOMMENDATIONS.md](FURTHER_RECOMMENDATIONS.md). Do its §1 (real-data pass on staging) before starting the preview-data items, because it confirms which ones are real.
