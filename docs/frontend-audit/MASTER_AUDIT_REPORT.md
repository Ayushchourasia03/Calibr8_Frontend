# Calibr8 frontend audit: master report

**Audit date:** 2026-12-31

**Scope:** `frontend/` (React 19, Vite 7, React Router 7 data router, TanStack Query 5, Tailwind v4). The repo was on `main` with a clean working tree. **Target:** laptop screens, 1280–1920 px. Phone layouts are out of scope at the owner's request; they are noted in an appendix and not counted.

**Rules followed:**
- No application source, configuration or dependency was changed. The only additions are this folder (`docs/frontend-audit/`): reports, screenshots and run results.
- The backend was **not started**, because its environment points at the production database. Real-mode browser runs used a production build with the API stubbed through the Chrome DevTools Protocol.
- Statements about backend behaviour are either marked "requires backend verification" or were checked read-only in `backend/`.

## Documents

| File | Contents |
|---|---|
| [BUGS_AND_FUNCTIONAL_ISSUES.md](BUGS_AND_FUNCTIONAL_ISSUES.md) | BUG-001…020, check results, laptop sweep, out-of-scope phone notes |
| [SECURITY_AUDIT.md](SECURITY_AUDIT.md) | SEC-001…007, things done well |
| [PERFORMANCE_AUDIT.md](PERFORMANCE_AUDIT.md) | PERF-001…008, lab measurements |
| [UI_UX_AUDIT.md](UI_UX_AUDIT.md) | **Journey-based UI/UX audit (the main document for the frontend developer):** ranked reasons users quit, promise-vs-reality map, UX-001…037, UI-001…005, A11Y-001…004, a screen-by-screen audit of all 37 routes and 26 modals and dialogs (§7), design system, order of work |
| [IMPROVEMENT_ROADMAP.md](IMPROVEMENT_ROADMAP.md) | P0–P3 plan with complexity, dependencies and verification |
| [FURTHER_RECOMMENDATIONS.md](FURTHER_RECOMMENDATIONS.md) | Checks still to run (real-data pass on staging, new-user, dark theme, keyboard), terminology table, drop-off measurement, how to re-run the audit screenshots (`tools/`), and a tracker of all 84 findings |
| `screenshots/` | Mock pass 1 (01–45), `mock2/` (focus, Run/Submit, widths, extra routes), `real/` (stubbed real mode R01–R12), `laptop/` (8 pages at 1280×720, 1366×768, 1536×864 and 1920×1080, plus the controlled focus test), each with `results.json` |

## How findings were verified

**Status:**

| Label | Meaning |
|---|---|
| **CR** | Confirmed at runtime in headless Chrome |
| **CS** | Confirmed by reading code |
| **NV** | Needs runtime or backend verification |

**Classification:** Confirmed · Potential · Design recommendation · Architectural · Requires backend verification · Requires runtime verification.

**What was run:**
- ESLint (fails: 1 error, 32 warnings).
- Vitest (36/36 pass).
- `vite build` (passes).
- `npm audit` (7 advisories in total; 2 with `--omit=dev`) and `npm outdated`.
- Contrast ratios computed from the tokens.
- About 110 headless-Chrome runs, covering cold throttled loads, CLS, console and network logs, a controlled keyboard-focus test, Run/Submit, and a laptop sweep at four sizes.
- A screen-by-screen pass at 1366×768 in mock mode: 48 shots in `screenshots/screens/` and 16 in `screenshots/screens2/` (every page, modal, tab and settings section that renders in mock mode).

**Not exercised in a browser:**
- Real sign-in and OAuth, since they would hit production.
- Payments beyond the checkout screen.
- Strict mode beyond the consent and fullscreen gates.
- Answering and finishing the assessment.
- The three Study pages: mock mode has no handlers for `/study/*`, and real mode was not run, so they were reviewed in code only.
- The connected state of the GitHub profile and projects panels (code only).
- The strict dialogs after the fullscreen gate (paste blocked, away, locked, bonus pending, quick check, verdict) and the three payment result dialogs: code only.
- Opening a result link from a second browser (UX-033) and real-mode coin deduction on the dry-run page.

**Source coverage:**
- **Read in full:**
  - app, api, lib and config
  - the UI components and layouts
  - the attempts, strict-mode, auth, today, problems, store and social pages
  - StudyPages, TopicPage and RevisePage (read in full during the screen-by-screen pass)
  - AssessmentPage and the legal pages
- **Skimmed with targeted searches only** (inert buttons, `preview()` use, colour literals, TODOs, storage and network calls):
  - LibraryPage, VideoPage, AlgorithmsPage, AlgorithmPage, PracticePage
  - PrepPages, TracksPage, TrackPage, CompanyCloud
  - LandingPage, LandingParts, LandingBackground, ConceptVideo
  - GithubProfilePanel, GithubProjectsPanel (form and remove flow read)
- **Not reviewed:**
  - `skins.css` and most of `index.css` beyond the token block
  - `scoring.js`, `prep/catalog.js`, `tracks/ats.js`, `companies.js`, `companyFacts.js`, `pack.js`
  - the test files

Findings in the skimmed and unreviewed areas may be missing.

---

## Executive summary

Calibr8's frontend is well organised: feature folders, a single API layer with adapters, a real design-token system, careful session handling (PKCE, cross-tab renewal locks, idempotency keys), no raw-HTML rendering, and a good laptop Solve layout. The build and unit tests pass.

The problems are concentrated in four places:

1. **The product shows things that are not true.** In real mode, many screens still render mock "preview" data: dry run, SQL practice, public profiles, track readiness, assessment scores, revision stats and reveal stats. Strict mode advertises a server timer, a 1.5× score and verification, but the backend has no notion of strict mode. This is the most important issue, because a judging product lives on trust (ARCH-001, UX-001–004, BUG-007).

2. **The core solve journey has real bugs.**
   - Navigating between problems inside the app keeps the old problem's code and runs it against the old problem (BUG-001).
   - A backend outage looks like a forced log-out (BUG-002).
   - Modals pull keyboard focus back every second on the Solve page (A11Y-001).
   - Guest code is lost at the sign-in gate (BUG-008).
   - The editor's starting language depends on which request finishes first, and sometimes opens empty (BUG-019).
   - At 1280×720 the editor shows about 12 lines once results are open (UX-010).
   - The timed assessment claims to auto-save but keeps answers only in memory (BUG-020).
   - Choosing the no-fullscreen fallback in strict mode leaves a permanent "away" warning and disables the lock (BUG-004).
   - Checkout crashes whenever there are no coin packs, which is always the case in real mode (BUG-003).

3. **The experience around the core is hard to navigate.**
   - The landing hero has no "start" button (UX-012).
   - Navigation is split between a top bar and a left rail, with duplicate links and no account menu; Log out is three clicks deep (UX-015).
   - Seven overlapping learning sections with duplicate entries (UX-016).
   - After a solve, "Next problem" goes back to the list (UX-017).
   - The Hints tab is empty on every problem in real mode, although the landing promises a hint ladder (UX-018).
   - 9 of the 16 Library roadmap topics (Hashing, Sliding window, Binary search and others) always say "being written", although the Problems list has their problems (UX-027).
   - Video, algorithm and practice pages show hard-coded content from other topics: a "Sliding window" breadcrumb on every video, the binary-search video on every algorithm, "think of the A in ACID" on every wrong fill-in answer (UX-025).
   - UI_UX_AUDIT.md ranks the reasons users would quit, maps every broken promise, and goes through every page, tab, modal and dialog one by one (§7).

4. **Performance and polish.**
   - The Solve page blocks the main thread for about 3 s on a cold, throttled load, because Monaco is loaded from a CDN (PERF-003, SEC-002).
   - Problem views download the entire catalogue (PERF-001).
   - The visual layer of glows, gradients, glass and many pills contradicts the monochrome tokens and reads as template-made (UI-001, UI-002).
   - Secondary text fails contrast (A11Y-002).

**No Critical issue was found.** Calibr8 is close to feeling effortless and professional. Most fixes are Small, and the largest work is architectural: replacing preview data with real endpoints and deciding what strict mode is.

### Counts (tallied by script from the register below; 84 unique IDs)

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 15 |
| Medium | 40 |
| Low | 29 |
| **Total** | **84** |

| Category | IDs | Count |
|---|---|---|
| Bugs and functional | BUG | 20 |
| Security | SEC | 7 |
| Performance | PERF | 8 |
| Product UX | UX | 37 |
| Visual UI | UI | 5 |
| Accessibility | A11Y | 4 |
| Architecture | ARCH | 3 |

| Status | Count |
|---|---|
| Confirmed at runtime (CR; many also confirmed in code) | 56 |
| Confirmed in code only (CS) | 27 |
| Needs verification (NV) | 1 |

---

## Architectural findings

### ARCH-001: Real mode still serves mock "preview" content with no label
- **Severity:** High · **Status:** CS and CR · **Category:** Architectural
- **Classification:** Architectural
- **Location:** `preview()` in [endpoints.js](../../src/api/endpoints.js) routes these features to `mocks/handlers.demo()` in real mode:
  - revision
  - SQL problems
  - dry run
  - practice
  - library base
  - algorithms
  - videos
  - tracks
  - assessment
  - public profiles
- **Problem:** Users cannot tell real data from demo data. This is the root cause of UX-001, UX-002, UX-003 and BUG-007, and it ships the mock layer to production (SEC-007).
- **Why it matters:** Users cannot tell real results from demo data. Every fabricated number damages trust in the real ones.
- **Fix:**
  1. List every `preview()` call.
  2. For each one, either wire it to a backend endpoint or hide the feature behind a "Coming soon" state in real mode.
  3. Make `preview()` throw in production builds, so that new uses fail loudly.
- **Dependencies:** Backend endpoints for the features to be kept.
- **Verification:** `grep -n "preview(" src/api/endpoints.js` returns nothing, or only calls behind an explicit flag. The production bundle has no `handlers` chunk.

### ARCH-002: Attempts, drafts, notes and unlocks exist only in the browser
- **Severity:** Medium · **Status:** CS · **Category:** Architectural, requires backend verification
- **Classification:** Architectural; requires backend verification
- **Location:**
  - [localData.js](../../src/lib/localData.js).
  - In [endpoints.js](../../src/api/endpoints.js), `openAttempt` builds `"<mode>:<slug>"` and `saveDraft`, `saveNote`, `attemptLog`, `unlockAttempt` and `reflection` all write to localStorage.
- **Problem:** Work does not follow the user between devices or browsers. Clearing storage loses drafts, notes and attempt history. A user can also edit their own attempt log. Strict-mode locks and unlocks are not enforced anywhere.
- **Why it matters:** Users lose work when switching devices or clearing storage. Client-held attempt data cannot support fair scoring.
- **Fix:** Add attempt, draft and note endpoints, and keep localStorage as an offline cache only.
- **Verification:** A draft written in one browser appears in another after sign-in.

### ARCH-003: The mock and real API layers have no shared contract
- **Severity:** Low · **Status:** CR (BUG-011) · **Category:** Architectural
- **Classification:** Architectural
- **Location:** `src/mocks/handlers.js` vs `src/api/adapters.js`.
- **Problem:** The mock responses drifted from the adapter shapes, so mock mode crashes on Run. Nothing catches this kind of drift.
- **Why it matters:** Silent drift makes mock mode, which is used for demos and design review, crash, and nothing catches it.
- **Fix:**
  - Define response schemas with zod (already a dependency) in one module.
  - Parse adapter output with them in development.
  - Add a test that runs every mock handler's output through the same schema.
- **Verification:** Changing a mock response so it no longer matches the schema fails `npm test`.

---

## Finding register

| ID | Severity | Status | Category | Classification | Title |
|---|---|---|---|---|---|
| BUG-001 | High | CR | Functional | Confirmed (runtime) | Solve page keeps the previous problem's code and sends Run/Submit to it after in-app navigation |
| BUG-002 | High | CR | Functional | Confirmed (runtime) | A backend outage signs the user out of the UI |
| BUG-003 | Medium | CR | Functional | Confirmed (runtime) | Checkout always crashes in real mode |
| BUG-004 | Medium | CS | Functional | Confirmed (static) | After choosing "My browser cannot go fullscreen", the first tab switch leaves strict mode stuck in "away" |
| BUG-005 | Medium | CS | Functional | Confirmed (static) | `disabled={false}` re-enables a loading Button, so the action can be submitted twice |
| BUG-006 | Medium | CR | Functional | Confirmed (runtime) | The theme skin is never synced from the server |
| BUG-007 | High | CR | Functional | Confirmed; requires backend verification | Public profiles show the mock "Demo Learner" for every handle in real mode |
| BUG-008 | Medium | CR | Functional | Confirmed (runtime) | A guest's code is lost when Run or Submit sends them to sign in |
| BUG-009 | Medium | CS | Functional | Confirmed (static) | The strict solve page shows false status and has no error handling |
| BUG-010 | Medium | CS | Functional | Confirmed (static); requires backend verification | Setting levels races with other updates |
| BUG-011 | Medium | CR | Functional | Confirmed (runtime) | Run crashes the solve page in mock mode, and a failed submit shows "0 of 0 tests passed" |
| BUG-012 | Medium | CR | Quality | Confirmed (runtime) | Lint fails |
| BUG-013 | Low | CS | Functional | Confirmed (static) | The share card's "Download card" and "Make Instagram clip" buttons do nothing |
| BUG-014 | Low | CS | Functional | Confirmed (static) | "Reset code" has no confirmation |
| BUG-015 | Low | CR | Quality | Confirmed (runtime) | Every page load logs "No HydrateFallback element provided" |
| BUG-016 | Low | CS | Quality | Confirmed (static) | `Tabs` documents uncontrolled use that it does not support |
| BUG-017 | Low | NV | Functional | Requires backend verification | The activity heatmap buckets days in UTC |
| BUG-018 | Low | CS | Quality | Confirmed (static) | Dead code and stray files |
| BUG-019 | Medium | CR | Functional | Confirmed (runtime) | The editor's starting language depends on which request finishes first |
| BUG-020 | Medium | CS | Functional | Confirmed (static) | The assessment claims to auto-save, but answers and the timer live only in memory |
| SEC-001 | Medium | CS | Security | Architectural | The bearer token is stored in localStorage |
| SEC-002 | Medium | CR | Security | Confirmed (runtime) | Monaco is loaded from cdn.jsdelivr.net at runtime without Subresource Integrity |
| SEC-003 | Low | CS | Security | Potential; requires backend verification | GitHub project links are rendered without URL sanitisation |
| SEC-004 | Low | CS | Privacy | Confirmed (static); requires backend changes | The public handle is derived from the email's local part |
| SEC-005 | Low | CS | Security | Potential; requires runtime verification of hosting headers | There is no Content Security Policy, and the current markup prevents a strict one |
| SEC-006 | Low | CR | Security | Confirmed (runtime) | Dependency advisories |
| SEC-007 | Low | CR | Security | Confirmed (runtime) | The mock API ships in the production bundle |
| PERF-001 | High | CR | Performance | Confirmed; requires backend change for the neighbour data | Problem detail, profile and the problems list download the whole problem catalogue |
| PERF-002 | Medium | CR | Performance | Confirmed (runtime) | `me()` costs three requests, and `/daily-problem` is fetched twice |
| PERF-003 | High | CR | Performance | Confirmed (runtime) | The Solve page blocks the main thread for 3 s on a cold load |
| PERF-004 | Medium | CR | Performance | Confirmed (runtime) | The landing page is heavy for a first impression |
| PERF-005 | Medium | CR | Performance | Confirmed (runtime) | The Store loads the fonts for every theme at once |
| PERF-006 | Medium | CS | Performance | Confirmed (static) | The whole Solve page re-renders every second |
| PERF-007 | Medium | CS | Performance | Confirmed (static) | The Today page loads its data in a sequential waterfall |
| PERF-008 | Low | CR | Performance | Confirmed (runtime) | Layout and render jank sources |
| UX-001 | High | CR | Product trust | Confirmed (runtime) | Dry run shows an invented trace and calls it real |
| UX-002 | High | CR | Product trust | Confirmed (runtime) | SQL practice always says "Result sets match" |
| UX-003 | Medium | CR | Product trust | Confirmed (runtime) | Reveal and Revise pages show fabricated personal stats |
| UX-004 | High | CS | Product trust | Confirmed; architectural | Strict mode promises things the system does not do |
| UX-005 | Medium | CR | UX | Confirmed (runtime) | The Ananya button covers the editor and console, and appears where it should not |
| UX-006 | Medium | CR | UX | Confirmed (runtime) | Onboarding looks like the app and its progress indicator is wrong |
| UX-007 | Medium | CS | UX | Confirmed (static) | Returning users land on Sign up, and there is no password reset |
| UX-008 | Medium | CR | UX | Confirmed (runtime) | Run and Submit for guests redirect without warning |
| UX-009 | Low | CR | UX | Design recommendation | Light app after a dark landing |
| UX-010 | Medium | CR | UX | Confirmed; design recommendation | At 1280×720 the editor shows about 12 lines once results are open |
| UX-011 | Low | CS | Product trust | Confirmed (static) | The Privacy page promises a data export that does not exist |
| UX-012 | High | CR | UX | Confirmed (runtime) | The landing hero has no "start" button |
| UX-013 | Medium | CR | UX | Confirmed; design recommendation | The landing page is long, dark and dense, and the main message is buried |
| UX-014 | Medium | CR | UX | Confirmed (runtime) | The sign-up form has avoidable friction and weak trust signals |
| UX-015 | High | CR | Navigation | Confirmed (runtime) | There are two navigation systems, duplicate links, and no account menu |
| UX-016 | High | CR | Navigation | Confirmed (runtime); design recommendation | Too many overlapping learning sections, with duplicate entries |
| UX-017 | Medium | CS | UX | Confirmed (static) | "Next problem" after a solve goes back to the full list |
| UX-018 | Medium | CS | Product trust | Confirmed (static); requires backend verification | The Hints tab is always empty, and "Report a problem" doesn't exist |
| UX-019 | Medium | CS | UX | Confirmed (static) | Leaving the page loses work without a warning |
| UX-020 | Medium | CR | UX | Confirmed (runtime); design recommendation | Company tracks are a cloud of 40 coloured logo bubbles |
| UX-021 | Low | CR | UX | Confirmed (runtime) | Settings puts the destructive action first, and unsaved state is unclear |
| UX-022 | Medium | CR | UX | Confirmed (runtime) | The stat chips in the top bar are unexplained numbers |
| UX-023 | Low | CR | UX | Confirmed (runtime) | Library has empty sections, cut-off text and blank cards |
| UX-024 | Medium | CR | UX | Confirmed (runtime) | Guests see a full editor full of features they can't use |
| UX-025 | High | CR | Product trust | Confirmed (runtime) | Learning pages show hard-coded content that does not match the page |
| UX-026 | Low | CS | Product trust | Confirmed (static); latent in real mode | The strict quick check and the assessment result use fixed content |
| UX-027 | High | CR | UX | Confirmed (runtime) | 9 of the 16 Library topics always say "being written", even when the topic has problems |
| UX-028 | Medium | CR | UX | Confirmed (runtime) | The Today page is overloaded, repeats the top bar, and mislabels its links |
| UX-029 | Medium | CR | Product trust | Confirmed (runtime) | Prep plans are mostly "Not added yet", their counts disagree, and progress lives only in the browser |
| UX-030 | Low | CR | UX | Confirmed (static) | Stat modals end in actions that ignore the user's state |
| UX-031 | Medium | CR | UX | Confirmed (runtime) | The public profile jumps while loading (CLS 0.69) and mixes two layouts |
| UX-032 | Low | CR | UX | Confirmed (runtime) | The ATS resume check accepts only .txt files |
| UX-033 | Low | CS | UX | Confirmed (static) | A result link only works in the browser where the problem was solved |
| UX-034 | Medium | CR | UX | Confirmed (runtime) | Error states show raw technical messages to students |
| UX-035 | Low | CR | Navigation | Confirmed (runtime) | Global search finds only problems, has no suggestions, and disappears below 1280 px |
| UX-036 | Low | CR | UX | Confirmed (runtime) | The company modal hides its main next step below the fold |
| UX-037 | Low | CR | UX | Confirmed (runtime) | The profile page leads with an empty GitHub card, and badges don't say how to earn them |
| UI-001 | Medium | CS | Visual | Design recommendation | Hard-coded glows and coloured gradients break the monochrome system |
| UI-002 | Low | CR | Visual | Design recommendation | Everything is a glass card with a shadow and a pill |
| UI-003 | Low | CS | Visual | Design recommendation | Modal hides its scrollbar |
| UI-004 | Low | CR | Visual | Design recommendation | No rule for when colour is used |
| UI-005 | Low | CR | Visual | Confirmed (runtime) | Missing space under headings and intro text, a wrapping toolbar and mismatched button heights |
| A11Y-001 | High | CR | Accessibility | Confirmed (runtime) | Modals steal focus back while the user is working in them |
| A11Y-002 | Medium | CR | Accessibility | Confirmed (runtime) | Secondary text and code comments fail contrast |
| A11Y-003 | Low | CS | Accessibility | Confirmed (static) | Error toasts are announced politely |
| A11Y-004 | Medium | CR | Accessibility | Confirmed (runtime) | Selected Easy, Medium and Hard pills fail contrast in the light theme |
| ARCH-001 | High | CR | Architecture | Architectural | Real mode still serves mock "preview" content with no label |
| ARCH-002 | Medium | CS | Architecture | Architectural; requires backend verification | Attempts, drafts, notes and unlocks exist only in the browser |
| ARCH-003 | Low | CR | Architecture | Architectural | The mock and real API layers have no shared contract |

## Measurement artifacts (not counted)
- Mock leaderboard order, missing daily points, solved starter code and "no sample tests" all come from mock data.
- Blank or blurred landing sections in full-page captures are scroll-reveal animations that had not triggered.
- The `favicon.ico` 404 was caused by the test driver.
- The small-target counts included screen-reader-only and inline elements.
- The critical `npm audit` items are dev-only (SEC-006 covers them at Low).
- Rankings period and strict filters are mock-only controls in real mode (gated by `USE_MOCKS`); not a bug. The scoring copy is covered by UX-004.
