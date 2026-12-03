import { api, beacon } from './client';

/**
 * Every call the front end makes. Paths mirror the API contract in the
 * calibr8-api repo (docs/). Keep this file and that contract in step.
 */
export const endpoints = {
  // auth and onboarding
  me: () => api.get('/me'),
  updateMe: (patch) => api.patch('/me', patch),
  requestCode: (email) => api.post('/auth/code', { email }),
  verifyCode: (email, code) => api.post('/auth/verify', { email, code }),
  logout: () => api.post('/auth/logout'),
  onboarding: (payload) => api.post('/onboarding', payload),
  topics: () => api.get('/topics'),
  setLevel: (slug, level) => api.patch(`/topics/${slug}/level`, { level }),

  // daily loop
  daily: () => api.get('/daily'),
  revision: () => api.get('/revision'),

  // problems and attempts
  problems: (query) => api.get('/problems', { query }),
  problem: (id) => api.get(`/problems/${id}`),
  sqlProblem: (id) => api.get(`/sql/${id}`),
  report: (id, payload) => api.post(`/problems/${id}/reports`, payload),
  openAttempt: (problemId, mode) => api.post('/attempts', { problemId, mode }),
  revealHint: (attemptId, level) => api.post(`/attempts/${attemptId}/hints`, { level }),
  saveNote: (problemId, text) => api.patch(`/problems/${problemId}/note`, { text }),
  saveDraft: (attemptId, code, language) => api.patch(`/attempts/${attemptId}/draft`, { code, language }),
  runSample: (attemptId, code, language, input) => api.post(`/attempts/${attemptId}/run`, { code, language, input }),
  submit: (attemptId, code, language) => api.post('/submissions', { attemptId, code, language }),
  submission: (id) => api.get(`/submissions/${id}`),
  reflection: (attemptId, text) => api.post(`/attempts/${attemptId}/reflection`, { text }),
  complexityQuiz: (attemptId, answers) => api.post(`/attempts/${attemptId}/complexity`, answers),
  unlockAttempt: (attemptId) => api.post(`/attempts/${attemptId}/unlock`),
  quickCheck: (attemptId, answer) => api.post(`/attempts/${attemptId}/quick-check`, { answer }),

  // strict mode: heartbeat + telemetry (counts and timings only, never code or keys)
  heartbeat: (attemptId, payload) => api.post(`/attempts/${attemptId}/heartbeat`, payload),
  heartbeatBeacon: (attemptId, payload) => beacon(`/attempts/${attemptId}/heartbeat`, payload),

  // learning
  dryRun: (attemptId, input) => api.post('/dry-runs', { attemptId, input }),
  practice: () => api.get('/practice'),
  library: () => api.get('/library'),
  algorithms: () => api.get('/algorithms'),
  algorithm: (slug) => api.get(`/algorithms/${slug}`),
  video: (topic) => api.get(`/videos/${topic}`),
  videoProgress: (topic, segments) => api.post(`/videos/${topic}/progress`, { segments }),
  videoCheck: (topic, answers) => api.post(`/videos/${topic}/check`, { answers }),

  // tracks
  tracks: () => api.get('/tracks'),
  track: (id) => api.get(`/tracks/${id}`),
  assessment: (id) => api.get(`/tracks/${id}/assessment`),
  submitAssessment: (id, answers) => api.post(`/tracks/${id}/assessment`, { answers }),

  // social
  rankings: (query) => api.get('/leaderboards', { query }),
  profile: (handle = 'me') => api.get(`/profiles/${handle}`),
  verifyCollege: (email) => api.post('/colleges/verify', { email }),

  // economy
  store: () => api.get('/store'),
  purchase: (itemId) => api.post('/store/purchases', { itemId }),
  createOrder: (packId, method) => api.post('/payments/orders', { packId, method }),
  order: (id) => api.get(`/payments/orders/${id}`),
};
