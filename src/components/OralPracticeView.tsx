import {
  Award,
  CheckCircle2,
  Clock,
  Compass,
  PenTool,
  RotateCcw,
  Star,
  Timer,
  Volume2,
  VolumeX,
  XCircle,
  Zap,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { isAnswerEquivalent } from '../lib/mathUtils';
import {
  generateNumberSenseDaily,
  generateOralBatch,
  generateOralProblem,
  getDailyTitleReward,
  getOralTopicsByGrade,
  STAGE_META,
} from '../lib/oralEngine';
import { playCorrectSound, playFinishFanfare, playWrongSound } from '../lib/sound';
import type {
  AttemptDraft,
  CalculationStage,
  GradeLevel,
  OralProblem,
  OverviewStats,
  SafeUser,
  SessionSubmission,
  UserPreferences,
} from '../types';
import { ScratchpadCanvas } from './ScratchpadCanvas';

interface OralPracticeViewProps {
  grade: GradeLevel;
  onChangeGrade: (grade: GradeLevel) => void;
  preferences: UserPreferences;
  onUpdatePreferences: (patch: Partial<UserPreferences>) => void;
  user: SafeUser | null;
  stats: OverviewStats;
  onSaveSession: (submission: SessionSubmission) => Promise<void>;
}

type PracticeMode = 'oral_daily' | 'oral_free' | 'oral_timed';

const GRADES: GradeLevel[] = [1, 2, 3, 4, 5, 6];
const GRADE_NAMES: Record<GradeLevel, string> = {
  1: '一年级',
  2: '二年级',
  3: '三年级',
  4: '四年级',
  5: '五年级',
  6: '六年级',
};

const STAGE_ORDER: CalculationStage[] = ['explore', 'sail', 'canyon'];

export function OralPracticeView({
  grade,
  onChangeGrade,
  preferences,
  onUpdatePreferences,
  user,
  stats,
  onSaveSession,
}: OralPracticeViewProps) {
  const topics = useMemo(() => getOralTopicsByGrade(grade), [grade]);
  const [mode, setMode] = useState<PracticeMode>('oral_daily');
  const [topicId, setTopicId] = useState<string>(() => topics[0]?.id ?? 'g5_mix');
  const [targetCount, setTargetCount] = useState<number>(18);
  const [timeLimitSec, setTimeLimitSec] = useState<number>(120);
  const [showScratchpad, setShowScratchpad] = useState(false);

  const [problems, setProblems] = useState<OralProblem[]>(() => generateNumberSenseDaily(grade));
  const [currentIdx, setCurrentIdx] = useState(0);
  const [inputVal, setInputVal] = useState('');
  const [attempts, setAttempts] = useState<AttemptDraft[]>([]);
  const [feedback, setFeedback] = useState<{
    isCorrect: boolean;
    expected: string;
    explanation: string;
  } | null>(null);
  const [shaking, setShaking] = useState(false);
  const [finished, setFinished] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveNotice, setSaveNotice] = useState<string | null>(null);

  const [elapsedSec, setElapsedSec] = useState(0);
  const [remainingSec, setRemainingSec] = useState(120);
  const [timerActive, setTimerActive] = useState(false);
  const questionStartRef = useRef<number>(Date.now());
  const inputRef = useRef<HTMLInputElement | null>(null);
  const finishedRef = useRef(false);
  const prevGradeRef = useRef<GradeLevel>(grade);

  const activeTopic = useMemo(
    () => topics.find((t) => t.id === topicId) ?? topics[0],
    [topics, topicId],
  );

  const resetSession = useCallback(
    (
      nextGrade: GradeLevel,
      nextTopicId: string,
      nextMode: PracticeMode,
      nextCount: number,
      nextLimit: number,
      customProblems?: OralProblem[],
    ) => {
      const batch =
        customProblems ??
        (nextMode === 'oral_daily'
          ? generateNumberSenseDaily(nextGrade)
          : generateOralBatch(nextTopicId, nextMode === 'oral_timed' ? 60 : nextCount));
      setProblems(batch);
      setCurrentIdx(0);
      setInputVal('');
      setAttempts([]);
      setFeedback(null);
      setFinished(false);
      finishedRef.current = false;
      setSaveNotice(null);
      setElapsedSec(0);
      setRemainingSec(nextLimit);
      setTimerActive(false);
      questionStartRef.current = Date.now();
      setTimeout(() => inputRef.current?.focus(), 40);
    },
    [],
  );

  // Sync problems & topic whenever grade changes
  useEffect(() => {
    if (prevGradeRef.current !== grade) {
      prevGradeRef.current = grade;
      const first = getOralTopicsByGrade(grade)[0];
      const nextTopic = first?.id ?? topicId;
      setTopicId(nextTopic);
      resetSession(grade, nextTopic, mode, targetCount, timeLimitSec);
    }
  }, [grade, topicId, mode, targetCount, timeLimitSec, resetSession]);

  const finishAndSave = useCallback(
    async (finalAttempts: AttemptDraft[], finalDuration: number) => {
      if (finishedRef.current) return;
      finishedRef.current = true;
      setFinished(true);
      setTimerActive(false);
      playFinishFanfare(preferences.soundEnabled);

      if (finalAttempts.length === 0) return;
      const correctCount = finalAttempts.filter((a) => a.isCorrect).length;
      const safeDuration = Math.max(1, finalDuration);
      const qpm = Math.round((correctCount / (safeDuration / 60)) * 10) / 10;

      const sessionTopicId = mode === 'oral_daily' ? `g${grade}_daily` : (activeTopic?.id ?? topicId);
      const sessionTopicTitle =
        mode === 'oral_daily'
          ? `${GRADE_NAMES[grade]} · 数感小超市每日一练（12口算+4竖式+2脱式）`
          : (activeTopic?.title ?? '口算练习');

      setSaving(true);
      try {
        await onSaveSession({
          mode,
          grade,
          topicId: sessionTopicId,
          topicTitle: sessionTopicTitle,
          durationSec: safeDuration,
          qpm,
          attempts: finalAttempts,
        });
        setSaveNotice(user ? '本次逐题记录已保存至服务端数据库' : '已暂存本地，登录后可同步至服务端数据库');
      } catch (err) {
        setSaveNotice(err instanceof Error ? err.message : '保存记录失败');
      } finally {
        setSaving(false);
      }
    },
    [activeTopic, grade, mode, onSaveSession, preferences.soundEnabled, topicId, user],
  );

  // Timer tick
  useEffect(() => {
    if (!timerActive || finished) return;
    const id = window.setInterval(() => {
      setElapsedSec((prev) => prev + 1);
      if (mode === 'oral_timed') {
        setRemainingSec((prev) => {
          if (prev <= 1) {
            window.clearInterval(id);
            void finishAndSave(attempts, timeLimitSec);
            return 0;
          }
          return prev - 1;
        });
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerActive, finished, mode, attempts, timeLimitSec, finishAndSave]);

  const currentProblem = problems[currentIdx];

  const handleSubmit = useCallback(() => {
    if (finished || !currentProblem) return;
    const trimmed = inputVal.trim();
    if (!trimmed) return;

    if (!timerActive) {
      setTimerActive(true);
    }

    const isCorrect = isAnswerEquivalent(trimmed, currentProblem.correctAnswer);
    const timeSpentMs = Math.max(150, Date.now() - questionStartRef.current);

    const nextAttempt: AttemptDraft = {
      questionIndex: attempts.length + 1,
      source: 'oral',
      grade,
      topicId: currentProblem.topicId,
      questionText: currentProblem.questionText,
      correctAnswer: currentProblem.correctAnswer,
      userAnswer: trimmed,
      isCorrect,
      timeSpentMs,
      explanation: currentProblem.explanation,
      templateKey: currentProblem.templateKey,
    };

    const nextAttempts = [...attempts, nextAttempt];
    setAttempts(nextAttempts);

    if (isCorrect) {
      playCorrectSound(preferences.soundEnabled);
    } else {
      playWrongSound(preferences.soundEnabled);
      setShaking(true);
      setTimeout(() => setShaking(false), 200);
    }

    setFeedback({
      isCorrect,
      expected: currentProblem.correctAnswer,
      explanation: currentProblem.explanation,
    });
    setInputVal('');

    const isLastFixed =
      (mode === 'oral_daily' || mode === 'oral_free') && currentIdx + 1 >= problems.length;
    if (isLastFixed) {
      setTimeout(() => {
        void finishAndSave(nextAttempts, Math.max(1, elapsedSec));
      }, isCorrect ? 260 : 950);
      return;
    }

    // In timed mode, append more questions if running low
    if (mode === 'oral_timed' && currentIdx + 5 >= problems.length) {
      setProblems((prev) => [...prev, generateOralProblem(topicId)]);
    }

    setTimeout(
      () => {
        setCurrentIdx((idx) => idx + 1);
        questionStartRef.current = Date.now();
        if (isCorrect) {
          setFeedback(null);
        }
        inputRef.current?.focus();
      },
      isCorrect ? 240 : 1100,
    );
  }, [
    attempts,
    currentIdx,
    currentProblem,
    elapsedSec,
    finishAndSave,
    finished,
    grade,
    inputVal,
    mode,
    preferences.soundEnabled,
    problems.length,
    timerActive,
    topicId,
  ]);

  const handleRetryWrongOnes = () => {
    const wrongList = attempts.filter((a) => !a.isCorrect);
    if (wrongList.length === 0) return;
    const rebuilt: OralProblem[] = wrongList.map((w, idx) => ({
      id: `retry_${idx}_${Date.now()}`,
      grade: w.grade,
      topicId: w.topicId,
      topicTitle: '本轮错题重练',
      questionText: w.questionText,
      correctAnswer: w.correctAnswer,
      answerHint:
        w.correctAnswer.includes('/') ? '最简分数如 3/4' : w.correctAnswer.includes('余') ? '如 7余2' : '整数或小数',
      explanation: w.explanation,
      templateKey: w.templateKey,
      stage: problems[w.questionIndex - 1]?.stage,
      stageLabel: problems[w.questionIndex - 1]?.stageLabel,
      stageNote: problems[w.questionIndex - 1]?.stageNote,
    }));
    setMode('oral_free');
    resetSession(grade, topicId, 'oral_free', rebuilt.length, timeLimitSec, rebuilt);
  };

  const correctCount = attempts.filter((a) => a.isCorrect).length;
  const accuracy = attempts.length > 0 ? Math.round((correctCount / attempts.length) * 100) : 0;
  const formatClock = (sec: number) =>
    `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;

  // Stage breakdown for Daily 18-question challenge
  const dailyStageSummary = useMemo(() => {
    if (mode !== 'oral_daily') return [];
    return STAGE_ORDER.map((stageKey) => {
      const indices: number[] = [];
      problems.forEach((p, idx) => {
        if ((p.stage ?? 'explore') === stageKey) indices.push(idx);
      });
      const answered = indices.filter((idx) => attempts[idx] !== undefined);
      const right = answered.filter((idx) => attempts[idx]?.isCorrect).length;
      return {
        stage: stageKey,
        meta: STAGE_META[stageKey],
        indices,
        total: indices.length,
        right,
      };
    });
  }, [mode, problems, attempts]);

  const dailyReward = useMemo(
    () => getDailyTitleReward(correctCount, attempts.length || problems.length, Math.max(1, elapsedSec)),
    [correctCount, attempts.length, problems.length, elapsedSec],
  );

  const activeStage = currentProblem?.stage ?? 'explore';
  const isScratchRecommended = activeStage === 'sail' || activeStage === 'canyon';

  return (
    <div className="mx-auto max-w-[1360px] px-4 sm:px-6 lg:px-8 py-4 lg:py-5 space-y-4">
      {/* Top Context Toolbar */}
      <div className="relative z-20 flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-[var(--tw-border)] tw-glass-card px-3 py-2">
        <div className="flex flex-wrap items-center gap-2">
          {/* Grade Segmented Switch */}
          <div className="flex items-center gap-0.5 rounded-lg border border-[var(--tw-border)] bg-[var(--tw-elevated)] p-0.5">
            {GRADES.map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => onChangeGrade(g)}
                className={`rounded-md px-2 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  grade === g
                    ? 'bg-[var(--tw-surface)] text-[var(--tw-accent-text)] shadow-xs'
                    : 'text-[var(--tw-text-muted)] hover:text-[var(--tw-text)]'
                }`}
              >
                {g}年级
              </button>
            ))}
          </div>

          {/* Practice Mode Segmented Switch */}
          <div className="flex items-center gap-0.5 rounded-lg border border-[var(--tw-border)] bg-[var(--tw-elevated)] p-0.5">
            <button
              type="button"
              onClick={() => {
                setMode('oral_daily');
                resetSession(grade, topicId, 'oral_daily', targetCount, timeLimitSec);
              }}
              className={`rounded-md px-2.5 py-1 text-xs font-medium whitespace-nowrap cursor-pointer transition-colors ${
                mode === 'oral_daily'
                  ? 'bg-[var(--tw-surface)] text-[var(--tw-accent-text)] shadow-xs'
                  : 'text-[var(--tw-text-muted)] hover:text-[var(--tw-text)]'
              }`}
            >
              数感每日一练（18题）
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('oral_free');
                resetSession(grade, topicId, 'oral_free', targetCount, timeLimitSec);
              }}
              className={`rounded-md px-2.5 py-1 text-xs font-medium whitespace-nowrap cursor-pointer transition-colors ${
                mode === 'oral_free'
                  ? 'bg-[var(--tw-surface)] text-[var(--tw-accent-text)] shadow-xs'
                  : 'text-[var(--tw-text-muted)] hover:text-[var(--tw-text)]'
              }`}
            >
              专题刷题
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('oral_timed');
                resetSession(grade, topicId, 'oral_timed', targetCount, timeLimitSec);
              }}
              className={`rounded-md px-2.5 py-1 text-xs font-medium whitespace-nowrap cursor-pointer transition-colors ${
                mode === 'oral_timed'
                  ? 'bg-[var(--tw-surface)] text-[var(--tw-accent-text)] shadow-xs'
                  : 'text-[var(--tw-text-muted)] hover:text-[var(--tw-text)]'
              }`}
            >
              限时冲刺
            </button>
          </div>

          {/* Topic & Volume Controls for Free / Timed modes */}
          {mode !== 'oral_daily' && (
            <>
              <select
                aria-label="选择计算专题"
                value={activeTopic?.id ?? topicId}
                onChange={(e) => {
                  const nextId = e.target.value;
                  setTopicId(nextId);
                  resetSession(grade, nextId, mode, targetCount, timeLimitSec);
                }}
                className="max-w-[210px] sm:max-w-[250px] truncate rounded-lg border border-[var(--tw-border)] bg-[var(--tw-surface)] px-2.5 py-1.5 text-xs sm:text-sm font-medium text-[var(--tw-text)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--tw-accent)] cursor-pointer"
              >
                {topics.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.title}
                  </option>
                ))}
              </select>

              {mode === 'oral_free' ? (
                <select
                  aria-label="选择题量"
                  value={targetCount}
                  onChange={(e) => {
                    const c = Number(e.target.value);
                    setTargetCount(c);
                    resetSession(grade, topicId, 'oral_free', c, timeLimitSec);
                  }}
                  className="rounded-lg border border-[var(--tw-border)] bg-[var(--tw-surface)] px-2 py-1.5 text-xs font-medium text-[var(--tw-text-secondary)] cursor-pointer"
                >
                  <option value={10}>10 题</option>
                  <option value={18}>18 题</option>
                  <option value={20}>20 题</option>
                  <option value={30}>30 题</option>
                </select>
              ) : (
                <select
                  aria-label="选择限时时长"
                  value={timeLimitSec}
                  onChange={(e) => {
                    const s = Number(e.target.value);
                    setTimeLimitSec(s);
                    resetSession(grade, topicId, 'oral_timed', targetCount, s);
                  }}
                  className="rounded-lg border border-[var(--tw-border)] bg-[var(--tw-surface)] px-2 py-1.5 text-xs font-medium text-[var(--tw-text-secondary)] cursor-pointer"
                >
                  <option value={60}>1 分钟冲刺</option>
                  <option value={120}>2 分钟冲刺</option>
                  <option value={180}>3 分钟冲刺</option>
                </select>
              )}
            </>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => onUpdatePreferences({ soundEnabled: !preferences.soundEnabled })}
            aria-label={preferences.soundEnabled ? '关闭音效' : '开启音效'}
            className="inline-flex items-center justify-center rounded-lg border border-[var(--tw-border)] bg-[var(--tw-surface)] p-1.5 text-[var(--tw-text-secondary)] hover:bg-[var(--tw-hover)] cursor-pointer"
          >
            {preferences.soundEnabled ? (
              <Volume2 className="h-3.5 w-3.5" />
            ) : (
              <VolumeX className="h-3.5 w-3.5 text-[var(--tw-text-muted)]" />
            )}
          </button>
          <button
            type="button"
            onClick={() => resetSession(grade, topicId, mode, targetCount, timeLimitSec)}
            className="inline-flex items-center gap-1 rounded-lg border border-[var(--tw-border)] bg-[var(--tw-surface)] px-2.5 py-1.5 text-xs font-medium text-[var(--tw-text-secondary)] hover:bg-[var(--tw-hover)] whitespace-nowrap cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>换一套题</span>
          </button>
        </div>
      </div>

      {/* Main 8:4 Two-Column Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Left 8 Columns: Primary Practice Stage */}
        <section className="lg:col-span-8 flex flex-col">
          {!finished && currentProblem ? (
            <div className="flex-1 rounded-2xl border border-[var(--tw-border)] tw-glass-card p-6 sm:p-8 min-h-[460px] flex flex-col justify-between gap-6">
              {/* Header metadata line (clean typography, zero decorative pills) */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--tw-border-subtle)] pb-3.5">
                <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--tw-text-muted)]">
                  <span className="font-semibold text-[var(--tw-text-secondary)]">
                    {GRADE_NAMES[grade]}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-semibold text-[var(--tw-accent-text)]">
                    {mode === 'oral_daily'
                      ? currentProblem.stageLabel ?? STAGE_META[activeStage].fullTitle
                      : activeTopic?.title}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">
                    {mode === 'oral_timed'
                      ? `已完成 ${attempts.length} 题`
                      : `第 ${currentIdx + 1} / ${problems.length} 题`}
                  </span>
                </div>

                <div className="flex items-center gap-3 font-mono text-xs tabular-nums">
                  <button
                    type="button"
                    onClick={() => setShowScratchpad((v) => !v)}
                    className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 font-sans text-xs font-medium transition-colors cursor-pointer ${
                      showScratchpad
                        ? 'border-[var(--tw-accent)] bg-[var(--tw-accent-soft)] text-[var(--tw-accent-text)]'
                        : 'border-[var(--tw-border)] bg-[var(--tw-surface)] text-[var(--tw-text-secondary)] hover:bg-[var(--tw-hover)]'
                    }`}
                  >
                    <PenTool className="h-3 w-3" />
                    <span>{showScratchpad ? '收起草稿纸' : '电子草稿纸'}</span>
                  </button>

                  {mode === 'oral_timed' ? (
                    <span
                      className={`inline-flex items-center gap-1 font-semibold ${
                        remainingSec <= 15
                          ? 'text-[var(--tw-danger)]'
                          : 'text-[var(--tw-accent-text)]'
                      }`}
                    >
                      <Timer className="h-3.5 w-3.5" />
                      <span>剩余 {formatClock(remainingSec)}</span>
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-[var(--tw-text-muted)]">
                      <Clock className="h-3.5 w-3.5" />
                      <span>{formatClock(elapsedSec)}</span>
                    </span>
                  )}

                  {mode === 'oral_timed' && attempts.length > 0 && (
                    <button
                      type="button"
                      onClick={() => void finishAndSave(attempts, Math.max(1, elapsedSec))}
                      className="text-xs font-sans font-medium text-[var(--tw-accent-text)] hover:underline cursor-pointer"
                    >
                      提前交卷
                    </button>
                  )}
                </div>
              </div>

              {/* Center Equation Display */}
              <div className="flex-1 flex flex-col items-center justify-center py-4 space-y-6 text-center">
                <p className="text-xs sm:text-sm text-[var(--tw-text-muted)] max-w-xl">
                  {isScratchRecommended ? (
                    <span className="text-[var(--tw-warm)] font-medium">
                      {currentProblem.stageNote ?? '请在草稿纸上列竖式或分步演算，页面填写最终答案'}
                    </span>
                  ) : (
                    <span>
                      {mode === 'oral_daily'
                        ? STAGE_META[activeStage].note
                        : activeTopic?.subtitle}{' '}
                      · {currentProblem.answerHint}
                    </span>
                  )}
                </p>

                <div
                  className={`font-mono font-bold tracking-tight text-[var(--tw-text)] tabular-nums leading-snug break-words max-w-full ${
                    currentProblem.questionText.length > 20
                      ? 'text-2xl sm:text-4xl'
                      : 'text-3xl sm:text-5xl'
                  }`}
                >
                  {currentProblem.questionText}
                </div>

                {/* Answer Input Form (Native Keyboard Only) */}
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleSubmit();
                  }}
                  className={`flex items-center justify-center gap-2.5 w-full max-w-sm ${
                    shaking ? 'animate-key-shake' : ''
                  }`}
                >
                  <input
                    ref={inputRef}
                    type="text"
                    inputMode={
                      currentProblem.answerHint.includes('分数') ||
                      currentProblem.answerHint.includes('余')
                        ? 'text'
                        : 'decimal'
                    }
                    enterKeyHint="done"
                    autoComplete="off"
                    value={inputVal}
                    onChange={(e) => {
                      if (!timerActive && e.target.value.length > 0) setTimerActive(true);
                      setInputVal(e.target.value);
                    }}
                    placeholder={isScratchRecommended ? '草稿纸算好后填答案...' : '输入答案...'}
                    aria-label="输入计算答案"
                    className="flex-1 h-12 sm:h-14 rounded-xl border border-[var(--tw-border)] bg-[var(--tw-surface)] px-4 text-center font-mono text-2xl font-bold text-[var(--tw-text)] tabular-nums focus:outline-none focus:ring-2 focus:ring-[var(--tw-accent)]"
                  />
                  <button
                    type="submit"
                    className="h-12 sm:h-14 px-5 rounded-xl bg-[var(--tw-accent)] text-[var(--tw-accent-fg)] hover:bg-[var(--tw-accent-hover)] font-semibold text-sm sm:text-base transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    提交
                  </button>
                </form>

                {/* Inline Dual-Coded Feedback */}
                <div className="min-h-12 flex items-center justify-center">
                  {feedback && (
                    <div
                      className={`inline-flex flex-col items-center gap-1 rounded-xl px-4 py-2 text-sm ${
                        feedback.isCorrect
                          ? 'bg-[var(--tw-accent-soft)] text-[var(--tw-accent-text)]'
                          : 'bg-[var(--tw-danger-soft)] text-[var(--tw-danger)]'
                      }`}
                    >
                      <div className="inline-flex items-center gap-1.5 font-semibold">
                        {feedback.isCorrect ? (
                          <>
                            <CheckCircle2 className="h-4 w-4" />
                            <span>回答正确</span>
                          </>
                        ) : (
                          <>
                            <XCircle className="h-4 w-4" />
                            <span>正确答案：{feedback.expected}</span>
                          </>
                        )}
                      </div>
                      {!feedback.isCorrect && (
                        <p className="text-xs text-[var(--tw-text-secondary)] max-w-md">
                          {feedback.explanation}
                        </p>
                      )}
                    </div>
                  )}
                </div>

                {/* Optional Collapsible On-Screen Scratchpad */}
                {showScratchpad && (
                  <div className="w-full text-left pt-1">
                    <ScratchpadCanvas resetSignal={currentProblem.id} />
                  </div>
                )}
              </div>

              <div className="pt-3 border-t border-[var(--tw-border-subtle)] text-center text-xs text-[var(--tw-text-muted)]">
                竖式与脱式题可在纸质草稿纸或「电子草稿纸」上演算，输入最终结果按 Enter 提交
              </div>
            </div>
          ) : (
            /* Session Completion Summary Card */
            <div className="rounded-2xl border border-[var(--tw-border)] tw-glass-card p-6 sm:p-8 space-y-6">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--tw-border-subtle)] pb-4">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h2 className="font-display text-2xl font-bold text-[var(--tw-text)]">
                      {mode === 'oral_daily' ? '数感每日一练通关' : '本轮计算练习完成'}
                    </h2>
                    {mode === 'oral_daily' && (
                      <span className="inline-flex items-center gap-1 text-sm font-semibold text-[var(--tw-warm)]">
                        <Award className="h-4 w-4" />
                        <span>称号：{dailyReward.title}</span>
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-[var(--tw-text-muted)]">
                    {GRADE_NAMES[grade]} ·{' '}
                    {mode === 'oral_daily' ? '12 口算 + 4 竖式 + 2 脱式' : activeTopic?.title} ·{' '}
                    {saving ? '正在保存到服务端...' : saveNotice || '已完成统计'}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {attempts.some((a) => !a.isCorrect) && (
                    <button
                      type="button"
                      onClick={handleRetryWrongOnes}
                      className="rounded-xl border border-[var(--tw-border)] bg-[var(--tw-surface)] px-4 py-2 text-sm font-medium text-[var(--tw-text)] hover:bg-[var(--tw-hover)] cursor-pointer whitespace-nowrap"
                    >
                      只练本轮错题
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => resetSession(grade, topicId, mode, targetCount, timeLimitSec)}
                    className="rounded-xl bg-[var(--tw-accent)] px-4 py-2 text-sm font-semibold text-[var(--tw-accent-fg)] hover:bg-[var(--tw-accent-hover)] cursor-pointer whitespace-nowrap"
                  >
                    再来一套
                  </button>
                </div>
              </div>

              {/* Metrics Strip */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="rounded-xl border border-[var(--tw-border-subtle)] bg-[var(--tw-surface)]/80 p-3.5">
                  <div className="text-xs text-[var(--tw-text-muted)]">收获星星</div>
                  <div className="mt-1 font-mono text-2xl font-bold text-[var(--tw-warm)] tabular-nums inline-flex items-center gap-1">
                    <Star className="h-5 w-5 fill-[var(--tw-warm)] text-[var(--tw-warm)]" />
                    <span>
                      {correctCount}/{attempts.length}
                    </span>
                  </div>
                </div>
                <div className="rounded-xl border border-[var(--tw-border-subtle)] bg-[var(--tw-surface)]/80 p-3.5">
                  <div className="text-xs text-[var(--tw-text-muted)]">正确率</div>
                  <div className="mt-1 font-mono text-2xl font-bold text-[var(--tw-accent-text)] tabular-nums">
                    {accuracy}%
                  </div>
                </div>
                <div className="rounded-xl border border-[var(--tw-border-subtle)] bg-[var(--tw-surface)]/80 p-3.5">
                  <div className="text-xs text-[var(--tw-text-muted)]">总用时</div>
                  <div className="mt-1 font-mono text-2xl font-bold text-[var(--tw-text)] tabular-nums">
                    {formatClock(Math.max(1, elapsedSec))}
                  </div>
                </div>
                <div className="rounded-xl border border-[var(--tw-border-subtle)] bg-[var(--tw-surface)]/80 p-3.5">
                  <div className="text-xs text-[var(--tw-text-muted)]">速度（题/分）</div>
                  <div className="mt-1 font-mono text-2xl font-bold text-[var(--tw-text)] tabular-nums">
                    {Math.round((correctCount / (Math.max(1, elapsedSec) / 60)) * 10) / 10}
                  </div>
                </div>
              </div>

              {/* 3-Stage Summary for Daily Mode */}
              {mode === 'oral_daily' && dailyStageSummary.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {dailyStageSummary.map(({ stage, meta, right, total }) => (
                    <div
                      key={stage}
                      className="rounded-xl border border-[var(--tw-border-subtle)] bg-[var(--tw-elevated)]/55 px-4 py-3 flex items-center justify-between"
                    >
                      <div>
                        <div className="text-xs text-[var(--tw-text-muted)]">{meta.badge}</div>
                        <div className="text-sm font-semibold text-[var(--tw-text)]">
                          {meta.name}
                        </div>
                      </div>
                      <div className="font-mono text-base font-bold tabular-nums text-[var(--tw-accent-text)]">
                        {right} / {total}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Full Per-Question Breakdown */}
              <div className="space-y-2.5">
                <h3 className="text-sm font-semibold text-[var(--tw-text-secondary)]">
                  本轮逐题对错明细
                </h3>
                <div className="divide-y divide-[var(--tw-border-subtle)] rounded-xl border border-[var(--tw-border)] bg-[var(--tw-surface)]/75 overflow-hidden max-h-[380px] overflow-y-auto">
                  {attempts.map((a) => {
                    const probStage = problems[a.questionIndex - 1]?.stage;
                    const stageTag = probStage ? STAGE_META[probStage].name : '';
                    return (
                      <div
                        key={a.questionIndex}
                        className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-sm"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="font-mono text-xs text-[var(--tw-text-muted)] tabular-nums w-6">
                            #{a.questionIndex}
                          </span>
                          {mode === 'oral_daily' && stageTag && (
                            <span className="text-[11px] text-[var(--tw-text-muted)] shrink-0">
                              [{stageTag}]
                            </span>
                          )}
                          <span className="font-mono font-medium text-[var(--tw-text)]">
                            {a.questionText}
                          </span>
                        </div>
                        <div className="flex items-center gap-3 font-mono text-xs tabular-nums">
                          <span
                            className={
                              a.isCorrect
                                ? 'text-[var(--tw-accent-text)] font-semibold'
                                : 'text-[var(--tw-danger)] line-through'
                            }
                          >
                            答：{a.userAnswer}
                          </span>
                          {!a.isCorrect && (
                            <span className="text-[var(--tw-accent-text)] font-semibold">
                              正：{a.correctAnswer}
                            </span>
                          )}
                          <span className="text-[var(--tw-text-muted)]">
                            {(a.timeSpentMs / 1000).toFixed(1)}s
                          </span>
                          <span
                            className={`inline-flex items-center gap-1 font-sans font-semibold ${
                              a.isCorrect ? 'text-[var(--tw-accent-text)]' : 'text-[var(--tw-danger)]'
                            }`}
                          >
                            {a.isCorrect ? (
                              <>
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                <span>正确</span>
                              </>
                            ) : (
                              <>
                                <XCircle className="h-3.5 w-3.5" />
                                <span>错题</span>
                              </>
                            )}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </section>

        {/* Right 4 Columns: Balanced Compact Side Deck */}
        <aside className="lg:col-span-4 flex flex-col gap-4">
          {/* Live Progress Matrix (3-stage layout in Daily mode, compact grid otherwise) */}
          <div className="rounded-2xl border border-[var(--tw-border)] tw-glass-card p-4 sm:p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-[var(--tw-text)] inline-flex items-center gap-1.5">
                {mode === 'oral_daily' ? (
                  <Compass className="h-4 w-4 text-[var(--tw-accent-text)]" />
                ) : (
                  <Zap className="h-4 w-4 text-[var(--tw-warm)]" />
                )}
                <span>{mode === 'oral_daily' ? '三关闯关进度（12+4+2）' : '本轮答题轨迹'}</span>
              </h3>
              <span className="font-mono text-xs text-[var(--tw-text-muted)] tabular-nums">
                对 {correctCount} · 错 {attempts.length - correctCount}
              </span>
            </div>

            {mode === 'oral_daily' ? (
              <div className="space-y-2.5">
                {dailyStageSummary.map(({ stage, meta, indices, right, total }) => (
                  <div key={stage} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span
                        className={
                          !finished && activeStage === stage
                            ? 'font-semibold text-[var(--tw-accent-text)]'
                            : 'text-[var(--tw-text-secondary)] font-medium'
                        }
                      >
                        {meta.badge} · {meta.name}
                        {stage === 'explore' ? '（口算）' : stage === 'sail' ? '（竖式）' : '（脱式）'}
                      </span>
                      <span className="font-mono text-[11px] text-[var(--tw-text-muted)] tabular-nums">
                        {right}/{total}
                      </span>
                    </div>
                    <div
                      className={`grid gap-1.5 ${
                        stage === 'explore'
                          ? 'grid-cols-6'
                          : stage === 'sail'
                            ? 'grid-cols-4'
                            : 'grid-cols-2'
                      }`}
                    >
                      {indices.map((idx) => {
                        const p = problems[idx];
                        const done = attempts[idx];
                        const isCurr = !finished && idx === currentIdx;
                        return (
                          <div
                            key={p.id}
                            title={done ? `${done.questionText} → ${done.userAnswer}` : `第 ${idx + 1} 题`}
                            className={`h-6 rounded-md border flex items-center justify-center font-mono text-[11px] tabular-nums transition-colors ${
                              done
                                ? done.isCorrect
                                  ? 'border-[var(--tw-accent)]/40 bg-[var(--tw-accent-soft)] text-[var(--tw-accent-text)] font-semibold'
                                  : 'border-[var(--tw-danger)]/40 bg-[var(--tw-danger-soft)] text-[var(--tw-danger)] font-semibold'
                                : isCurr
                                  ? 'border-[var(--tw-accent)] bg-[var(--tw-surface)] text-[var(--tw-text)] font-bold ring-1 ring-[var(--tw-accent)]'
                                  : 'border-[var(--tw-border-subtle)] bg-[var(--tw-elevated)]/60 text-[var(--tw-text-muted)]'
                            }`}
                          >
                            {idx + 1}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-10 gap-1.5">
                {(mode === 'oral_free'
                  ? problems
                  : problems.slice(0, Math.max(20, attempts.length + 1))
                ).map((p, idx) => {
                  const done = attempts[idx];
                  const isCurr = !finished && idx === currentIdx;
                  return (
                    <div
                      key={p.id}
                      title={done ? `${done.questionText} → ${done.userAnswer}` : `第 ${idx + 1} 题`}
                      className={`h-6 rounded-md border flex items-center justify-center font-mono text-[11px] tabular-nums transition-colors ${
                        done
                          ? done.isCorrect
                            ? 'border-[var(--tw-accent)]/40 bg-[var(--tw-accent-soft)] text-[var(--tw-accent-text)] font-semibold'
                            : 'border-[var(--tw-danger)]/40 bg-[var(--tw-danger-soft)] text-[var(--tw-danger)] font-semibold'
                          : isCurr
                            ? 'border-[var(--tw-accent)] bg-[var(--tw-surface)] text-[var(--tw-text)] font-bold ring-1 ring-[var(--tw-accent)]'
                            : 'border-[var(--tw-border-subtle)] bg-[var(--tw-elevated)]/60 text-[var(--tw-text-muted)]'
                      }`}
                    >
                      {idx + 1}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Today Overview Metrics */}
          <div className="rounded-2xl border border-[var(--tw-border)] tw-glass-card p-4 sm:p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-[var(--tw-text)]">今日学习看板</h3>
              <span className="text-xs text-[var(--tw-text-muted)] font-mono tabular-nums">
                连续 {stats.streakDays} 天
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <div className="rounded-xl border border-[var(--tw-border-subtle)] bg-[var(--tw-surface)]/80 px-3 py-2.5">
                <div className="text-xs text-[var(--tw-text-muted)]">今日练题</div>
                <div className="mt-0.5 font-mono text-lg font-bold text-[var(--tw-text)] tabular-nums">
                  {stats.todayQuestions}
                </div>
              </div>
              <div className="rounded-xl border border-[var(--tw-border-subtle)] bg-[var(--tw-surface)]/80 px-3 py-2.5">
                <div className="text-xs text-[var(--tw-text-muted)]">今日正确率</div>
                <div className="mt-0.5 font-mono text-lg font-bold text-[var(--tw-accent-text)] tabular-nums">
                  {stats.todayQuestions > 0
                    ? Math.round((stats.todayCorrect / stats.todayQuestions) * 100)
                    : 0}
                  %
                </div>
              </div>
              <div className="rounded-xl border border-[var(--tw-border-subtle)] bg-[var(--tw-surface)]/80 px-3 py-2.5">
                <div className="text-xs text-[var(--tw-text-muted)]">待攻克错题</div>
                <div className="mt-0.5 font-mono text-lg font-bold text-[var(--tw-warm)] tabular-nums">
                  {stats.pendingMistakes}
                </div>
              </div>
              <div className="rounded-xl border border-[var(--tw-border-subtle)] bg-[var(--tw-surface)]/80 px-3 py-2.5">
                <div className="text-xs text-[var(--tw-text-muted)]">累计刷题</div>
                <div className="mt-0.5 font-mono text-lg font-bold text-[var(--tw-text)] tabular-nums">
                  {stats.totalQuestions}
                </div>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
