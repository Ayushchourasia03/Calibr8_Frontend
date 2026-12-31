# Bugs and functional issues

Audit date: 2026-12-31 · Scope: `frontend/` at `main` (clean tree) · Target: laptop screens (1280–1920 px)

**Status labels.** Each finding carries one:
- **CR**: confirmed at runtime in headless Chrome.
- **CS**: confirmed by reading the code.
- **NV**: needs runtime or backend verification.

**Environment labels.**
- **Real mode** means a production build with `VITE_USE_MOCKS=false`. The API was stubbed at the network layer through Chrome DevTools Protocol `Fetch`, because the backend points at the production database and was deliberately not started.
- **Mock mode** means a production build with `VITE_USE_MOCKS=true`.

Screenshots are in `screenshots/` (mock pass 1), `screenshots/mock2/` (mock pass 2) and `screenshots/real/` (stubbed real mode).

## Check results

| Check | Command | Result |
|---|---|---|
| Lint | `npx eslint .` | **Failed**: 1 error (`src/mocks/handlers.js:98`, no-empty-pattern), 32 warnings |
| Unit tests | `npx vitest run` | Passed: 13 files, 36 tests |
| Build | `npx vite build` | Passed. Zod emits PURE-annotation warnings |
| Dependency audit | `npm audit` | 7 advisories (2 critical, 3 high, 2 moderate). All in dev tooling or transitive dependencies; see SEC-006 |

The tests cover helpers and a few components. None of them covers the solve flow, the guards, the session renewal race or checkout, which is where the runtime bugs below were found.

---

### BUG-001: Solve page keeps the previous problem's code and sends Run/Submit to it after in-app navigation
- **Severity:** High · **Status:** CR (real mode, `screenshots/real/R05*`)
- **Classification:** Confirmed (runtime)
- **Location:**
  - [SolvePage.jsx:24](../../src/features/attempts/SolvePage.jsx#L24): `useAttempt` holds `attemptId` in `useState` and never resets it.
  - [SolvePage.jsx:117-122](../../src/features/attempts/SolvePage.jsx#L117-L122): the language and code effect only runs while `lang` is null.
- **Problem:** On `/solve/two-sum`, the Ananya widget's "Open problem" moved to `/solve/valid-parens`. React Router reuses the same `SolvePage` instance. The heading changed to "2. Valid Parentheses", but the editor still held the Two Sum starter code. Run then POSTed to `/api/problems/two-sum/run`.
- **Why it matters:** The user sees one problem and is judged against another. A wrong verdict on Submit could also record a solve against the wrong problem.
- **Fix:** Pick one:
  - Key the page by problem, e.g. `<SolvePage key={problemId} />` through a small wrapper route element.
  - Or reset `attemptId`, `lang` and `code` when `problemId` changes.
- **Verification:** Navigate from `/solve/a` to `/solve/b` in the app. The editor shows b's starter code or draft, and Run hits `/problems/b/run`. Add a router test for this.

### BUG-002: A backend outage signs the user out of the UI
- **Severity:** High · **Status:** CR (real mode, `R06`)
- **Classification:** Confirmed (runtime)
- **Location:**
  - [guards.jsx:23-26](../../src/app/guards.jsx#L23-L26): `if (!me) return <Navigate to={signInPath(loc)} />`.
  - `useMe` in [hooks.js](../../src/api/hooks.js): `data` is undefined on any error.
- **Problem:** With a valid token, `/auth/me` returning 503 led to retries and then a redirect to `/auth?next=%2Ftoday`. Every `me` attempt also fires `/users/me` and `/daily-problem` (see PERF-002).
- **Why it matters:** A short outage or deploy looks like a forced log-out. Users then try to sign in again during the outage.
- **Fix:** Redirect only when `useMe` resolved to "guest", meaning a 401 response or no token. On other errors, render an "Can't reach Calibr8 — retry" state and keep the user on the page.
- **Verification:** Stub `/auth/me` with a 503 and a valid token. The page shows a retry state and the URL does not change.

### BUG-003: Checkout always crashes in real mode
- **Severity:** Medium · **Status:** CR (real mode, `R07`) and CS
- **Classification:** Confirmed (runtime)
- **Location:**
  - [CheckoutPage.jsx:27](../../src/features/store/CheckoutPage.jsx#L27), [:55](../../src/features/store/CheckoutPage.jsx#L55), [:61](../../src/features/store/CheckoutPage.jsx#L61).
  - `store()` in [endpoints.js](../../src/api/endpoints.js) (around line 270) always returns `coinPacks: []` in real mode.
- **Problem:**
  - Line 27 looks up the pack from `?pack=` and falls back to the `best` pack.
  - When the list is empty (always, in real mode), or has no `best` entry, `pack` is `undefined`.
  - Reading `pack.inr` then throws `TypeError: Cannot read properties of undefined (reading 'inr')`, and the route error page renders.
  - In real mode the Store hides the Coin packs tab, which also holds the "Purchase history and receipts" link ([StorePage.jsx:202](../../src/features/store/StorePage.jsx#L202)). So the page is only reached through a direct URL or bookmark, including `/store/checkout#history`.
- **Why it matters:** It is the payment and receipts page. Once coin packs ship it is the first thing users hit, and right now it fails with a crash screen instead of an empty state.
- **Fix:** When there is no pack, render a "No coin packs available" empty state, and still show the purchase history.
- **Verification:** In real mode, `/store/checkout` and `/store/checkout#history` render without a route error.

### BUG-004: After choosing "My browser cannot go fullscreen", the first tab switch leaves strict mode stuck in "away"
- **Severity:** Medium · **Status:** CS
- **Classification:** Confirmed (static)
- **Location:**
  - [StrictSolvePage.jsx:160](../../src/features/strict-mode/StrictSolvePage.jsx#L160): the fallback dispatches `ENTER_FULLSCREEN` without fullscreen.
  - [useStrictGuard.js:26](../../src/features/strict-mode/useStrictGuard.js#L26): `back()` dispatches `RETURN` only when `document.fullscreenElement` is set.
  - [guard.js](../../src/features/strict-mode/guard.js): the `RETURN` case.
- **Problem:**
  - **The normal path works.** Pressing Esc gives AWAY, and re-entering fullscreen dispatches `ENTER_FULLSCREEN`, which the reducer turns into `RETURN`.
  - **The fallback path breaks:**
    1. The fallback makes the phase ACTIVE without fullscreen.
    2. The first blur or tab switch dispatches `LEAVE`, and the phase becomes AWAY.
    3. Coming back never dispatches `RETURN`, because `fullscreenElement` is null.
  - **The result:**
    - The warning banner "You left the question N s ago" ([:119](../../src/features/strict-mode/StrictSolvePage.jsx#L119)) keeps counting up for the rest of the attempt.
    - Because locks are only applied inside `RETURN`, the "away twice locks the question" rule can never fire.
    - Editing and Submit still work.
- **Why it matters:** Users on this accessibility or compatibility path see a permanent false warning. The same path also quietly turns off the anti-cheat lock, so it works as a bypass.
- **Fix:** Store `fullscreenWaived` in guard state. In `back()`, require fullscreen only when it was not waived.
- **Verification:**
  - Unit-test the reducer with ENTER_FULLSCREEN (waived) → LEAVE → RETURN; the phase resumes.
  - In Chrome, choose the fallback, switch tabs, come back, and confirm the banner clears.

### BUG-005: `disabled={false}` re-enables a loading Button, so the action can be submitted twice
- **Severity:** Medium · **Status:** CS
- **Classification:** Confirmed (static)
- **Location:** [Button.jsx:33](../../src/components/ui/Button.jsx#L33): `disabled={loading || rest.disabled}` comes before `{...rest}`, so an explicit `disabled` prop wins.
- **Problem:** Callers that pass `disabled={someFlag}` together with `loading` get a clickable button while loading. Affected: onboarding finish, account "Delete forever", both Settings save buttons, VideoPage and ResultPage.
- **Why it matters:** Double submits on account deletion, onboarding and settings cause duplicate requests and confusing errors.
- **Fix:** Spread `rest` first, then set `disabled={loading || rest.disabled}`.
- **Verification:** Test that `<Button loading disabled={false}>` renders a `disabled` button.

### BUG-006: The theme skin is never synced from the server
- **Severity:** Medium · **Status:** CR (real mode, `R08`)
- **Classification:** Confirmed (runtime)
- **Location:** [ThemeProvider.jsx](../../src/theme/ThemeProvider.jsx) reads the skin only from localStorage. The `applied` value from the store/user response is ignored.
- **Problem:** The server reported `frost` as applied, but `<html data-skin>` stayed `default`. A skin bought on another device or browser never shows.
- **Why it matters:** A paid cosmetic that does not follow the user feels lost, and it erodes trust in the coin economy.
- **Fix:** When `me` or the store response loads, apply the server value if it differs from local storage.
- **Verification:** Stub `applied: "frost"` with empty storage. `data-skin="frost"` is set after load.

### BUG-007: Public profiles show the mock "Demo Learner" for every handle in real mode
- **Severity:** High · **Status:** CR (real mode, `R09`) and CS
- **Classification:** Confirmed; requires backend verification
- **Location:** `profile(handle)` in [endpoints.js](../../src/api/endpoints.js) sends any handle other than `me` to `preview()` (mock data). The GitHub projects call then goes to the mock ID `u_1`.
- **Problem:** `/u/test-user` renders "Demo Learner · Sample Institute of Technology", with a rating of 1,184 and 148 solves.
- **Why it matters:** Users share these links with recruiters, and every link shows the same fake person.
- **Fix:** Wire this to the backend's public profile endpoint (requires backend verification that one exists). Until then, show "Public profiles are coming soon".
- **Verification:** Two different handles render two different users, or an honest placeholder.

### BUG-008: A guest's code is lost when Run or Submit sends them to sign in
- **Severity:** Medium · **Status:** The redirect is CR (real mode, `R11`). The code loss is CS: sign-in was not run, to avoid touching production.
- **Classification:** Confirmed (runtime)
- **Location:** [SolvePage.jsx:129](../../src/features/attempts/SolvePage.jsx#L129): draft autosave requires an `attemptId`, and guests never get one ([:27](../../src/features/attempts/SolvePage.jsx#L27)).
- **Problem:** A guest writes code and presses Run, and is redirected to `/auth?next=…` (the sign-up tab). Nothing saves their code beforehand, so after signing in the editor shows the starter again. Meanwhile the toolbar shows "Draft autosaves" to guests ([:238](../../src/features/attempts/SolvePage.jsx#L238)).
- **Why it matters:** This is the first moment of intent for a new user, and the product throws their work away.
- **Fix:** Save guest drafts in localStorage under the problem slug, restore them after sign-in, and hide "Draft autosaves" for guests.
- **Verification:** As a guest, type code, press Run, sign in, and confirm the code is restored.

### BUG-009: The strict solve page shows false status and has no error handling
- **Severity:** Medium · **Status:** CS
- **Classification:** Confirmed (static)
- **Location:** [StrictSolvePage.jsx](../../src/features/strict-mode/StrictSolvePage.jsx)

  | Line | Problem |
  |---|---|
  | [:73](../../src/features/strict-mode/StrictSolvePage.jsx#L73) | Language is hard-coded to `'Python3'`, ignoring the preferred language |
  | [:129](../../src/features/strict-mode/StrictSolvePage.jsx#L129) | Offers all `LANGUAGES`, not the problem's supported set |
  | [:99](../../src/features/strict-mode/StrictSolvePage.jsx#L99) | "Connected" is always green (the heartbeat is a client no-op) |
  | [:131](../../src/features/strict-mode/StrictSolvePage.jsx#L131) | Shows "Draft autosaves", but strict mode never saves drafts |
  | [:180](../../src/features/strict-mode/StrictSolvePage.jsx#L180) | Says "Your draft is saved", which is also false |
  | — | `doSubmit` has no try/catch, so a failed submit gives no feedback |

- **Why it matters:** False "saved" and "connected" signals make users trust protection they do not have. A silent submit failure looks like a frozen exam.
- **Fix:**
  - Reuse the relaxed page's language selection and draft logic.
  - Remove the heartbeat indicator, or wire it to a real endpoint.
  - Catch submit errors and show a toast.
- **Verification:** Stub a failing `/submit`: an error is shown. Reload mid-attempt: the code is restored, or the "saved" copy is gone.

### BUG-010: Setting levels races with other updates
- **Severity:** Medium · **Status:** CS
- **Classification:** Confirmed (static); requires backend verification
- **Location:** `setLevel` in [endpoints.js](../../src/api/endpoints.js) (around line 133) reads the current preferences, merges, and writes back. `useSetLevel` in [hooks.js](../../src/api/hooks.js) updates optimistically.
- **Problem:** Two quick level changes, or a change in two tabs, can overwrite each other.
- **Why it matters:** Level choices drive which problems are recommended, so a lost update quietly changes the user's practice plan.
- **Fix:** Send only the changed field, if the backend accepts partial updates (requires backend verification), or serialize the mutations.
- **Verification:** Fire two level changes back to back. Both persist.

### BUG-011: Run crashes the solve page in mock mode, and a failed submit shows "0 of 0 tests passed"
- **Severity:** Medium (mock/demo mode only) · **Status:** CR (mock mode, `mock2/M02`, `mock2/M03`)
- **Classification:** Confirmed (runtime)
- **Location:**
  - [mocks/handlers.js:97](../../src/mocks/handlers.js#L97) returns the old run shape, with no `cases`.
  - [ResultDrawer.jsx:116](../../src/features/attempts/ResultDrawer.jsx#L116) calls `data.cases.findIndex(...)`.
  - [ResultDrawer.jsx:152](../../src/features/attempts/ResultDrawer.jsx#L152) renders `passedCount ?? 0` / `totalCount ?? 0`.
- **Problem:** Run throws `Cannot read properties of undefined (reading 'findIndex')`. Submit shows "0 of 0 tests passed" next to two green tier bars. Real mode is fine, because `toRunResult` always returns `cases`.
- **Why it matters:** Mock mode is used for demos and design review. It also shows that the two API layers drift apart with no shared contract (ARCH-003).
- **Fix:** Update the mock handlers to the adapter shapes. Make `RunResult` treat a missing `cases` as `[]`.
- **Verification:** In mock mode, Run shows sample case results and Submit shows real counts.

### BUG-012: Lint fails
- **Severity:** Medium · **Status:** CR
- **Classification:** Confirmed (runtime)
- **Location:** [mocks/handlers.js:98](../../src/mocks/handlers.js#L98) (no-empty-pattern), plus 32 warnings, mostly unused `I` arguments and react-refresh only-export-components. Separately, 4 inline `eslint-disable-line react-hooks/exhaustive-deps` comments hide dependency problems: OAuthReturn.jsx:113, DryRunPage.jsx:116, ResultDrawer.jsx:118 and SolvePage.jsx:122.
- **Why it matters:** `npm run lint` cannot be used as a gate; the repo has no CI configuration. The disabled dependency check at SolvePage.jsx:122 is exactly where BUG-001 and BUG-019 live.
- **Fix:** Fix the error, clean up the warnings, review each disabled dependency check, and add a CI step that runs `eslint --max-warnings 0`.
- **Verification:** `npx eslint . --max-warnings 0` exits 0.

### BUG-013: The share card's "Download card" and "Make Instagram clip" buttons do nothing
- **Severity:** Low · **Status:** CS
- **Classification:** Confirmed (static)
- **Location:** [ProfilePage.jsx:74](../../src/features/social/ProfilePage.jsx#L74), [:76](../../src/features/social/ProfilePage.jsx#L76). Neither button has an `onClick`.
- **Why it matters:** Buttons that do nothing read as broken, on the page users share with others.
- **Fix:** Implement them, or hide them until they work.
- **Verification:** Clicking each button produces a file, or the buttons are gone.

### BUG-014: "Reset code" has no confirmation
- **Severity:** Low · **Status:** CS
- **Classification:** Confirmed (static)
- **Location:** [SolvePage.jsx](../../src/features/attempts/SolvePage.jsx) (the reset icon in the editor toolbar, around line 241)
- **Problem:** One click on an unlabeled icon replaces all of the user's code with the starter.
- **Why it matters:** One misclick on an unlabeled icon wipes a long solution.
- **Fix:** Confirm first, or offer an Undo toast that restores the previous code.
- **Verification:** After Reset, the code can be recovered.

### BUG-015: Every page load logs "No HydrateFallback element provided"
- **Severity:** Low · **Status:** CR (all runs)
- **Classification:** Confirmed (runtime)
- **Location:** [router.jsx](../../src/app/router.jsx). Lazy routes are used with no `HydrateFallback`.
- **Why it matters:** Console noise on every load hides real warnings, and a blank screen shows while lazy routes hydrate.
- **Fix:** Add a `HydrateFallback` to the root route that reuses the existing "Calibrating…" loader.
- **Verification:** The console is clean on a cold load.

### BUG-016: `Tabs` documents uncontrolled use that it does not support
- **Severity:** Low · **Status:** CS
- **Classification:** Confirmed (static)
- **Location:** [Tabs.jsx](../../src/components/ui/Tabs.jsx)
- **Why it matters:** The next developer who relies on the documented behaviour gets a tab bar that cannot switch.
- **Fix:** Add internal state when `value` is undefined, or remove the claim from the comment.
- **Verification:** `<Tabs tabs={…} />` without `value` switches tabs.

### BUG-017: The activity heatmap buckets days in UTC
- **Severity:** Low · **Status:** NV
- **Classification:** Requires backend verification
- **Location:** heatmap mapping in [adapters.js](../../src/api/adapters.js)
- **Problem:** For users in India (UTC+5:30), a solve before 05:30 local time is counted on the previous day. That can break the streak they see.
- **Why it matters:** The streak is the main retention mechanic. Showing a solve on the wrong day makes users think it broke.
- **Fix:** Bucket days by the user's local date, or by the backend's day boundary, whichever the streak logic uses (requires backend verification).
- **Verification:** A solve at 01:00 IST appears on the correct local day in the heatmap.

### BUG-018: Dead code and stray files
- **Severity:** Low · **Status:** CS
- **Classification:** Confirmed (static)
- **Location:**
  - [features/problems/ProblemPage.jsx](../../src/features/problems/ProblemPage.jsx) is exported but not routed.
  - [App.jsx:22](../../src/app/App.jsx#L22) has a `//test hai bhai` comment.
  - `simple-icons` is declared in `package.json` but is neither installed nor imported.
  - The [client.js](../../src/api/client.js) comment says sessions last 14 days, while the backend uses a 1-day token renewed up to 30 days.
- **Why it matters:** Dead code and stale comments mislead maintainers. The 14-day comment contradicts the real 1-day/30-day policy.
- **Fix:** Delete the dead code and the stray comment, drop the unused dependency, and correct the comment.
- **Verification:** The deleted file and comment are gone, `npm ls simple-icons` shows nothing declared, and lint and build pass.

### BUG-019: The editor's starting language depends on which request finishes first
- **Severity:** Medium · **Status:** CR (mock mode, `laptop/L-1280-solve.png` vs `laptop/L-1920-solve.png`) and CS
- **Classification:** Confirmed (runtime)
- **Location:**
  - [SolvePage.jsx:117-122](../../src/features/attempts/SolvePage.jsx#L117-L122): the effect picks `me.preferredLanguage` if `me` has loaded, otherwise `languages[0]`, and never runs again once `lang` is set.
  - `toMe` in [adapters.js](../../src/api/adapters.js) (line 56) defaults an unset preference to `'C++'`.
- **Problem:** Same mock user (preferred language Python3), same problem:
  - At 1280×720 the editor opened in Python3 with code.
  - At 1920×1080 it opened in C++ with an empty editor, because the problem loaded before `me`.
- **Why it matters:** Users get a random language on some loads, and may start typing in the wrong one. An empty editor looks broken.
- **Fix:** Wait for both `p` and `me` (or a settled `me` for guests) before choosing. Fall back to a language that has starter code.
- **Verification:** Delay `/auth/me` by 1 s in a stub. The editor still opens in the preferred language.

### BUG-020: The assessment claims to auto-save, but answers and the timer live only in memory
- **Severity:** Medium · **Status:** CS (read in full); the page was rendered in mock mode (`mock2/M-assessment.png`)
- **Classification:** Confirmed (static)
- **Location:** [AssessmentPage.jsx](../../src/features/tracks/AssessmentPage.jsx)
- **Problem:**
  - "Answers save automatically" (line 47) is false. Answers are `useState` only, so a reload or accidental navigation loses them.
  - `useCountdown(90 * 60)` restarts at 90:00 on every load.
  - Nothing happens when it reaches 0:00; there is no auto-finish.
  - `finish` has no error handling.
  - The "Now" tag is always on the first section.
  - In real mode the assessment, and the score it returns, come from mock preview data (ARCH-001).
- **Why it matters:** A timed, 90-minute test that can lose every answer, and lets the timer be reset by reloading, is neither safe nor fair.
- **Fix:**
  - Store answers and the start time (in localStorage now, on the server later).
  - Derive the remaining time from the start time.
  - Auto-submit at zero.
  - Catch errors on finish.
  - Remove the auto-save claim until saving actually happens.
- **Verification:** Answer 3 questions, reload: the answers persist and the timer continues. Letting the timer expire submits.

---

## Out of scope: phone layouts (recorded, not prioritised)

Laptop is the target, so these findings are not counted or put on the roadmap. Revisit them if mobile becomes a goal.
- At 768 px the top bar overflows horizontally on Today and Solve, and the avatar is clipped (`screenshots/43`, `19`).
- Phone Solve puts the editor below about 1,250 px of statement, with Run/Submit far from the editor. The bottom nav and the Ananya button cover the editor (`screenshots/20`).
- The blank C++ editor first seen in a phone run also happens at 1920×1080. It is counted as BUG-019.
- The second sweep at 320/360/820/1024 px found no page-level horizontal overflow on Today or Solve (`mock2/M-*`).

## Laptop sweep

**Setup:** Today, Problems, Solve (result panel open), Strict, Profile, Rankings, Store and Onboarding, at 1280×720, 1366×768, 1536×864 and 1920×1080 (mock mode, `screenshots/laptop/`).

**Results:**
- No horizontal overflow at any size.
- CLS stays below 0.08 everywhere except Onboarding: 0.18 at 1280 and 1366, 0.15 at 1536, 0.10 at 1920 (UX-006).
- The visual findings from these screenshots are UX-005, UX-010 and BUG-019.
