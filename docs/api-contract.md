# API contract (front-end view)

This lists every call the web app makes, from `src/api/endpoints.js`. The source of truth is the API repo's docs folder (Roadmap: "the API contract lives in the API repo docs folder"). Update both together.

**Conventions**

- JSON in, JSON out.
- Session in an httpOnly cookie (`credentials: 'include'`).
- Errors look like `{ "error": { "code", "message", "requestId" } }`.
- Every mutating request carries an `Idempotency-Key` header, so retries never double-award.
- Strict-mode heartbeats are sent every 5 s, and once more with `navigator.sendBeacon` when the page is hidden. They carry counts and timings only.

### Auth and onboarding

| Call | Method | Path |
|---|---|---|
| `me` | GET | `/me` |
| `updateMe` | PATCH | `/me` |
| `requestCode` | POST | `/auth/code` |
| `verifyCode` | POST | `/auth/verify` |
| `logout` | POST | `/auth/logout` |
| `onboarding` | POST | `/onboarding` |
| `topics` | GET | `/topics` |
| `setLevel` | PATCH | `/topics/{slug}/level` |

### Daily loop

| Call | Method | Path |
|---|---|---|
| `daily` | GET | `/daily` |
| `revision` | GET | `/revision` |

### Problems and attempts

| Call | Method | Path |
|---|---|---|
| `problems` | GET | `/problems` |
| `problem` | GET | `/problems/{id}` |
| `sqlProblem` | GET | `/sql/{id}` |
| `report` | POST | `/problems/{id}/reports` |
| `openAttempt` | POST | `/attempts` |
| `revealHint` | POST | `/attempts/{attemptId}/hints` |
| `saveNote` | PATCH | `/problems/{problemId}/note` |
| `saveDraft` | PATCH | `/attempts/{attemptId}/draft` |
| `runSample` | POST | `/attempts/{attemptId}/run` |
| `submit` | POST | `/submissions` |
| `submission` | GET | `/submissions/{id}` |
| `reflection` | POST | `/attempts/{attemptId}/reflection` |
| `complexityQuiz` | POST | `/attempts/{attemptId}/complexity` |
| `unlockAttempt` | POST | `/attempts/{attemptId}/unlock` |
| `quickCheck` | POST | `/attempts/{attemptId}/quick-check` |

### Strict mode: heartbeat + telemetry (counts and timings only, never code or keys)

| Call | Method | Path |
|---|---|---|
| `heartbeat` | POST | `/attempts/{attemptId}/heartbeat` |
| `heartbeatBeacon` | BEACON | `/attempts/{attemptId}/heartbeat` |

### Learning

| Call | Method | Path |
|---|---|---|
| `dryRun` | POST | `/dry-runs` |
| `practice` | GET | `/practice` |
| `library` | GET | `/library` |
| `algorithms` | GET | `/algorithms` |
| `algorithm` | GET | `/algorithms/{slug}` |
| `video` | GET | `/videos/{topic}` |
| `videoProgress` | POST | `/videos/{topic}/progress` |
| `videoCheck` | POST | `/videos/{topic}/check` |

### Tracks

| Call | Method | Path |
|---|---|---|
| `tracks` | GET | `/tracks` |
| `track` | GET | `/tracks/{id}` |
| `assessment` | GET | `/tracks/{id}/assessment` |
| `submitAssessment` | POST | `/tracks/{id}/assessment` |

### Social

| Call | Method | Path |
|---|---|---|
| `rankings` | GET | `/leaderboards` |
| `profile` | GET | `/profiles/{handle}` |
| `verifyCollege` | POST | `/colleges/verify` |

### Economy

| Call | Method | Path |
|---|---|---|
| `store` | GET | `/store` |
| `purchase` | POST | `/store/purchases` |
| `createOrder` | POST | `/payments/orders` |
| `order` | GET | `/payments/orders/{id}` |

The response shapes match `src/mocks/data.js` and `src/mocks/handlers.js`.
