# Performance audit

Audit date: 2026-12-31 · Target: laptop. Throttled numbers model a mid-range laptop on a poor connection.

## Method
- I tested production builds (`vite build`) served by `vite preview`. In real mode the API was stubbed through CDP `Fetch` with small fixed responses. That means **network times exclude backend latency**, and the request counts are the meaningful part.
- Cold loads ran with the cache disabled, CPU throttled 4× and the network limited to 1.6 Mbps down with 150 ms RTT.
- Unthrottled runs at 1440×900 were used for CLS and request inventories.
- Metrics came from `PerformanceObserver` (LCP, CLS, long tasks; TBT is the sum of long-task time over 50 ms) and from the Resource Timing API.
- These are lab numbers from one machine. Treat them as relative, not as field Core Web Vitals.

## Measured results

| Run | Page | FCP / LCP | TBT | JS transferred | Notes |
|---|---|---|---|---|---|
| R01 | Landing, first visit (intro splash) | 3,096 ms | 2,413 ms | 197 KB JS + 31 KB CSS + 102 KB fonts | throttled, cold |
| R02 | Landing, intro already seen | 2,556 ms | 1,246 ms | same | throttled, cold |
| R04 | Solve `/solve/two-sum` | LCP 2,704 ms | **3,110 ms** | **≈1,000 KB** (app plus Monaco from jsdelivr) | throttled, cold |
| 30 | Store | — | — | 224 KB fonts + 209 KB Google Fonts CSS | unthrottled (mock) |
| R09 | Public profile | — | — | — | CLS 0.113 |
| 10 | Onboarding | — | — | — | CLS **0.177** (poor) |

All other measured pages had a CLS below 0.06.

Build output (gzip sizes):

| Chunk | Size |
|---|---|
| `index` (main) | 113 KB |
| `schemas` (zod) | 37 KB |
| `react` | 34 KB |
| `landing` | 23 KB |
| `handlers` (mocks) | 11.7 KB |
| CSS | 30.6 KB |

---

### PERF-001: Problem detail, profile and the problems list download the whole problem catalogue
- **Severity:** High · **Status:** CR (request logs `R03`–`R05`) and CS
- **Classification:** Confirmed; requires backend change for the neighbour data
- **Location:**
  - `problem(id)` and `profile()` in [endpoints.js](../../src/api/endpoints.js) call `GET /problems` with no paging.
  - [ProblemsPage.jsx](../../src/features/problems/ProblemsPage.jsx) calls `useProblems({})` next to the paged list.
  - `backend/src/utils/pagination.js` returns every row when `page`/`limit` are missing.
- **Problem:** Each problem view costs a full-catalogue request. As a guest, the problems page loads `/problems?page=1&limit=30` **and** `/problems?` (everything). The cost grows with the size of the catalogue.
- **Why it matters:** Every problem view gets slower as the catalogue grows, and it costs server and database time.
- **Fix:** Fetch `/problems/:id` alone. Get neighbour and number metadata from a small dedicated field or endpoint (requires backend), and drop the unpaged list call.
- **Verification:** The request log for `/solve/:id` shows no unpaged `/problems` call.

### PERF-002: `me()` costs three requests, and `/daily-problem` is fetched twice
- **Severity:** Medium · **Status:** CR (`R04`–`R06`)
- **Classification:** Confirmed (runtime)
- **Location:** `me()` in [endpoints.js](../../src/api/endpoints.js) (around line 59) calls `/auth/me`, `/users/me` and `/daily-problem`. The Today and Problems sidebars request the daily problem again.
- **Problem:** Every app load, and every `me` retry, triples the round trips. During an outage this multiplies the load (see BUG-002).
- **Why it matters:** Extra round trips delay first render on every load and triple traffic during incidents.
- **Fix:** Fetch the daily problem through its own query key and share that cache. Ideally the backend returns a combined `/me`.
- **Verification:** A cold load of `/today` makes one daily-problem request.

### PERF-003: The Solve page blocks the main thread for 3 s on a cold load
- **Severity:** High · **Status:** CR (`R04`)
- **Classification:** Confirmed (runtime)
- **Location:** The Solve route loads the app chunk, zod, SolvePage, and then Monaco's AMD loader plus the editor and workers from jsdelivr.
- **Problem:** TBT was 3.1 s under throttling, and about 1 MB of JavaScript runs before the editor is usable. This is the product's core screen.
- **Why it matters:** The Solve page is where users spend their time. A 3 s freeze on open makes the product feel slow, and LCP and INP suffer.
- **Fix:**
  - Bundle Monaco locally (shared with SEC-002) with only the languages offered.
  - Preload the editor chunk on hover over a problem link.
  - Render the statement first and mount Monaco after first paint (it already lazy-loads, so just keep the statement interactive while it loads).
  - Consider CodeMirror 6, which is about 150 KB, if Monaco's features are not needed.
- **Verification:** Throttled cold TBT on `/solve/:id` is under 1,000 ms, and the editor is interactive in under 3 s.

### PERF-004: The landing page is heavy for a first impression
- **Severity:** Medium · **Status:** CR (`R01`, `R02`)
- **Classification:** Confirmed (runtime)
- **Location:** [IntroSplash.jsx](../../src/features/landing/IntroSplash.jsx) (1,002 lines of animation), [LandingBackground.jsx](../../src/features/landing/LandingBackground.jsx) (aurora and blurs), the ticker, and the 113 KB gzip main chunk.
- **Problem:** The landing loads 330 KB in total, with TBT of 2.4 s with the intro and 1.25 s without it. LCP is around 3 s on a throttled laptop.
- **Why it matters:** The landing page makes the first impression and is what search engines measure.
- **Fix:**
  - Drop or simplify the intro splash; it shows once per session, but always on the first visit.
  - Replace the animated blur layers with a static image or a gradient.
  - Split authenticated-only code out of the main chunk.
- **Verification:** Throttled LCP is under 2.5 s and TBT under 600 ms.

### PERF-005: The Store loads the fonts for every theme at once
- **Severity:** Medium · **Status:** CR (mock run 30)
- **Classification:** Confirmed (runtime)
- **Location:** [StorePage.jsx](../../src/features/store/StorePage.jsx) calls `loadThemeFonts` for every skin preview ([skins.js](../../src/theme/skins.js)).
- **Problem:** The Store pulls 224 KB of font files and 209 KB of Google Fonts CSS, just to show previews.
- **Why it matters:** Users on metered connections pay about 430 KB to browse the store.
- **Fix:** Preview each theme with its system or fallback font, or load a font when its card scrolls into view or is hovered. Self-host the fonts (also needed for SEC-005).
- **Verification:** The Store loads under 60 KB of fonts on first view.

### PERF-006: The whole Solve page re-renders every second
- **Severity:** Medium · **Status:** CS
- **Classification:** Confirmed (static)
- **Location:** `useElapsed` in [SolvePage.jsx](../../src/features/attempts/SolvePage.jsx) keeps the timer in page state. [DailyPractice.jsx](../../src/features/today/DailyPractice.jsx) has a 1 s countdown in the same pattern.
- **Problem:** Each tick re-renders the statement, the tabs, the result drawer and the editor wrapper. On long statements this costs input latency while typing.
- **Why it matters:** Every-second re-renders add input latency while typing, and they cause A11Y-001.
- **Fix:** Move the timer into a `<Elapsed />` leaf component that owns its own interval.
- **Verification:** React Profiler shows only the timer leaf committing every second.

### PERF-007: The Today page loads its data in a sequential waterfall
- **Severity:** Medium · **Status:** CS
- **Classification:** Confirmed (static)
- **Location:** [DailyPractice.jsx](../../src/features/today/DailyPractice.jsx). Dependent queries are chained, up to 8 in sequence.
- **Why it matters:** Sequential requests multiply latency. On a 150 ms RTT, 8 levels add more than a second.
- **Fix:** Start the independent queries in parallel (`useQueries`), or ask the backend for one aggregate endpoint.
- **Verification:** The network waterfall shows at most 2 sequential levels.

### PERF-008: Layout and render jank sources
- **Severity:** Low · **Status:** CS and CR (CLS)
- **Classification:** Confirmed (runtime)
- **Location:**

  | Place | Problem |
  |---|---|
  | [SiteLayout.jsx](../../src/components/layout/SiteLayout.jsx) | The scroll handler calls `getBoundingClientRect` on every scroll event |
  | Onboarding | CLS 0.177 from late-loading choice cards |
  | Public profile | CLS 0.113 |
  | `useSubmit` in [hooks.js](../../src/api/hooks.js) | Waits for 5 query invalidations before resolving, which delays the verdict |

- **Why it matters:** Layout shifts move buttons under the cursor, and the delayed verdict makes Submit feel slow.
- **Fix:**
  - Throttle the scroll handler with `requestAnimationFrame`, or switch to `IntersectionObserver`.
  - Reserve space with skeletons of the final size.
  - Invalidate the queries without awaiting them.
- **Verification:** CLS is below 0.1 on every route, and the verdict shows as soon as `/submit` returns.
