# Security audit (frontend)

Audit date: 2026-12-31 · Scope: `frontend/` source, the production build output and dependencies. Backend claims are marked **Requires backend verification** unless I checked them read-only in `backend/`.

No secrets, tokens or private configuration values are reproduced here. `.env*` files were inspected for structure only.

## Summary

No Critical or High frontend vulnerability was confirmed. The main risk is structural: a bearer token is stored in localStorage on a page that also runs third-party CDN code without integrity checks and has no Content Security Policy. A single XSS bug or a CDN compromise would therefore be a full account takeover.

### Things done well (verified)
- Markdown rendering ([Markdown.jsx](../../src/components/ui/Markdown.jsx)) produces React elements only. There is no `dangerouslySetInnerHTML` and no raw HTML anywhere in `src/`.
- OAuth uses PKCE ([oauth.js](../../src/lib/oauth.js)). The verifier is generated with `crypto.getRandomValues` and kept in this tab's sessionStorage (`calibr8.oauth`). It is read once and then removed. An `auth_code` started in someone else's browser cannot be redeemed here, because its challenge does not match this tab's verifier. Provider `state` handling is done by the backend (requires backend verification).
- `safeNext` ([auth.js](../../src/lib/auth.js)) only allows same-origin relative paths, which blocks open redirects after sign-in.
- Mutations send an `Idempotency-Key` ([client.js](../../src/api/client.js)).
- Session renewal uses `navigator.locks`, so two tabs do not renew at the same time. Cross-tab sign-out uses the `storage` event.
- `GithubProfilePanel` passes URLs through `safeHttpUrl`.

---

### SEC-001: The bearer token is stored in localStorage
- **Severity:** Medium · **Status:** CS · **Category:** Architectural, requires backend changes
- **Classification:** Architectural
- **Location:** [client.js](../../src/api/client.js) and [session.js](../../src/lib/session.js) store the token under the key `calibr8.token`. The backend sets no cookies.
- **Problem:** Any script that runs in the origin can read the token: an XSS bug, a malicious dependency, or a compromised CDN (SEC-002).
- **Why it matters:** One injection becomes a stolen session that is valid for up to 30 days of renewals.
- **Fix:**
  - **Short term:** ship a strict CSP (SEC-005) and self-host Monaco (SEC-002). Together they remove most injection paths.
  - **Long term:** move to an `HttpOnly; Secure; SameSite=Lax` session cookie with CSRF protection. This needs backend changes.
- **Verification:** `localStorage` no longer holds a credential, or the CSP report shows no violations over a week of real traffic.

### SEC-002: Monaco is loaded from cdn.jsdelivr.net at runtime without Subresource Integrity
- **Severity:** Medium · **Status:** CR (network log, `R04`) and CS
- **Classification:** Confirmed (runtime)
- **Location:** [CodeEditor.jsx](../../src/features/attempts/CodeEditor.jsx) uses `@monaco-editor/react`'s default loader, which fetches `monaco-editor@0.55.1` from jsdelivr.
- **Problem:** About 789 KB of third-party JavaScript runs on the Solve page with full access to the origin, and therefore to the token. No SRI is possible with the AMD loader. Availability also depends on jsdelivr.
- **Why it matters:** A CDN compromise or a hijacked package version would run with full access to the session token. A jsdelivr outage breaks the core editor.
- **Fix:** Bundle Monaco locally with `loader.config({ monaco })` and Vite worker imports, or self-host the files under `/vendor/monaco/`.
- **Verification:** The Solve page makes no request to cdn.jsdelivr.net.

### SEC-003: GitHub project links are rendered without URL sanitisation
- **Severity:** Low · **Status:** CS · **Requires backend verification**
- **Classification:** Potential; requires backend verification
- **Location:** [GithubProjectsPanel.jsx](../../src/features/social/GithubProjectsPanel.jsx) (the `demoUrl` and `repo.url` anchors, around lines 160 and 176)
- **Problem:** The backend validates the user-entered `demoUrl` as https (`backend/src/github/projects.js:54`). The fallback `repo.homepage` (line 101), however, comes straight from GitHub unvalidated. React 19 blocks `javascript:` URLs in `href`, so script execution is unlikely, but other schemes and look-alike links still go through.
- **Why it matters:** Links on public profiles are attacker-influenced content, and defence in depth is cheap here.
- **Fix:** Use the existing `safeHttpUrl` helper for every external link. The links already have `rel="noreferrer"`, which implies `noopener`.
- **Verification:** A project whose homepage is `javascript:alert(1)` or `data:` renders no link.

### SEC-004: The public handle is derived from the email's local part
- **Severity:** Low · **Status:** CS · **Category:** Privacy
- **Classification:** Confirmed (static); requires backend changes
- **Location:** `toMe` in [adapters.js](../../src/api/adapters.js) slugifies the email local part into `handle`.
- **Problem:** Profile URLs and leaderboards expose most of each user's email address.
- **Why it matters:** Public pages leak most of each user's email address, which enables spam and account targeting.
- **Fix:** Use a backend-issued, user-editable username, or a random handle. Requires backend work.
- **Verification:** A user's handle does not contain their email local part.

### SEC-005: There is no Content Security Policy, and the current markup prevents a strict one
- **Severity:** Low · **Status:** CS · **Requires runtime verification of hosting headers**
- **Classification:** Potential; requires runtime verification of hosting headers
- **Location:**
  - [index.html](../../index.html) contains an inline theme script.
  - Fonts load from Google Fonts at startup and per theme ([skins.js](../../src/theme/skins.js) `loadThemeFonts`).
  - Monaco loads from jsdelivr.
  - `frontend/` and `public/` contain no hosting header configuration (no `vercel.json`, `netlify.toml`, `_headers` or similar). Headers may be set at the host; check the live response.
- **Why it matters:** Without a CSP, any injection becomes token theft (SEC-001). A CSP is the main browser-side mitigation.
- **Fix:**
  - Self-host the fonts and Monaco.
  - Allow the inline script by its hash.
  - Ship `default-src 'self'; script-src 'self' 'sha256-…'; connect-src 'self' <api origin>; frame-ancestors 'none'`.
  - Start in report-only mode.
- **Verification:** securityheaders.com or the browser shows the CSP header, and there are no violations on any route.

### SEC-006: Dependency advisories
- **Severity:** Low · **Status:** CR (`npm audit`)
- **Classification:** Confirmed (runtime)
- **Detail:**
  - The full `npm audit` reports 7 advisories.
  - The critical and most of the high ones are in `vitest`, `tinypool`, `@vitest/mocker`, `ws` and `js-yaml`. These are dev or test tooling and transitive dependencies.
  - **`npm audit --omit=dev` reports 2:** `dompurify <=3.4.18` (high) and `monaco-editor` (moderate, because it depends on that dompurify).
  - The app loads Monaco 0.55.1 from the CDN, not from `node_modules`. That build very likely includes the same DOMPurify (requires runtime verification).
  - Monaco uses DOMPurify for hover and markdown rendering. Calibr8 feeds it no untrusted markdown, which keeps exploitability low.
  - `lucide-react` is at 0.540, while the current major release is 1.x.
- **Why it matters:** Known-vulnerable code ships on the page that holds the session token (SEC-001). The dev-only items matter for developer machines and CI, not for users.
- **Fix:** Update monaco-editor and dompurify, and serve the updated Monaco locally (SEC-002). Upgrade vitest to the patched major.
- **Verification:** `npm audit --omit=dev` reports 0. The Monaco version served at runtime includes the patched DOMPurify.

### SEC-007: The mock API ships in the production bundle
- **Severity:** Low · **Status:** CR (build output: the `handlers` chunk is 30 KB)
- **Classification:** Confirmed (runtime)
- **Location:** [endpoints.js](../../src/api/endpoints.js) `preview()` imports `mocks/handlers` in real mode.
- **Problem:** The mocks contain no secrets. They do disclose planned API shapes, and they let the UI render fabricated data (ARCH-001).
- **Why it matters:** It adds bytes, reveals unreleased API shapes, and makes it easy for fabricated data to reach users.
- **Fix:** Covered by ARCH-001. Once preview content is removed or fenced off, gate the mocks behind `import.meta.env.VITE_USE_MOCKS` so tree-shaking drops them.
- **Verification:** The production build contains no `handlers` chunk.

## Items needing backend verification (not counted as findings)
- **Token revocation race.** A late 401 from an old request could clear a freshly renewed token, because `client.js` clears the token on certain 401 codes. This needs backend timing to confirm.
- **Strict-mode integrity.** The backend has no notion of strict mode (verified by grep). All anti-cheat signals are client-side and trivially bypassed. That is acceptable only if strict mode earns nothing. See UX-004.
- **Rate limiting** on `/auth/*`, `/run` and `/submit` is enforced by the backend, not the frontend.
