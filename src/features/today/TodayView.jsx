import { useMemo, useState, useEffect } from "react";
import { useCalibr8 } from "../../context/Calibr8Context";
import { VOCABULARY_WORDS } from "../../data/vocabularyData";
import { todayKey, ymd, ShieldBadge } from "../../utils/tierUtils";
import { DIFFICULTY_LABELS } from "../../data/constants";
import { difficultyIndex, difficultyLabel } from "../../utils/difficulty";
import { tokenStorage } from "../../services/apiClient";
import { usersApi } from "../profile/usersApi";
import { problemsApi } from "../problems/problemsApi";
import { dailyProblemApi } from "./dailyProblemApi";
import { Skeleton } from "../../components/common/Skeleton";

export function TodayView() {
  const {
    state,
    setState,
    setView,
    setActiveModal,
    setModalData,
    tierInfo,
    setCurrentQ,
    showToast,
    loadDaily,
  } = useCalibr8();

  const signedIn = Boolean(state.user && !state.user.guest && tokenStorage.get());
  const sessionKey = state.user?.id || (state.user?.guest ? "guest" : "anonymous");

  // Today's daily problem, plus completion and streak when signed in.
  const [dailyLoading, setDailyLoading] = useState(() => !state.daily);
  const [dailyError, setDailyError] = useState("");
  const [dailyReload, setDailyReload] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    loadDaily({ signal: controller.signal })
      .then(() => setDailyError(""))
      .catch((err) => {
        if (err?.name !== "AbortError") {
          setDailyError(err.message || "Couldn't load today's question.");
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setDailyLoading(false);
      });
    return () => controller.abort();
  }, [loadDaily, sessionKey, dailyReload]);

  const retryDaily = () => {
    setDailyLoading(true);
    setDailyError("");
    setDailyReload((value) => value + 1);
  };

  // Calendar data: accepted submissions per day and the days the daily
  // question was completed. Either request may fail without blocking the page.
  useEffect(() => {
    if (!signedIn) return undefined;
    let active = true;
    Promise.allSettled([
      usersApi.getActivity(),
      dailyProblemApi.getHistory({ limit: 31 }),
    ]).then(([activityResult, historyResult]) => {
      if (!active) return;
      const activity =
        activityResult.status === "fulfilled" ? activityResult.value?.activity : null;
      const history =
        historyResult.status === "fulfilled" ? historyResult.value?.history : null;
      setState((s) => ({
        ...s,
        ...(activity && typeof activity === "object" ? { activity } : {}),
        ...(Array.isArray(history)
          ? {
              dd: Object.fromEntries(
                history.filter((day) => day.completed).map((day) => [day.istDate, true]),
              ),
            }
          : {}),
      }));
    });
    return () => {
      active = false;
    };
  }, [signedIn, sessionKey, setState]);

  // Stretch question: once the daily is done, offer an unsolved problem one
  // step harder than today's (any unsolved one if none fits).
  const dailySlug = state.daily?.slug;
  const dailyDifficulty = state.daily?.difficulty;
  const needsStretch = Boolean(state.dailyDone && dailySlug && !state.stretch);
  useEffect(() => {
    if (!needsStretch) return undefined;
    const controller = new AbortController();
    problemsApi
      .getAll({ status: signedIn ? "todo" : undefined, signal: controller.signal })
      .then((response) => {
        const candidates = (response?.data || []).filter(
          (problem) => problem.slug !== dailySlug && !problem.isSolved,
        );
        if (candidates.length === 0) return;
        const target = Math.min(2, difficultyIndex(dailyDifficulty) + 1);
        const pick =
          candidates.find((problem) => difficultyIndex(problem.difficulty) === target) ||
          candidates.find((problem) => difficultyIndex(problem.difficulty) >= target - 1) ||
          candidates[0];
        setState((s) => ({
          ...s,
          stretch: {
            ...pick,
            key: pick.slug,
            topic: pick.topic || "Practice",
            pts: pick.points,
            stretch: true,
          },
        }));
      })
      .catch(() => {
        // No stretch pick: the card links to the catalogue instead.
      });
    return () => controller.abort();
  }, [needsStretch, dailySlug, dailyDifficulty, signedIn, setState]);

  // FIXED: live clock in user timezone
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 60 * 1000);
    return () => clearInterval(id);
  }, []);

  const greeting = useMemo(() => {
    const h = now.getHours(); // already in user timezone
    if (h < 5) return "Good night";
    if (h < 12) return "Good morning";
    if (h < 17) return "Good afternoon";
    if (h < 21) return "Good evening";
    return "Good night";
  }, [now]);

  const st = state.streak || 0;
  // ... rest of your file same as before
  const milestones = [7, 14, 30, 60, 100, 365];
  const nextMilestone = milestones.find((x) => x > st) || 365;

  const currentWordIndex = (state.dayStamp || 0) % VOCABULARY_WORDS.length;
  const word = VOCABULARY_WORDS[currentWordIndex] || [
    "ubiquitous",
    "adj.",
    "present or found everywhere",
    "Smartphones are ubiquitous on campus.",
  ];
  const isWordLearned = state.wordDay === todayKey();

  // Monthly calendar generator
  const year = now.getFullYear();
  const month = now.getMonth();
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const activity = state.activity || {};
  const dailyDoneMap = state.dd || {};

  let completedDaysCount = 0;
  const calendarCells = [];
  for (let i = 0; i < firstDay; i++) {
    calendarCells.push(<span key={`empty_${i}`} />);
  }
  for (let d = 1; d <= daysInMonth; d++) {
    const k = ymd(year, month, d);
    const count = activity[k] || 0;
    const isDailyDoneOnDate = dailyDoneMap[k];
    if (isDailyDoneOnDate) completedDaysCount++;

    const levelClass =
      count >= 4 ? "l3" : count >= 2 ? "l2" : count >= 1 ? "l1" : "";
    const isToday = d === now.getDate();

    calendarCells.push(
      <i
        key={k}
        className={`${levelClass} ${isDailyDoneOnDate ? "dd" : ""} ${
          isToday ? "td" : ""
        }`.trim()}
        title={`${k}: ${count} submission(s)${
          isDailyDoneOnDate ? ", daily done" : ""
        }`}
      >
        {d}
      </i>
    );
  }

  // FIXED: Week = Monday to Sunday (current week)
  const weekDays = useMemo(() => {
    const todayMidnight = new Date(now);
    todayMidnight.setHours(0, 0, 0, 0);

    const day = now.getDay(); // 0=Sun, 1=Mon
    const mondayOffset = (day + 6) % 7; // how many days since Monday
    const monday = new Date(todayMidnight);
    monday.setDate(todayMidnight.getDate() - mondayOffset);

    const letters = ["M", "T", "W", "T", "F", "S", "S"];

    return Array.from({ length: 7 }, (_, i) => {
      const date = new Date(monday);
      date.setDate(monday.getDate() + i);
      
      const diff = Math.round((todayMidnight - date) / 864e5); // 0=today, 1=yesterday, -1=tomorrow
      const isToday = diff === 0;
      const isFuture = diff < 0;

      // same logic as before, but based on diff
      const isOn = !isFuture && (
        state.dailyDone ? diff < st : diff >= 1 && diff <= st
      );
      const isNow = isToday && !state.dailyDone;

      return (
        <div key={i} className={`wd ${isOn ? "on" : ""} ${isNow ? "now" : ""}`}>
          <i>{isOn ? "🔥" : ""}</i>
          {letters[i]}
        </div>
      );
    });
  }, [now, st, state.dailyDone]);

  // Only real backend problems are opened in the solver; without one the
  // cards point to the catalogue instead of a placeholder that cannot load.
  const dailyQ = state.daily;
  const stretchQ = state.stretch;

  const handleOpenDaily = () => {
    if (!dailyQ) return;
    setCurrentQ(dailyQ);
    setState((s) => ({ ...s, att: null }));
    setView("solve");
  };

  const handleOpenStretch = () => {
    if (!stretchQ) return;
    setCurrentQ(stretchQ);
    setState((s) => ({ ...s, att: null }));
    setView("solve");
  };

  const handleLearnWord = () => {
    if (!isWordLearned) {
      setState((s) => ({
        ...s,
        wordDay: todayKey(),
        wordsLearned: (s.wordsLearned || 0) + 1,
      }));
      showToast(`Word learned: ${word[0]}!`);
    }
  };

  const rv = state.revise || [];

  return (
    <div>
      <h1 style={{ marginBottom: "2px" }}>{greeting}</h1>
      <p className="mu">
        {state.dailyDone
          ? "Daily question done. Stretch questions are open."
          : "Your daily question is ready."}
      </p>

      <div className="tdy">
        {/* Daily question card */}
        <section className="card dq" id="dcard">
          <h2>Daily question</h2>
          {state.dailyDone ? (
            <>
              <p className="ok">
                <b>Done for today ✓</b>
              </p>
              {stretchQ ? (
                <>
                  <h3>Stretch: {stretchQ.title}</h3>
                  <p className="mu">
                    Appears after the daily question. Solve one and the next appears. Failing costs nothing.
                  </p>
                  <button className="btn" id="st" onClick={handleOpenStretch}>
                    Take it
                  </button>
                </>
              ) : (
                <>
                  <p className="mu">Keep going with any problem from the catalogue.</p>
                  <button className="btn" onClick={() => setView("problems")}>
                    Browse problems
                  </button>
                </>
              )}
            </>
          ) : dailyQ ? (
            <>
              <p>
                <b style={{ fontSize: "20px" }}>{dailyQ.title}</b>
              </p>
              <p>
                <span className="tag">{dailyQ.topic}</span>{" "}
                <span className="tag">{difficultyLabel(dailyQ.difficulty, 1)}</span>
              </p>
              <p className="mu">
                Everyone gets the same question today. Daily and stretch questions are always strict: fullscreen, no paste, no help. Worth {dailyQ.pts} points
                {dailyQ.rewardCoins ? `, plus ${dailyQ.rewardCoins} coins and a streak day` : ""}.
              </p>
              <button className="btn" id="go" onClick={handleOpenDaily}>
                Open question
              </button>
            </>
          ) : dailyLoading ? (
            <>
              <Skeleton width="70%" height="22px" />
              <div style={{ margin: "10px 0" }}>
                <Skeleton width="45%" height="18px" />
              </div>
              <Skeleton width="100%" height="40px" />
            </>
          ) : (
            <>
              <p className="mu" role="alert">
                {dailyError || "Today's question isn't available yet."}
              </p>
              <div className="row">
                <button className="btn" onClick={retryDaily}>
                  Retry
                </button>
                <button className="btn ghost" onClick={() => setView("problems")}>
                  Browse problems
                </button>
              </div>
            </>
          )}
        </section>

        {/* Monthly calendar */}
        <section className="card mc">
          <h2>
            {now.toLocaleString("en-US", { month: "long" })} {year}
          </h2>
          <div className="cal">
            <b>S</b>
            <b>M</b>
            <b>T</b>
            <b>W</b>
            <b>T</b>
            <b>F</b>
            <b>S</b>
            {calendarCells}
          </div>
          <p className="mu">
            Daily question done on {completedDaysCount} day(s) this month. Ring = daily done, colour = submissions.
          </p>
        </section>

        {/* Streak card */}
        <section
          className="card streakc"
          id="stk"
          style={{ cursor: "pointer" }}
          onClick={() => {
            setActiveModal("stat");
            setModalData({ statKey: "streak" });
          }}
        >
          <h2>Streak</h2>
          <div
            className="row"
            style={{ alignItems: "center", gap: "14px", margin: 0 }}
          >
            <span className="flame">🔥</span>
            <div>
              <div className="big">{st}</div>
              <div className="mu">
                day streak, best {Math.max(state.longest || 0, st)}
              </div>
            </div>
          </div>
          <div className="week">{weekDays}</div>
          <div className="bar">
            <i
              style={{
                width: `${Math.min(100, (st / nextMilestone) * 100)}%`,
                background: "linear-gradient(90deg,#FF9F43,#FF4F7A)",
              }}
            />
          </div>
          <p className="mu">
            {nextMilestone - st} more day(s) to the {nextMilestone}-day milestone.
          </p>
        </section>

        {/* Tier card */}
        <section
          className="card tierc"
          id="trc"
          style={{ cursor: "pointer" }}
          onClick={() => setActiveModal("tier")}
        >
          <h2>Tier</h2>
          <div
            className="row"
            style={{ alignItems: "center", gap: "14px", margin: 0 }}
          >
            <ShieldBadge
              tierIndex={tierInfo.i}
              divisionIndex={tierInfo.dv}
              size={76}
              calibrating={state.calibrating}
            />
            <div>
              <div className="big" style={{ fontSize: "30px" }}>
                {state.calibrating ? "Calibrating" : tierInfo.full}
              </div>
              <div className="mu">Rating {tierInfo.R || state.rating}</div>
            </div>
          </div>
          <div className="bar" style={{ margin: "12px 0 6px" }}>
            <i
              style={{
                width: `${
                  state.calibrating
                    ? Math.min(100, (state.solves || 0) * 10)
                    : tierInfo.pr * 100
                }%`,
                background: tierInfo.color || "#2F7BFF",
              }}
            />
          </div>
          <p className="mu">
            {state.calibrating
              ? `Rated solves ${state.solves || 0} of 10. Your tier is revealed after that.`
              : tierInfo.nextAt
                ? `${tierInfo.nextAt - (tierInfo.R || state.rating)} to ${tierInfo.nextName}. Tap for details.`
                : "Top tier. Tap for details."}
          </p>
        </section>

        {/* Word of the day card */}
        <section className="card wordc">
          <h2>Word of the day</h2>
          <div className="word">{word[0]}</div>
          <p className="mu">
            <i>{word[1]}</i> {word[2]}
          </p>
          <p>“{word[3]}”</p>
          <button
            className={`btn ${isWordLearned ? "ghost" : ""}`}
            id="wl"
            onClick={handleLearnWord}
          >
            {isWordLearned ? "Learned today ✓" : "I learned it"}
          </button>
          <p className="mu">{state.wordsLearned || 0} word(s) learned so far.</p>
        </section>

        {/* Revision queue card */}
        <section className="card wide">
          <h2>Revision queue</h2>
          {rv.length > 0 ? (
            <div style={{ overflowX: "auto" }}>
              <table className="rvt">
                <thead>
                  <tr>
                    <th>Problem</th>
                    <th>Topic</th>
                    <th>Difficulty</th>
                    <th>Acceptance</th>
                    <th>Points</th>
                    <th>Due</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {rv.map((r, i) => {
                    const q = r.q || {};
                    return (
                      <tr key={i}>
                        <td>
                          <b>{r.title}</b>
                        </td>
                        <td>
                          <span className="tag">{q.topic || "-"}</span>
                        </td>
                        <td>
                          {q.l != null ? (
                            <span className={`dc d${["E", "M", "H"][q.l]}`}>
                              {DIFFICULTY_LABELS[q.l]}
                            </span>
                          ) : (
                            "-"
                          )}
                        </td>
                        <td>{q.ac ? `${q.ac}%` : "65%"}</td>
                        <td>{q.pts || 25}</td>
                        <td className="mu">{r.due}</td>
                        <td>
                          <button
                            className="btn ghost"
                            onClick={() => {
                              if (r.q) {
                                setCurrentQ(r.q);
                                setState((s) => ({ ...s, att: null }));
                                setView("solve");
                              } else {
                                setView("problems");
                              }
                            }}
                          >
                            Practice
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="mu">
              Nothing due. Problems you fail or solve below Tier 3 come back here after 3, 7 and 21 days.
            </p>
          )}
        </section>
      </div>
    </div>
  );
}
