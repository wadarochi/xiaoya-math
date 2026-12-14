import { useCallback, useEffect, useMemo, useState } from 'react';
import { MistakesView } from './components/MistakesView';
import { OlympiadView } from './components/OlympiadView';
import { OralPracticeView } from './components/OralPracticeView';
import { ProfileHistoryView } from './components/ProfileHistoryView';
import { TopNav } from './components/TopNav';
import { BACKGROUND_SCENES, resolveBackgroundScene } from './data/themes';
import {
  clearGuestSessions,
  deleteServerMistake,
  fetchServerMastery,
  fetchServerMistakes,
  fetchServerSessions,
  loadGuestSessions,
  loadLocalGrade,
  loadLocalPrefs,
  loginAccount,
  logoutAccount,
  registerAccount,
  reviewServerMistake,
  saveGuestSessions,
  saveLocalGrade,
  saveLocalPrefs,
  submitServerSession,
  toggleServerMistakeMastered,
  updateServerPreferences,
  type GuestStoredSession,
} from './lib/api';
import type {
  ActiveTab,
  AttemptRecordRow,
  BackgroundSceneId,
  GradeLevel,
  MasteryRow,
  MistakeRow,
  OlympiadModuleId,
  OverviewStats,
  PracticeSessionRow,
  SafeUser,
  SessionSubmission,
  UserPreferences,
} from './types';

const EMPTY_STATS: OverviewStats = {
  sessionCount: 0,
  totalQuestions: 0,
  totalCorrect: 0,
  totalDurationSec: 0,
  todayQuestions: 0,
  todayCorrect: 0,
  todaySessions: 0,
  pendingMistakes: 0,
  totalStars: 0,
  touchedTopics: 0,
  streakDays: 0,
  dailyTrend: [],
};

function computeGuestAggregates(guestList: GuestStoredSession[]): {
  sessions: PracticeSessionRow[];
  attemptsMap: Record<number, AttemptRecordRow[]>;
  mistakes: MistakeRow[];
  masteryMap: Record<string, MasteryRow>;
  stats: OverviewStats;
} {
  const sessions: PracticeSessionRow[] = [];
  const attemptsMap: Record<number, AttemptRecordRow[]> = {};
  const mistakeByKey = new Map<string, MistakeRow>();
  const masteryMap: Record<string, MasteryRow> = {};

  let totalQuestions = 0;
  let totalCorrect = 0;
  let totalDurationSec = 0;
  let todayQuestions = 0;
  let todayCorrect = 0;
  let todaySessions = 0;
  const todayKey = new Date().toISOString().slice(0, 10);
  const trendMap = new Map<string, { totalCount: number; correctCount: number; sessionCount: number }>();

  let mistakeIdCounter = 1;

  for (const gs of guestList) {
    const total = gs.attempts.length;
    const correct = gs.attempts.filter((a) => a.isCorrect).length;
    const wrong = total - correct;
    const dateKey = gs.createdAt.slice(0, 10);

    sessions.push({
      id: gs.localId,
      mode: gs.mode,
      grade: gs.grade,
      module_id: gs.moduleId || '',
      topic_id: gs.topicId,
      topic_title: gs.topicTitle,
      total_count: total,
      correct_count: correct,
      wrong_count: wrong,
      duration_sec: gs.durationSec,
      qpm: gs.qpm ?? 0,
      created_at: gs.createdAt,
    });

    attemptsMap[gs.localId] = gs.attempts.map((a, idx) => ({
      id: gs.localId * 1000 + idx,
      session_id: gs.localId,
      question_index: a.questionIndex,
      source: a.source,
      grade: a.grade,
      module_id: a.moduleId || '',
      topic_id: a.topicId,
      tier: a.tier ?? 1,
      question_text: a.questionText,
      correct_answer: a.correctAnswer,
      user_answer: a.userAnswer,
      is_correct: a.isCorrect,
      hints_used: a.hintsUsed ?? 0,
      time_spent_ms: a.timeSpentMs,
      hints: a.hints ?? [],
      explanation: a.explanation,
      template_key: a.templateKey,
      created_at: gs.createdAt,
    }));

    totalQuestions += total;
    totalCorrect += correct;
    totalDurationSec += gs.durationSec;
    if (dateKey === todayKey) {
      todayQuestions += total;
      todayCorrect += correct;
      todaySessions += 1;
    }

    const curT = trendMap.get(dateKey) ?? { totalCount: 0, correctCount: 0, sessionCount: 0 };
    curT.totalCount += total;
    curT.correctCount += correct;
    curT.sessionCount += 1;
    trendMap.set(dateKey, curT);

    for (const a of gs.attempts) {
      if (!a.isCorrect) {
        const key = `${a.source}|${a.topicId}|${a.questionText}`;
        const existing = mistakeByKey.get(key);
        if (existing) {
          existing.wrong_count += 1;
          existing.user_last_answer = a.userAnswer;
          existing.mastered = false;
        } else {
          mistakeByKey.set(key, {
            id: mistakeIdCounter++,
            source: a.source,
            grade: a.grade,
            module_id: a.moduleId || '',
            topic_id: a.topicId,
            topic_title: gs.topicTitle,
            tier: a.tier ?? 1,
            question_text: a.questionText,
            correct_answer: a.correctAnswer,
            user_last_answer: a.userAnswer,
            hints: a.hints ?? [],
            explanation: a.explanation,
            template_key: a.templateKey,
            wrong_count: 1,
            correct_streak: 0,
            mastered: false,
            last_attempted_at: gs.createdAt,
            updated_at: gs.createdAt,
          });
        }
      }
      if (a.source === 'olympiad' && a.isCorrect && a.moduleId) {
        const prev = masteryMap[a.topicId];
        const tier = a.tier ?? 1;
        masteryMap[a.topicId] = {
          topic_id: a.topicId,
          grade: a.grade,
          module_id: a.moduleId as OlympiadModuleId,
          stars: Math.max(prev?.stars ?? 0, tier),
          solved_count: (prev?.solved_count ?? 0) + 1,
          best_tier: Math.max(prev?.best_tier ?? 0, tier),
          updated_at: gs.createdAt,
        };
      }
    }
  }

  const mistakes = Array.from(mistakeByKey.values());
  const totalStars = Object.values(masteryMap).reduce((sum, r) => sum + r.stars, 0);
  const dailyTrend = Array.from(trendMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .slice(-14)
    .map(([dateKey, v]) => ({ dateKey, ...v }));

  return {
    sessions,
    attemptsMap,
    mistakes,
    masteryMap,
    stats: {
      sessionCount: sessions.length,
      totalQuestions,
      totalCorrect,
      totalDurationSec,
      todayQuestions,
      todayCorrect,
      todaySessions,
      pendingMistakes: mistakes.filter((m) => !m.mastered).length,
      totalStars,
      touchedTopics: Object.keys(masteryMap).length,
      streakDays: todaySessions > 0 ? 1 : 0,
      dailyTrend,
    },
  };
}

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('oral');
  const [grade, setGrade] = useState<GradeLevel>(() => loadLocalGrade());
  const [preferences, setPreferences] = useState<UserPreferences>(() => loadLocalPrefs());
  const [bgFailed, setBgFailed] = useState(false);

  // Auth & Server-synced state
  const [user, setUser] = useState<SafeUser | null>(null);
  const [serverStats, setServerStats] = useState<OverviewStats>(EMPTY_STATS);
  const [serverSessions, setServerSessions] = useState<PracticeSessionRow[]>([]);
  const [serverMistakes, setServerMistakes] = useState<MistakeRow[]>([]);
  const [serverMasteryMap, setServerMasteryMap] = useState<Record<string, MasteryRow>>({});

  // Guest fallback state
  const [guestSessions, setGuestSessions] = useState<GuestStoredSession[]>(() => loadGuestSessions());
  const [guestMistakeOverrides, setGuestMistakeOverrides] = useState<
    Record<number, { mastered?: boolean; streak?: number; deleted?: boolean }>
  >({});

  // Sync Tailwind v4 .dark class and active dark palette on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (preferences.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    root.dataset.darkTheme = preferences.darkTheme || 'obsidian';
  }, [preferences.theme, preferences.darkTheme]);

  const activeScene = useMemo(
    () => resolveBackgroundScene(preferences.backgroundScene, preferences.theme),
    [preferences.backgroundScene, preferences.theme],
  );

  useEffect(() => {
    setBgFailed(false);
  }, [activeScene?.imageUrl]);

  const hydrateServerData = useCallback(async () => {
    const [sessRes, misRes, masRes] = await Promise.all([
      fetchServerSessions({ limit: 50 }),
      fetchServerMistakes(),
      fetchServerMastery(),
    ]);
    setServerSessions(sessRes.sessions);
    setServerMistakes(misRes.mistakes);
    const map: Record<string, MasteryRow> = {};
    for (const row of masRes.mastery) {
      map[row.topic_id] = row;
    }
    setServerMasteryMap(map);
    setServerStats(masRes.stats);
  }, []);

  const updatePreferences = useCallback(
    (patch: Partial<UserPreferences>) => {
      setPreferences((prev) => {
        const next = { ...prev, ...patch };
        saveLocalPrefs(next);
        if (user) {
          void updateServerPreferences({ preferences: next }).catch(() => {});
        }
        return next;
      });
    },
    [user],
  );

  const handleChangeGrade = useCallback(
    (nextGrade: GradeLevel) => {
      setGrade(nextGrade);
      saveLocalGrade(nextGrade);
      if (user) {
        void updateServerPreferences({ selectedGrade: nextGrade }).catch(() => {});
      }
    },
    [user],
  );

  const handleSelectBackgroundScene = useCallback(
    (sceneId: BackgroundSceneId) => {
      if (sceneId === 'auto' || sceneId === 'pure') {
        updatePreferences({ backgroundScene: sceneId });
        return;
      }
      const target = BACKGROUND_SCENES.find((s) => s.id === sceneId);
      if (target) {
        updatePreferences({
          backgroundScene: sceneId,
          theme: target.mode,
        });
      }
    },
    [updatePreferences],
  );

  const handleRegister = async (params: {
    username: string;
    displayName: string;
    password: string;
    importGuest: boolean;
  }) => {
    const res = await registerAccount({
      username: params.username,
      displayName: params.displayName,
      password: params.password,
      selectedGrade: grade,
      preferences,
      guestSessions: params.importGuest ? guestSessions : [],
    });
    if (params.importGuest) {
      clearGuestSessions();
      setGuestSessions([]);
    }
    setUser(res.user);
    setServerStats(res.stats);
    setGrade(res.user.selectedGrade);
    setPreferences(res.user.preferences);
    saveLocalPrefs(res.user.preferences);
    await hydrateServerData();
  };

  const handleLogin = async (params: {
    username: string;
    password: string;
    importGuest: boolean;
  }) => {
    const res = await loginAccount({
      username: params.username,
      password: params.password,
      guestSessions: params.importGuest ? guestSessions : [],
    });
    if (params.importGuest) {
      clearGuestSessions();
      setGuestSessions([]);
    }
    setUser(res.user);
    setServerStats(res.stats);
    setGrade(res.user.selectedGrade);
    setPreferences(res.user.preferences);
    saveLocalPrefs(res.user.preferences);
    await hydrateServerData();
  };

  const handleLogout = async () => {
    await logoutAccount();
    setUser(null);
    setServerSessions([]);
    setServerMistakes([]);
    setServerMasteryMap({});
    setServerStats(EMPTY_STATS);
  };

  const handleSaveSession = useCallback(
    async (submission: SessionSubmission) => {
      if (user) {
        const res = await submitServerSession(submission);
        setServerStats(res.stats);
        await hydrateServerData();
      } else {
        const entry: GuestStoredSession = {
          ...submission,
          localId: Date.now(),
          createdAt: new Date().toISOString(),
        };
        setGuestSessions((prev) => {
          const next = [entry, ...prev].slice(0, 60);
          saveGuestSessions(next);
          return next;
        });
      }
    },
    [user, hydrateServerData],
  );

  const guestComputed = useMemo(() => computeGuestAggregates(guestSessions), [guestSessions]);

  const effectiveMistakes = useMemo(() => {
    if (user) return serverMistakes;
    return guestComputed.mistakes
      .filter((m) => !guestMistakeOverrides[m.id]?.deleted)
      .map((m) => {
        const ov = guestMistakeOverrides[m.id];
        if (!ov) return m;
        return {
          ...m,
          mastered: ov.mastered ?? m.mastered,
          correct_streak: ov.streak ?? m.correct_streak,
        };
      });
  }, [user, serverMistakes, guestComputed.mistakes, guestMistakeOverrides]);

  const effectiveStats = user ? serverStats : guestComputed.stats;
  const effectiveSessions = user ? serverSessions : guestComputed.sessions;
  const effectiveMasteryMap = user ? serverMasteryMap : guestComputed.masteryMap;

  const handleReviewMistake = async (id: number, isCorrect: boolean, userAnswer: string) => {
    if (user) {
      const res = await reviewServerMistake(id, isCorrect, userAnswer);
      setServerStats(res.stats);
      setServerMistakes((prev) => prev.map((m) => (m.id === id ? res.mistake : m)));
    } else {
      setGuestMistakeOverrides((prev) => {
        const curr = prev[id];
        const nextStreak = isCorrect ? (curr?.streak ?? 0) + 1 : 0;
        return {
          ...prev,
          [id]: {
            ...curr,
            streak: nextStreak,
            mastered: nextStreak >= 2 ? true : isCorrect ? curr?.mastered : false,
          },
        };
      });
    }
  };

  const handleToggleMistakeMastered = async (id: number, mastered: boolean) => {
    if (user) {
      const res = await toggleServerMistakeMastered(id, mastered);
      setServerStats(res.stats);
      setServerMistakes((prev) => prev.map((m) => (m.id === id ? { ...m, mastered } : m)));
    } else {
      setGuestMistakeOverrides((prev) => ({
        ...prev,
        [id]: { ...prev[id], mastered },
      }));
    }
  };

  const handleDeleteMistake = async (id: number) => {
    if (user) {
      const res = await deleteServerMistake(id);
      setServerStats(res.stats);
      setServerMistakes((prev) => prev.filter((m) => m.id !== id));
    } else {
      setGuestMistakeOverrides((prev) => ({
        ...prev,
        [id]: { ...prev[id], deleted: true },
      }));
    }
  };

  return (
    <div className="relative min-h-screen flex flex-col text-[var(--tw-text)]">
      {/* Watercolor Storybook Scene Layer + Adaptive Scrim */}
      <div
        aria-hidden="true"
        className="fixed inset-0 -z-10 overflow-hidden transition-colors duration-300"
        style={{
          background: activeScene ? activeScene.fallbackGradient : 'var(--tw-bg)',
        }}
      >
        {activeScene && !bgFailed && (
          <>
            <img
              src={activeScene.imageUrl}
              alt=""
              referrerPolicy="no-referrer"
              onError={() => setBgFailed(true)}
              className="h-full w-full object-cover object-center select-none transition-opacity duration-500"
            />
            <div
              className="absolute inset-0 transition-opacity duration-300"
              style={{ background: 'var(--tw-scrim)' }}
            />
          </>
        )}
      </div>

      <TopNav
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        user={user}
        theme={preferences.theme}
        darkTheme={preferences.darkTheme}
        backgroundScene={preferences.backgroundScene}
        activeSceneName={activeScene?.name ?? null}
        onSelectLight={() =>
          updatePreferences({
            theme: 'light',
            ...(preferences.backgroundScene !== 'pure' && preferences.backgroundScene !== 'auto'
              ? { backgroundScene: 'auto' }
              : {}),
          })
        }
        onSelectDarkTheme={(darkTheme) =>
          updatePreferences({
            theme: 'dark',
            darkTheme,
            ...(preferences.backgroundScene === 'morning-meadow' ||
            preferences.backgroundScene === 'sunny-bookhouse'
              ? { backgroundScene: 'auto' }
              : {}),
          })
        }
        onSelectBackgroundScene={handleSelectBackgroundScene}
      />

      <main className="flex-1 pb-10">
        {activeTab === 'oral' && (
          <OralPracticeView
            grade={grade}
            onChangeGrade={handleChangeGrade}
            preferences={preferences}
            onUpdatePreferences={updatePreferences}
            user={user}
            stats={effectiveStats}
            onSaveSession={handleSaveSession}
          />
        )}

        {activeTab === 'olympiad' && (
          <OlympiadView
            grade={grade}
            onChangeGrade={handleChangeGrade}
            preferences={preferences}
            masteryMap={effectiveMasteryMap}
            onSaveSession={handleSaveSession}
          />
        )}

        {activeTab === 'mistakes' && (
          <MistakesView
            mistakes={effectiveMistakes}
            preferences={preferences}
            onReviewMistake={handleReviewMistake}
            onToggleMastered={handleToggleMistakeMastered}
            onDeleteMistake={handleDeleteMistake}
          />
        )}

        {activeTab === 'profile' && (
          <ProfileHistoryView
            user={user}
            grade={grade}
            stats={effectiveStats}
            sessions={effectiveSessions}
            masteryMap={effectiveMasteryMap}
            guestSessionCount={guestSessions.length}
            guestAttemptsMap={guestComputed.attemptsMap}
            onRegister={handleRegister}
            onLogin={handleLogin}
            onLogout={handleLogout}
          />
        )}
      </main>
    </div>
  );
}
