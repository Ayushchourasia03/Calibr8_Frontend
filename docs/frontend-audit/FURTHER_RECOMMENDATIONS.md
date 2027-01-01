# Further recommendations and fix tracker

Audit date: 2026-12-31 · **Target:** laptop screens, 1280–1920 px.

**Written for:** the frontend developer fixing the findings in this audit.

This file adds what the other five documents do not cover:
- the checks that are still missing;
- three tools that keep the fixes from slipping back;
- a tracker of all 84 findings, at the end, so they can be ticked off one by one.

Do §1 first (the real-data pass), because it confirms or drops several findings before you spend time on them. The rest can run alongside the fixes in IMPROVEMENT_ROADMAP.md.

| Section | What it is | Who | Effort |
|---|---|---|---|
| §1 | Repeat the screenshot pass with real data, on staging | Frontend + backend (staging URL and test account) | 1–2 h once staging exists |
| §2 | Brand-new user pass (day-one experience) | Frontend | 2–3 h |
| §3 | Dark theme pass | Frontend | 1–2 h |
| §4 | Keyboard-only pass on every dialog | Frontend | 2–3 h |
| §5 | One meaning per word: terminology table | Frontend + product owner | 1 h to agree, S to apply |
| §6 | Measure where students drop off | Frontend (+ backend if events are stored there) | M |
| §7 | Re-run the audit screenshots yourself | Frontend | 15 min per run |
| §8 | Fix tracker (all 84 IDs) | Frontend | — |

---

## 1. Repeat the screenshot pass with real data, on staging

**Why:** Every signed-in screenshot in this audit uses mock data. Real mode points at the production database, and the audit never signed in there. These findings are confirmed in the code only, or depend on what the real API returns:

| Finding | What real data will settle |
|---|---|
| UX-001, UX-002, UX-003, ARCH-001, BUG-007 | Which screens still show preview data, and what the user actually sees there |
| UX-027 | The exact backend topic names to put in `CODING_TOPICS[].api` |
| UX-029 | Whether prep plan items such as "Two Sum" match real problems |
| UX-031 | The public profile's layout shift (CLS) and solve counts with a real user |
| UX-033 | A result link opened in a second browser |
| Dry run (§7.2 in UI_UX_AUDIT.md) | Whether coins are really deducted for the preview trace |
| Result drawer (§7.2) | Whether "0 of 0 tests passed" appears after a real Submit |
| Study pages (§7.2) | The three `/study/*` pages, never rendered in the audit |
| BUG-003 | Store "Coin packs" and checkout with the real empty pack list |

**Rules:**
- Use a staging backend with its **own** database. Never point this pass at production.
- Use a test account created for this purpose, not a real student's account.

**Steps:**
1. Build the frontend against staging: set `VITE_API_BASE_URL` to the staging API (and `VITE_BACKEND_URL` if you use the dev-server proxy; see `.env.example`), and set `VITE_USE_MOCKS=false`.
2. Run the two plans in `tools/` against that build (§7). Change `base` in each plan to the staging frontend URL. Replace the mock-session `storage` entry with a real sign-in. Simplest: sign in once in the headless Chrome profile, then drop `storage` from the steps.
3. Compare each real shot with its mock twin in `screenshots/screens/` and `screenshots/screens2/`.
4. For each finding in the table above, update its **Status** line in the audit:
   - `CR (real)` if confirmed;
   - closed, with a note, if real mode is fine.

**Done when:** every row above has a real-mode screenshot and an updated status.

---

## 2. Brand-new user pass (day-one experience)

**Why:** All signed-in screenshots used a seeded demo user: 148 solves, a 12-day streak, 340 coins. A real student on day one has none of that. The first day decides whether they come back, and those screens were never checked one by one.

**Screens to capture**, at 1366×768, with a user who has 0 solves, 0 coins, no streak, no notes and no GitHub:

| Screen | What to check |
|---|---|
| Onboarding → first question | At most 3 clicks from sign-up to the editor (UX-006) |
| Today | Does the "Calibrating" state explain itself? Is the daily question the first thing seen? (UX-028) |
| Top-bar stats and their modals | What "0", "Calibrating" and "0 days" look like, and whether each modal still makes sense (UX-022, UX-030) |
| Problems | Progress ring at 0%; "Up next" for a new user |
| Solve → first Run → first Submit → result | The whole first-solve path, including the Accepted panel and "Next problem" (UX-017) |
| Revise (all 4 tabs) | Empty states: do they say when content will arrive? |
| Profile | Empty rating chart, empty heatmap, all badges locked (UX-037) |
| Rankings | "Solve a problem to join this board": is it clear and encouraging? |
| Store | 0 coins: is "how to earn coins" visible? |
| Tracks → a track | Readiness for a user with no data |

**How:**
- Mock mode: add a "new user" fixture next to the demo user in `src/mocks/`, selected by a flag in the `calibr8.mock-session` localStorage value, so the pass can run without a backend.
- Real mode: a fresh staging account (§1).

**What good looks like:** every empty state does three things:
- says what will appear;
- says how to make it appear;
- links to that action.

Follow the shared empty-state rule in UI_UX_AUDIT.md §8.5. No screen shows a bare "0" or a blank card.

**Done when:** each screen above has a shot in a new `screenshots/new-user/` folder, and each problem found is either fixed or logged as a finding.

---

## 3. Dark theme pass

**Why:** Nearly all app screenshots are in the light theme. Only the landing page was judged dark. A11Y-004 showed the two themes behave differently: the level pills fail contrast in light and pass in dark. The reverse is likely somewhere else. In particular:
- tag and badge colours;
- the difficulty colours;
- code comment colours (A11Y-002);
- the gradient share cards (UI-001).

**Steps:**
1. Switch the theme in Settings → Appearance, or set the theme value the ThemeProvider reads before load. Then run the two screenshot plans again into `screenshots/dark/`.
2. Check every text colour against its background with the DevTools contrast picker or axe. Body text needs at least 4.5:1, large text and icons at least 3:1.
3. Look for elements that disappear on dark: borders, dividers, focus rings, disabled buttons, chart gridlines.

**Done when:** axe reports no colour-contrast violations on Today, Problems, Solve, Rankings, Profile, Store, Settings and every modal, in both themes.

---

## 4. Keyboard-only pass on every dialog

**Why:** The audit ran one controlled focus test (A11Y-001: Solve-page modals pull focus back). It did not check every dialog. Students who code all day use the keyboard heavily, and a dialog that traps or loses focus is a hard stop for them.

**For each of the 26 live dialogs** listed in UI_UX_AUDIT.md §7.3, check:

| Check | Expected |
|---|---|
| Opening | Focus moves into the dialog: the first field, or the primary button if there is no field |
| Tab / Shift+Tab | Focus cycles inside the dialog and never reaches the page behind it |
| Escape | Closes the dialog. Exception: dialogs marked `dismissable={false}` (strict consent, strict state dialogs, quick check, assessment complete), which must clearly say how to continue |
| Closing | Focus returns to the button that opened the dialog |
| Screen reader | The dialog's title is announced (`aria-labelledby`); error states use `role="alert"` (A11Y-003) |
| Visible focus | Every focusable element shows a focus ring that passes 3:1 against its background |

Also check outside dialogs:
- the global search (`/` to focus, arrow keys once UX-035 is done);
- the Solve tabs;
- the Segmented controls (arrow keys should move between options);
- the Problems table rows.

**Done when:** a table with one row per dialog and the six checks above, all passing, is added to this file or to UI_UX_AUDIT.md §6.

---

## 5. One meaning per word: terminology table

**Why:** The app uses several number-words loosely. Score and rating appear side by side (UX-022). "Score history" opens a rating chart (UX-030). "Verified" and "strict share" describe something the server does not track (UX-004). Students can't trust numbers whose names shift between screens.

**Proposed meanings**, taken from what the app's own Rankings and Store pages say. The product owner should confirm these, then apply them everywhere:

| Term | Meaning | Where it appears | Never use it for |
|---|---|---|---|
| **Score** | Points earned from first solves (Easy 10, Medium 25, Hard 50). Decides leaderboard order. Never spent. | Top bar, Rankings, Store header, Profile | Skill level; anything bought |
| **Points (pts)** | The score a single problem is worth, or what a submission earned ("+25 pts") | Problem header, Problems list, result drawer, hint costs | The running total (that is Score) |
| **Rating** | Skill estimate per topic and overall. Rises when you solve at the right level. Sets your tier. | Profile, Level details, Rankings, Track targets | Leaderboard order |
| **Tier** | Band of rating: Seed, Sprout, Spark, Flame, Nova, Pulsar, Zenith, each with 3 steps | Top bar, Rankings, Profile | Result tiers (below) |
| **Tier 1 / 2 / 3 (result)** | How far a submission got: brute force, better, optimal | Result drawer, Submissions tab, Revise | Rank tiers. Consider renaming to "Level 1/2/3 tests" or "Brute / Better / Optimal" so it never clashes with rank tiers |
| **Coins** | Earned by daily login and the daily question; spent on themes, avatars and dry runs; never affects score | Top bar, Store, strict unlock | Score |
| **Level (Easy / Medium / Hard)** | The difficulty you chose for a topic | Your levels modal, onboarding, Level details | Problem difficulty, if the two can differ; label one "Your level" |
| **Health (Good / Getting better / Weak / Not started)** | Summary of a topic's rating | Level details, Revise weakness tab | — |
| **Streak** | Consecutive days with the daily question done | Top bar, Today, Profile | — |
| **Readiness** | Track-specific % mix of ratings and coverage | Track page | Anything shown before it is computed from real data (UX-003) |
| **Verified / Strict** | A solve made in strict mode, **once the server enforces it** (UX-004) | Profile, Rankings, Problems list | Anything until the backend records the mode |

**Apply it:**
1. Add this table, as confirmed, to UI_UX_AUDIT.md §8 as the copy rule.
2. Search the source for each term (`grep -rn "Score\|score" src/features src/components`, and so on), and fix labels that use the wrong word.
3. Every number in the top bar and on cards gets its word next to it (UX-022).

**Done when:** each term in the table means the same thing on every screen where it appears.

---

## 6. Measure where students drop off

**Why:** The ranked "reasons a student quits" in UI_UX_AUDIT.md §2 are judgement from the audit, not data. Without measurement, the team can't tell whether a fix worked or which problem costs the most students.

**Events to send**, about 10. Each sends only an anonymous user id, a timestamp, the page and the listed properties:

| Event | When | Properties | Where to fire |
|---|---|---|---|
| `signup_started` | Sign-up form first focused | method (email / google / github) | `features/auth/AuthPage.jsx` |
| `signup_completed` | Account created | method | Auth success handler |
| `onboarding_completed` | "Get my first question" pressed | levels chosen (counts only) | `features/auth/OnboardingPage.jsx` |
| `first_editor_open` | Solve page shown for the first time for this user | problem slug, seconds since sign-up | `features/attempts/SolvePage.jsx` |
| `run_clicked` | Run pressed | problem slug, language, guest (yes/no) | SolvePage `doRun` |
| `submit_result` | Submit returns | problem slug, verdict, result tier | SolvePage `doSubmit` |
| `daily_done` | Daily question solved | streak length | Daily solve handler |
| `guest_gate_shown` | Guest hits the sign-in gate | from (run / submit / other) | Sign-in gate (UX-008) |
| `error_screen_shown` | `ErrorState` or the route error page renders | error code, page (no message text) | `components/ui/Feedback.jsx`, route error element |
| `logout` | Log out pressed | — | Settings / account menu |

**Rules:**
- **No personal data.** No email, name, college, code or free text in any event.
- Update the Privacy page to say what is measured (UX-011).
- **Prefer your own backend endpoint** (`POST /events`, batched, sent with `navigator.sendBeacon` on page hide) over a third-party script. A third-party script would need CSP changes (SEC-005) and adds JavaScript to every page (PERF rules in UI_UX_AUDIT.md §7.0).
- Send events after the page is interactive; never block a click on an event call.

**Funnels to watch** once events flow:
1. `signup_started` → `signup_completed` → `onboarding_completed` → `first_editor_open` → first `submit_result` with Accepted.
2. Guests: `run_clicked` (guest) → `guest_gate_shown` → `signup_completed`.
3. Returning users: `daily_done` on consecutive days.

**Done when:** the three funnels can be read for the last 7 days, and each P0 fix in the roadmap names the funnel step it should improve.

---

## 7. Re-run the audit screenshots yourself

**Why:** UI_UX_AUDIT.md §7.0 asks you to re-check screens and performance after each step. The exact tool and plans the audit used are now in `tools/`, so you can produce before-and-after shots that line up with the audit's own.

**Files** (audit evidence, not app code):

| File | What it does |
|---|---|
| `tools/cdp.mjs` | A small Chrome DevTools Protocol driver (Node 22, no dependencies). For each step it sets storage, opens a URL at a given size, runs clicks or scripts, takes a screenshot and records CLS, LCP, long tasks, console errors and network size into `results.json`. |
| `tools/plan-screens.json` | The 48-shot plan behind `screenshots/screens/` (pages and modals at 1366×768) |
| `tools/plan-screens2.json` | The 16-shot plan behind `screenshots/screens2/` (topic pages, Revise and Store tabs, Settings, results drawer, Study) |

**Run it** (mock mode, from `frontend/`):

```sh
# 1. Build and serve the mock-mode app
VITE_USE_MOCKS=true npx vite build --outDir dist-mock
npx vite preview --outDir dist-mock --port 4199 --strictPort

# 2. In a second terminal, start headless Chrome with DevTools on port 9333
#    (use the path to chrome on your machine)
chrome --headless=new --remote-debugging-port=9333 --user-data-dir=.chrome-audit --no-first-run about:blank

# 3. Run a plan into a new folder
node docs/frontend-audit/tools/cdp.mjs docs/frontend-audit/tools/plan-screens.json docs/frontend-audit/screenshots/after-step-1
```

**Plan format** (one object per step):
- `name`, `url`, `w`, `h`, `wait` (ms), `full` (full-page shot);
- `storage` (localStorage to set first) and `session` (sessionStorage pairs);
- `actions`: a list of `{ "click": "<button text>" }` or `{ "eval": "<js>" }`;
- `throttle` / `cpu` for slow-network and slow-CPU runs.

**Notes:**
- Add `dist-mock/` and `.chrome-audit/` to `.gitignore`.
- The mock session key is `calibr8.mock-session`. The intro animation is skipped with sessionStorage `calibr8:intro-seen=1`; both are already set in the plans.
- `results.json` holds the CLS and LCP per screen. Compare it with the audit's numbers in PERFORMANCE_AUDIT.md and `screenshots/screens*/results.json`.
- Optional later step: run the plans in CI on every pull request and fail on CLS above 0.1 or a new console error.

---

## 8. Fix tracker

Every finding in the audit, in one list. Copy it into your issue tracker, or edit the **Owner** and **Status** columns here.

- **Priority** comes from IMPROVEMENT_ROADMAP.md (P0 = fix before inviting more users).
- **Doc** says where the full write-up (problem, fix, verification) lives:
  - **B:** BUGS_AND_FUNCTIONAL_ISSUES.md
  - **S:** SECURITY_AUDIT.md
  - **P:** PERFORMANCE_AUDIT.md
  - **U:** UI_UX_AUDIT.md
  - **M:** MASTER_AUDIT_REPORT.md
- **Status values:** To do · In progress · In review · Done · Won't fix (with a reason).

Mark a finding **Done** only when its **Verification** step in its own document passes.

| Priority | ID | Severity | Doc | Title | Owner | Status |
|---|---|---|---|---|---|---|
| P0 | BUG-001 | High | B | Solve page keeps the previous problem's code and sends Run/Submit to it after in-app navigation |  | Done |
| P0 | BUG-002 | High | B | A backend outage signs the user out of the UI |  | Done |
| P0 | BUG-007 | High | B | Public profiles show the mock "Demo Learner" for every handle in real mode |  | Done |
| P0 | UX-001 | High | U | Dry run shows an invented trace and calls it real |  | Done |
| P0 | UX-002 | High | U | SQL practice always says "Result sets match" |  | Done |
| P0 | UX-004 | High | U | Strict mode promises things the system does not do |  | Won't fix (owner keeps the 1.5× points and verified badge; server-side enforcement is planned in the backend) |
| P0 | UX-012 | High | U | The landing hero has no "start" button |  | Done |
| P0 | UX-025 | High | U | Learning pages show hard-coded content that does not match the page |  | Done |
| P0 | UX-027 | High | U | 9 of the 16 Library topics always say "being written", even when the topic has problems |  | Done |
| P0 | A11Y-001 | High | U | Modals steal focus back while the user is working in them |  | Done |
| P0 | ARCH-001 | High | M | Real mode still serves mock "preview" content with no label |  | Done (preview content kept and labelled, by owner decision; no mock code in the production build) |
| P0 | BUG-008 | Medium | B | A guest's code is lost when Run or Submit sends them to sign in |  | Done |
| P0 | BUG-012 | Medium | B | Lint fails |  | Done |
| P0 | BUG-019 | Medium | B | The editor's starting language depends on which request finishes first |  | Done |
| P0 | UX-003 | Medium | U | Reveal and Revise pages show fabricated personal stats |  | Done |
| P0 | UX-008 | Medium | U | Run and Submit for guests redirect without warning |  | Done |
| P0 | UX-017 | Medium | U | "Next problem" after a solve goes back to the full list |  | Done |
| P0 | UX-018 | Medium | U | The Hints tab is always empty, and "Report a problem" doesn't exist |  | Done (three free hints per pattern, and "Report a problem"; reports need the migration) |
| P0 | UX-019 | Medium | U | Leaving the page loses work without a warning |  | Done |
| P0 | UX-024 | Medium | U | Guests see a full editor full of features they can't use |  | Done |
| P1 | PERF-001 | High | P | Problem detail, profile and the problems list download the whole problem catalogue |  | Done (only Library, topic, algorithm and Prepare pages read the full list, because they match problems by tag) |
| P1 | PERF-003 | High | P | The Solve page blocks the main thread for 3 s on a cold load |  | In progress (throttled blocking time 3.1 s → 1.2 s cold, 0.9 s from a problem list; target 1 s. The rest is the Monaco editor itself) |
| P1 | UX-015 | High | U | There are two navigation systems, duplicate links, and no account menu |  | Done |
| P1 | UX-016 | High | U | Too many overlapping learning sections, with duplicate entries |  | Done (purpose lines, no duplicate plans, Store in the account menu; Companies stays in the navigation) |
| P1 | BUG-003 | Medium | B | Checkout always crashes in real mode |  | Done |
| P1 | BUG-004 | Medium | B | After choosing "My browser cannot go fullscreen", the first tab switch leaves strict mode stuck in "away" |  | Done |
| P1 | BUG-005 | Medium | B | `disabled={false}` re-enables a loading Button, so the action can be submitted twice |  | Done |
| P1 | BUG-006 | Medium | B | The theme skin is never synced from the server |  | Done |
| P1 | BUG-009 | Medium | B | The strict solve page shows false status and has no error handling |  | Done |
| P1 | BUG-010 | Medium | B | Setting levels races with other updates |  | Done |
| P1 | BUG-020 | Medium | B | The assessment claims to auto-save, but answers and the timer live only in memory |  | Done |
| P1 | SEC-002 | Medium | S | Monaco is loaded from cdn.jsdelivr.net at runtime without Subresource Integrity |  | Done |
| P1 | PERF-002 | Medium | P | `me()` costs three requests, and `/daily-problem` is fetched twice |  | Done |
| P1 | PERF-006 | Medium | P | The whole Solve page re-renders every second |  | Done (checked in code: only the timer holds the ticking state) |
| P1 | UX-005 | Medium | U | The Ananya button covers the editor and console, and appears where it should not |  | Done |
| P1 | UX-006 | Medium | U | Onboarding looks like the app and its progress indicator is wrong |  | Done |
| P1 | UX-007 | Medium | U | Returning users land on Sign up, and there is no password reset |  | Done in code (reset by email; needs the backend branch `feat/frontend-audit-backend` and its migration on the live database, plus an email provider key) |
| P1 | UX-010 | Medium | U | At 1280×720 the editor shows about 12 lines once results are open |  | Done (20 lines at 1280×720 with results open) |
| P1 | UX-014 | Medium | U | The sign-up form has avoidable friction and weak trust signals |  | Done (name optional; the terms checkbox stays until someone confirms it is not legally needed) |
| P1 | UX-020 | Medium | U | Company tracks are a cloud of 40 coloured logo bubbles |  | Won't fix (owner wants real company logos in colour) |
| P1 | UX-022 | Medium | U | The stat chips in the top bar are unexplained numbers |  | Done |
| P1 | UX-028 | Medium | U | The Today page is overloaded, repeats the top bar, and mislabels its links |  | Done (question and start button above the fold; 2 screens tall at 1366×768; no number twice) |
| P1 | UX-029 | Medium | U | Prep plans are mostly "Not added yet", their counts disagree, and progress lives only in the browser |  | Done in code (ticks follow the account and merge across devices; needs the backend branch `feat/frontend-audit-backend` and its migration on the live database) |
| P1 | UX-031 | Medium | U | The public profile jumps while loading (CLS 0.69) and mixes two layouts |  | Done |
| P1 | UX-034 | Medium | U | Error states show raw technical messages to students |  | Done |
| P1 | A11Y-002 | Medium | U | Secondary text and code comments fail contrast |  | Done |
| P1 | A11Y-004 | Medium | U | Selected Easy, Medium and Hard pills fail contrast in the light theme |  | Done |
| P1 | ARCH-002 | Medium | M | Attempts, drafts, notes and unlocks exist only in the browser |  | Done in code (notes, drafts, lessons and consent sync; submissions come from the server. Strict unlocks are not built; needs the backend branch `feat/frontend-audit-backend` and its migration on the live database) |
| P2 | BUG-011 | Medium | B | Run crashes the solve page in mock mode, and a failed submit shows "0 of 0 tests passed" |  | Done |
| P2 | SEC-001 | Medium | S | The bearer token is stored in localStorage |  | Done in code (HttpOnly cookie with a header check against CSRF; falls back to the old token until the backend branch is deployed) |
| P2 | PERF-004 | Medium | P | The landing page is heavy for a first impression |  | Won't fix (owner wants the landing intro and animations kept) |
| P2 | PERF-005 | Medium | P | The Store loads the fonts for every theme at once |  | Done |
| P2 | PERF-007 | Medium | P | The Today page loads its data in a sequential waterfall |  | Done |
| P2 | UX-013 | Medium | U | The landing page is long, dark and dense, and the main message is buried |  | Won't fix (owner wants the landing intro and animations kept) |
| P2 | UI-001 | Medium | U | Hard-coded glows and coloured gradients break the monochrome system |  | Done |
| P2 | SEC-005 | Low | S | There is no Content Security Policy, and the current markup prevents a strict one |  | Done (the host must still send frame-ancestors, see README) |
| P2 | SEC-007 | Low | S | The mock API ships in the production bundle |  | Done |
| P2 | UI-002 | Low | U | Everything is a glass card with a shadow and a pill |  | Done |
| P2 | UI-003 | Low | U | Modal hides its scrollbar |  | Done |
| P2 | ARCH-003 | Low | M | The mock and real API layers have no shared contract |  | Done |
| P3 | BUG-013 | Low | B | The share card's "Download card" and "Make Instagram clip" buttons do nothing |  | Done (the card downloads; the Instagram clip is kept as "coming soon" by owner decision) |
| P3 | BUG-014 | Low | B | "Reset code" has no confirmation |  | Done |
| P3 | BUG-015 | Low | B | Every page load logs "No HydrateFallback element provided" |  | Done |
| P3 | BUG-016 | Low | B | `Tabs` documents uncontrolled use that it does not support |  | Done |
| P3 | BUG-017 | Low | B | The activity heatmap buckets days in UTC |  | Done (the server groups by India date; live once the backend branch is deployed) |
| P3 | BUG-018 | Low | B | Dead code and stray files |  | Done |
| P3 | SEC-003 | Low | S | GitHub project links are rendered without URL sanitisation |  | Done |
| P3 | SEC-004 | Low | S | The public handle is derived from the email's local part |  | Done (handle is the first name plus the end of the account id) |
| P3 | SEC-006 | Low | S | Dependency advisories |  | Done |
| P3 | PERF-008 | Low | P | Layout and render jank sources |  | Done |
| P3 | UX-009 | Low | U | Light app after a dark landing |  | Done (one default everywhere: light, by owner decision) |
| P3 | UX-011 | Low | U | The Privacy page promises a data export that does not exist |  | Done ("Download my data" in Settings; live once the backend branch is deployed and migrated) |
| P3 | UX-021 | Low | U | Settings puts the destructive action first, and unsaved state is unclear |  | Done |
| P3 | UX-023 | Low | U | Library has empty sections, cut-off text and blank cards |  | Done |
| P3 | UX-026 | Low | U | The strict quick check and the assessment result use fixed content |  | Done |
| P3 | UX-030 | Low | U | Stat modals end in actions that ignore the user's state |  | Done |
| P3 | UX-032 | Low | U | The ATS resume check accepts only .txt files |  | Done |
| P3 | UX-033 | Low | U | A result link only works in the browser where the problem was solved |  | Done |
| P3 | UX-035 | Low | U | Global search finds only problems, has no suggestions, and disappears below 1280 px |  | Done |
| P3 | UX-036 | Low | U | The company modal hides its main next step below the fold |  | Done |
| P3 | UX-037 | Low | U | The profile page leads with an empty GitHub card, and badges don't say how to earn them |  | In review (real-account check still needed) |
| P3 | UI-004 | Low | U | No rule for when colour is used |  | Won't fix (owner wants real company logos in colour) |
| P3 | UI-005 | Low | U | Missing space under headings and intro text, a wrapping toolbar and mismatched button heights |  | Done |
| P3 | A11Y-003 | Low | U | Error toasts are announced politely |  | In review (alert region is in place; not heard with a screen reader) |
**Totals:** 84 findings: P0 20, P1 28, P2 12, P3 24.

**Status on 2027-01-01:** Done 76 (7 of them go live with the backend branch) · Won't fix 5 · In progress 1 · To do 0 · In review 2.
