/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useState, useEffect, useCallback, useRef } from "react";
import { getTierInfo } from "../utils/tierUtils";
import { api, tokenStorage } from "../services/api";
import { SESSION_EXPIRED_EVENT, withSessionLock } from "../services/apiClient";
import { readTokenClaims } from "../services/apiConfig";
import { linkErrorMessage } from "../features/profile/socialApi";
import { oauthErrorMessage } from "../components/modals/authApi";
import { SKINS } from "../data/themesData";
import { pointsForDifficulty } from "../utils/difficulty";

const STORAGE_KEY = "calibr8-v1";

// Tokens last JWT_EXPIRES_IN (1 day by default) and /auth/refresh issues a new
// one, up to SESSION_MAX_AGE_DAYS after sign-in. Opening the app, or coming
// back to its tab, renews a token older than REFRESH_AFTER_MS, so a user is
// signed out only after a full token lifetime away. A tab left open renews
// when less than REFRESH_WHILE_OPEN_WITHIN_MS is left, checked periodically.
const REFRESH_AFTER_MS = 60 * 60 * 1000;
const REFRESH_WHILE_OPEN_WITHIN_MS = 2 * 60 * 60 * 1000;
const REFRESH_CHECK_INTERVAL_MS = 10 * 60 * 1000;

// Account-specific fields: cleared on sign-out so the next person using this
// browser never sees the previous account's data.
const SIGNED_OUT_STATE = {
  user: null,
  headerStats: null,
  coins: 0,
  score: 0,
  rating: 0,
  streak: 0,
  longest: 0,
  activity: {},
  dd: {},
  daily: null,
  dailyDone: false,
  stretch: null,
  solved: {},
  ownedSkins: ["default"],
  skin: "default",
  theme: "default",
  prof: {},
  name: "",
  college: "",
};

/**
 * Age and time left (ms) of the stored token, or null when there is none or it
 * can't be read. Age counts from when this browser received the token, so a
 * device clock that disagrees with the server's doesn't matter; a token saved
 * before that was recorded falls back to its issue time.
 */
function storedTokenTimes() {
  const claims = readTokenClaims(tokenStorage.get());
  if (typeof claims?.iat !== "number" || typeof claims?.exp !== "number") return null;
  const lifetimeMs = (claims.exp - claims.iat) * 1000;
  const receivedAt = tokenStorage.receivedAt() ?? claims.iat * 1000;
  const ageMs = Math.max(0, Date.now() - receivedAt);
  return { ageMs, remainingMs: lifetimeMs - ageMs };
}

function tokenExpiresWithin(ms) {
  const times = storedTokenTimes();
  return times !== null && times.remainingMs > 0 && times.remainingMs < ms;
}

function tokenOlderThan(ms) {
  const times = storedTokenTimes();
  return times !== null && times.remainingMs > 0 && times.ageMs > ms;
}

let refreshInFlight = false;

/**
 * Renews the session token when `shouldRefresh()` holds, and returns the
 * /auth/refresh response (null when nothing was renewed).
 *
 * Tabs share one stored token and /auth/refresh revokes the old one, so tabs
 * take turns through the session lock and re-check once they hold it: a tab
 * that waited finds the token another tab just renewed and leaves it alone.
 */
async function refreshSessionIf(shouldRefresh) {
  if (refreshInFlight || !shouldRefresh()) return null;
  refreshInFlight = true;
  try {
    return await withSessionLock(async () => (shouldRefresh() ? api.auth.refresh() : null));
  } finally {
    refreshInFlight = false;
  }
}

/** State fields derived from the backend's header stats. */
function statsPatch(current, stats) {
  if (!stats) return {};
  return {
    headerStats: { ...(current.headerStats || {}), ...stats },
    rating: stats.rating ?? current.rating,
    score: stats.scoreUnits ?? current.score,
    streak: stats.streak ?? current.streak,
    longest: stats.longestStreak ?? current.longest,
    coins: stats.coins ?? current.coins,
  };
}

/** Daily problem response -> the question shape the views use. */
function toDailyQuestion(response) {
  const problem = response?.problem;
  if (!problem?.slug) return null;
  return {
    ...problem,
    key: problem.slug,
    topic: problem.tags?.[0] || "Practice",
    pts: pointsForDifficulty(problem.difficulty),
    rewardCoins: response.reward?.coins ?? null,
    istDate: response.istDate,
    isDaily: true,
  };
}

const VIEW_PATHS = {
  landing: "/welcome",
  home: "/",
  solve: "/solve",
  problems: "/problems",
  library: "/library",
  tracks: "/tracks",
  board: "/rankings",
  me: "/profile",
  store: "/store",
};
const PATH_VIEWS = Object.fromEntries(
  Object.entries(VIEW_PATHS).map(([v, p]) => [p, v]),
);

function viewFromPath(pathname) {
  return PATH_VIEWS[pathname.replace(/\/+$/, "") || "/"] || "home";
}

export const Calibr8Context = createContext(null);

export function useCalibr8() {
  const context = useContext(Calibr8Context);
  if (!context) {
    throw new Error("useCalibr8 must be used within Calibr8Provider");
  }
  return context;
}

export function Calibr8Provider({ children }) {
  const [state, setState] = useState(() => {
    const today = Math.floor(Date.now() / 864e5);
    const hasToken = Boolean(tokenStorage.get());
    const initial = {
      view: hasToken ? viewFromPath(window.location.pathname) : "landing",
      coins: 0,
      score: 0,
      rating: 0,
      streak: 0,
      headerStats: null,
      calibrating: false,
      theme: "default",
      skin: "default",
      ownedSkins: ["default"],
      att: null,
      levels: {},
      ratings: {},
      topics: {},
      solves: 0,
      daily: null,
      dailyDone: false,
      stretch: null,
      stretchN: 0,
      best: {},
      revise: [],
      dayStamp: today,
      started: false,
      mode: "light",
      modePreferenceSet: false,
      lang: "Python3",
      user: null,
      activity: {},
      dd: {},
      name: "",
      avatar: "🙂",
      wordDay: "",
      wordsLearned: 0,
      solved: {},
    };
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.dayStamp !== today) {
          parsed.dailyDone = false;
          parsed.daily = null;
          parsed.stretch = null;
        }
        // Saved data of an account whose token is gone (signed out or
        // expired) must not carry over to whoever uses this browser next.
        const staleAccount = !hasToken && parsed.user && !parsed.user.guest;
        return {
          ...initial,
          ...parsed,
          ...(staleAccount ? SIGNED_OUT_STATE : {}),
          view:
            hasToken || parsed.user?.guest
              ? viewFromPath(window.location.pathname)
              : "landing",
          user: hasToken || parsed.user?.guest ? parsed.user : null,
          headerStats: hasToken || staleAccount ? null : (parsed.headerStats ?? null),
        };
      }
    } catch {
      // Ignore invalid or unavailable local storage and use the defaults.
    }
    return initial;
  });

  const [currentQ, setCurrentQ] = useState(null);
  const [toastMessage, setToastMessage] = useState(null);
  const [activeModal, setActiveModal] = useState(null);
  const [modalData, setModalData] = useState(null);
  const [isAuthModalOpen, setAuthModalOpen] = useState(false);
  const [authMode, setAuthMode] = useState("login");
  const [previewSkinId, setPreviewSkinId] = useState(null);
  const [backendConnected, setBackendConnected] = useState(false);

  const toastTimerRef = useRef(null);
  const showToast = useCallback((m) => {
    setToastMessage(m);
    clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToastMessage(null), 3200);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Storage can be unavailable in private browsing or restricted contexts.
    }
  }, [state]);

  /**
   * Applies any auth response ({ user, stats }) from login, register, /me or
   * refresh: the backend is the single source of truth for coins, score,
   * rating and streak.
   */
  const applySession = useCallback((res) => {
    if (!res?.user && !res?.stats) return;
    setState((s) => ({
      ...s,
      ...(res.user
        ? {
            user: res.user,
            name: res.user.name || s.name,
            started: res.user.onboarded || s.started,
          }
        : {}),
      ...statsPatch(s, res.stats),
    }));
  }, []);

  /** Applies header stats returned by rewards, purchases, etc. */
  const applyStats = useCallback((stats) => {
    if (!stats) return;
    setState((s) => ({ ...s, ...statsPatch(s, stats) }));
  }, []);

  /** Re-reads the signed-in user and header stats. */
  const refreshUser = useCallback(async () => {
    const result = await api.auth.getMe();
    applySession(result);
    return result;
  }, [applySession]);

  /** Owned and active themes live on the backend; mirror them locally. */
  const syncThemes = useCallback(async () => {
    if (!tokenStorage.get()) return;
    try {
      const res = await api.themes.getMe();
      if (!res?.success) return;
      setState((s) => {
        const active = SKINS[res.activeTheme] ? res.activeTheme : s.skin;
        return {
          ...s,
          ownedSkins: [...new Set(["default", ...(res.ownedThemes || [])])],
          skin: active,
          theme: active,
          ...statsPatch(s, { coins: res.coins }),
        };
      });
    } catch {
      // Keep the locally known themes; the store reloads them on open.
    }
  }, []);

  /**
   * Loads today's daily problem (and, when signed in, completion + streak).
   * Throws on failure so views can show their own error state.
   */
  const loadDaily = useCallback(async ({ signal } = {}) => {
    const res = await api.dailyProblem.getToday({ signal });
    const daily = toDailyQuestion(res);
    const signedIn = Boolean(tokenStorage.get());
    setState((s) => {
      const finishedToday = Boolean(res?.completed);
      const dailyChanged = s.daily?.slug !== daily?.slug;
      return {
        ...s,
        daily,
        dailyDone: finishedToday,
        dayStamp: Math.floor(Date.now() / 864e5),
        // A new day's problem invalidates yesterday's stretch pick.
        stretch: dailyChanged ? null : s.stretch,
        ...(signedIn
          ? statsPatch(s, { streak: res?.streak, longestStreak: res?.longestStreak })
          : {}),
      };
    });
    return res;
  }, []);

  // A request made with our token came back 401: the session is over
  // (expired, revoked, or signed out elsewhere). Sign out gracefully.
  const loggingOutRef = useRef(false);
  const userRef = useRef(state.user);
  useEffect(() => {
    userRef.current = state.user;
  }, [state.user]);
  useEffect(() => {
    const onSessionExpired = () => {
      const user = userRef.current;
      if (loggingOutRef.current || !user || user.guest) return;
      setState((s) => ({ ...s, ...SIGNED_OUT_STATE, view: "landing" }));
      setCurrentQ(null);
      showToast("Your session has ended. Please sign in again.");
    };
    window.addEventListener(SESSION_EXPIRED_EVENT, onSessionExpired);
    return () => window.removeEventListener(SESSION_EXPIRED_EVENT, onSessionExpired);
  }, [showToast]);

  // Keep an open tab signed in: rotate the token before it expires, and renew
  // it when the user comes back to the tab, as opening the app does.
  useEffect(() => {
    const renew = async (shouldRefresh) => {
      try {
        const res = await refreshSessionIf(shouldRefresh);
        if (res) applySession(res);
      } catch {
        // A 401 signs out through the session-expired handler; otherwise keep
        // the current token and try again later.
      }
    };
    const id = setInterval(
      () => renew(() => tokenExpiresWithin(REFRESH_WHILE_OPEN_WITHIN_MS)),
      REFRESH_CHECK_INTERVAL_MS,
    );
    const onVisible = () => {
      if (document.visibilityState === "visible") {
        void renew(() => tokenOlderThan(REFRESH_AFTER_MS));
      }
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [applySession]);

  // Restore the session from the backend - single source of truth for
  // coins/score/streak - then finish any OAuth redirect.
  const initRanRef = useRef(false);
  useEffect(() => {
    if (initRanRef.current) return;
    initRanRef.current = true;

    // "Continue with Google / GitHub" lands here with ?auth_code or ?auth_error.
    async function completeOAuthSignIn(params) {
      const authCode = params.get("auth_code");
      const authError = params.get("auth_error");
      if (!authCode && !authError) return false;

      // One-time values: remove them from the address bar and history.
      window.history.replaceState({}, "", window.location.pathname);

      const reopenSignIn = (message) => {
        setModalData({ step: 0, authMode: "login", authError: message });
        setActiveModal("onboarding");
      };
      if (authError) {
        reopenSignIn(oauthErrorMessage(authError));
        return true;
      }

      try {
        const res = await api.auth.completeOAuth(authCode);
        applySession(res);
        void syncThemes();
        const coins = Number(res?.rewards?.coinsEarnedToday) || 0;
        const coinNote =
          coins > 0 ? ` +${coins} coin${coins === 1 ? "" : "s"} for today's login.` : "";
        showToast(
          `${res?.isNewUser ? "Account created successfully." : "Signed in successfully."}${coinNote}`,
        );
        // New accounts (and ones that never finished calibration) pick their levels next.
        if (res?.isNewUser || res?.user?.onboarded === false) {
          setState((s) => ({ ...s, started: false }));
          setModalData({ step: 1, authMode: "login" });
          setActiveModal("onboarding");
        } else {
          setState((s) => ({ ...s, view: "home" }));
        }
      } catch (err) {
        reopenSignIn(err.message || "Sign-in failed. Please try again.");
      }
      return true;
    }

    async function completeOAuthRedirect() {
      const params = new URLSearchParams(window.location.search);
      if (await completeOAuthSignIn(params)) return;
      const linkCode = params.get("link_code");
      const linkError = params.get("link_error");
      const provider = (params.get("provider") || "github").toLowerCase();
      if (!linkCode && !linkError) return;

      // One-time values: remove them from the address bar and history.
      window.history.replaceState({}, "", window.location.pathname);
      setState((s) => ({ ...s, view: "me" }));

      if (linkError) {
        showToast(linkErrorMessage(linkError));
        return;
      }
      if (!tokenStorage.get()) {
        showToast("Sign in, then connect your account again.");
        return;
      }
      try {
        await api.social.complete(provider, linkCode);
        await refreshUser();
        const label = provider === "github" ? "GitHub" : provider;
        showToast(`${label} connected successfully.`);
      } catch (err) {
        showToast(err.message || "Could not finish linking your account.");
      }
    }

    async function init() {
      try {
        const health = await api.system.health();
        setBackendConnected(health?.status === "ok");
      } catch {
        setBackendConnected(false);
      }

      if (tokenStorage.get()) {
        try {
          let res = await api.auth.getMe();
          try {
            res = (await refreshSessionIf(() => tokenOlderThan(REFRESH_AFTER_MS))) ?? res;
          } catch {
            // A 401 signs out through the session-expired handler; otherwise
            // keep the current token until it actually expires.
          }
          if (res?.success && res.user) {
            applySession(res);
            void syncThemes();
          }
        } catch (err) {
          // 401 is handled by the session-expired listener. Anything else
          // (server down, network) keeps the session and the saved data.
          if (err?.status !== 401) {
            setBackendConnected(false);
            showToast("Can't reach the server right now. Showing your saved data.");
          }
        }
      }

      await completeOAuthRedirect();
    }
    init();
  }, [applySession, refreshUser, showToast, syncThemes]);

  const setView = (view) => {
    if (state.att?.mode === "strict" && state.att?.active) {
      showToast("Finish or abandon the strict attempt first.");
      return;
    }
    setState((s) => ({ ...s, view }));
  };

  const createQuestion = (isStretch = false) => {
    const question = isStretch ? state.stretch : state.daily;
    return question || {
      key: isStretch ? "stretch-question" : "daily-question",
      title: isStretch ? "Choose a stretch problem" : "Your daily question",
      difficulty: isStretch ? "Medium" : "Easy",
      topic: "Practice",
      description: "Choose a problem from the catalogue to start practicing.",
      hints: [],
      examples: [],
    };
  };

  const openProblemInSolver = (problem) => {
    if (!problem) return;
    setCurrentQ(problem);
    setState((current) => ({ ...current, att: null, view: "solve" }));
  };

  /** Call after a successful login or register (OnboardingModal, demo login). */
  const startSession = useCallback(
    (result) => {
      applySession(result);
      void syncThemes();
    },
    [applySession, syncThemes],
  );

  const login = async (credentials) => {
    const result = await api.auth.login(credentials);
    if (result?.user) {
      startSession(result);
      setState((current) => ({ ...current, view: "home" }));
    }
    return result;
  };

  const logout = async () => {
    loggingOutRef.current = true;
    try {
      await api.auth.logout();
    } finally {
      loggingOutRef.current = false;
    }
    setState((current) => ({ ...current, ...SIGNED_OUT_STATE, view: "landing" }));
    setCurrentQ(null);
  };

  /**
   * Ends every session of the account, on all devices including this one.
   * Throws when the backend could not do it; the user stays signed in here so
   * they can try again.
   */
  const logoutEverywhere = async () => {
    loggingOutRef.current = true;
    let alreadyEnded = false;
    try {
      await api.auth.logoutAll();
    } catch (err) {
      // 401: this session had already ended, so it could not end the others.
      if (err?.status !== 401) throw err;
      alreadyEnded = true;
    } finally {
      loggingOutRef.current = false;
    }
    setState((current) => ({ ...current, ...SIGNED_OUT_STATE, view: "landing" }));
    setCurrentQ(null);
    showToast(
      alreadyEnded
        ? "Your session had already ended. Sign in again to log out your other devices."
        : "You've been logged out on all devices.",
    );
  };

  const exploreDemo = () => {
    setState((current) => ({
      ...current,
      user: { guest: true, email: "guest@calibr8.local", name: "Guest Learner" },
      name: "Guest Learner",
      view: "home",
    }));
  };

  const buyOrApplySkin = async (skinId) => {
    const skin = SKINS[skinId];
    if (!skin) return false;
    const markOwned = (current) => [...new Set([...(current.ownedSkins || []), skinId])];
    try {
      if (state.ownedSkins?.includes(skinId)) {
        if (tokenStorage.get()) await api.themes.applyTheme(skinId);
      } else {
        if (tokenStorage.get()) {
          try {
            // Buying also applies the theme on the backend.
            const result = await api.themes.buyTheme(skinId);
            setState((current) => ({
              ...current,
              ...statsPatch(current, result.stats || { coins: result.coins }),
              ownedSkins: markOwned(current),
            }));
          } catch (error) {
            // Bought on another device: the local list was stale. Apply it.
            if (error?.code !== "ALREADY_OWNED") throw error;
            setState((current) => ({ ...current, ownedSkins: markOwned(current) }));
            await api.themes.applyTheme(skinId);
          }
        } else if ((state.coins || 0) < skin.price) {
          showToast("You need more coins to buy this theme.");
          return false;
        } else {
          setState((current) => ({
            ...current,
            coins: current.coins - skin.price,
            ownedSkins: [...new Set([...(current.ownedSkins || []), skinId])],
          }));
        }
      }
      setState((current) => ({ ...current, skin: skinId, theme: skinId }));
      return true;
    } catch (error) {
      showToast(error.message || "Could not apply this theme.");
      return false;
    }
  };

  const toggleThemeMode = () => {
    setState((s) => ({
      ...s,
      mode: s.mode === "light" ? "dark" : "light",
      modePreferenceSet: true,
    }));
  };

  const getTopicRating = (topic) => {
    const rating = Number(state.ratings?.[topic]);
    if (Number.isFinite(rating) && rating > 0) return rating;

    const level = Number(state.levels?.[topic] ?? 0);
    return [800, 1200, 1600][level] ?? 800;
  };

  return (
    <Calibr8Context.Provider
      value={{
        state,
        setState,
        currentQ,
        setCurrentQ,
        activeModal,
        setActiveModal,
        modalData,
        setModalData,
        previewSkinId,
        setPreviewSkinId,
        toastMessage,
        showToast,
        setView,
        createQuestion,
        openProblemInSolver,
        login,
        logout,
        logoutEverywhere,
        startSession,
        applySession,
        applyStats,
        loadDaily,
        syncThemes,
        exploreDemo,
        buyOrApplySkin,
        user: state.user,
        refreshUser,
        toggleThemeMode,
        getTopicRating,
        tierInfo: getTierInfo(state.rating),
        backendConnected,
        isAuthModalOpen,
        setAuthModalOpen,
        authMode,
        setAuthMode,
        api,
      }}
    >
      {children}
    </Calibr8Context.Provider>
  );
}
