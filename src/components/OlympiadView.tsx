import {
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Lightbulb,
  PenTool,
  RefreshCw,
  Star,
  XCircle,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { isAnswerEquivalent } from '../lib/mathUtils';
import {
  getOlympiadTopicsByGrade,
  OLYMPIAD_MODULES,
  TIER_LABELS,
} from '../lib/olympiadEngine';
import { playCorrectSound, playWrongSound } from '../lib/sound';
import type {
  AttemptDraft,
  GradeLevel,
  MasteryRow,
  OlympiadModuleId,
  OlympiadProblem,
  OlympiadTier,
  SessionSubmission,
  UserPreferences,
} from '../types';
import { OlympiadDiagram } from './OlympiadDiagram';
import { ScratchpadCanvas } from './ScratchpadCanvas';

interface OlympiadViewProps {
  grade: GradeLevel;
  onChangeGrade: (grade: GradeLevel) => void;
  preferences: UserPreferences;
  masteryMap: Record<string, MasteryRow>;
  onSaveSession: (submission: SessionSubmission) => Promise<void>;
}

const GRADES: GradeLevel[] = [1, 2, 3, 4, 5, 6];
const TIERS: OlympiadTier[] = [1, 2, 3];

export function OlympiadView({
  grade,
  onChangeGrade,
  preferences,
  masteryMap,
  onSaveSession,
}: OlympiadViewProps) {
  const gradeTopics = useMemo(() => getOlympiadTopicsByGrade(grade), [grade]);
  const [activeModule, setActiveModule] = useState<OlympiadModuleId>('word_problem');
  const [tier, setTier] = useState<OlympiadTier>(1);
  const [showFormula, setShowFormula] = useState(true);
  const [showScratchpad, setShowScratchpad] = useState(false);

  const activeTopic = useMemo(
    () => gradeTopics.find((t) => t.moduleId === activeModule) ?? gradeTopics[0],
    [gradeTopics, activeModule],
  );

  const [problem, setProblem] = useState<OlympiadProblem>(() =>
    (gradeTopics.find((t) => t.moduleId === 'word_problem') ?? gradeTopics[0]).generate(1),
  );
  const [answerInput, setAnswerInput] = useState('');
  const [hintStep, setHintStep] = useState<0 | 1 | 2 | 3>(0);
  const [result, setResult] = useState<{
    isCorrect: boolean;
    submittedAnswer: string;
  } | null>(null);
  const [shaking, setShaking] = useState(false);
  const [recentLog, setRecentLog] = useState<AttemptDraft[]>([]);
  const questionStartRef = useRef<number>(Date.now());

  const loadNewProblem = useCallback(
    (topicIdToUse: string, nextTier: OlympiadTier) => {
      const target =
        getOlympiadTopicsByGrade(grade).find((t) => t.id === topicIdToUse) ??
        getOlympiadTopicsByGrade(grade)[0];
      if (!target) return;
      setProblem(target.generate(nextTier));
      setAnswerInput('');
      setHintStep(0);
      setResult(null);
      questionStartRef.current = Date.now();
    },
    [grade],
  );

  useEffect(() => {
    if (activeTopic) {
      loadNewProblem(activeTopic.id, tier);
    }
  }, [grade, activeModule, tier, activeTopic, loadNewProblem]);

  const handleSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const trimmed = answerInput.trim();
    if (!trimmed || !activeTopic) return;

    const isCorrect = isAnswerEquivalent(trimmed, problem.correctAnswer);
    const timeSpentMs = Math.max(500, Date.now() - questionStartRef.current);

    if (isCorrect) {
      playCorrectSound(preferences.soundEnabled);
    } else {
      playWrongSound(preferences.soundEnabled);
      setShaking(true);
      setTimeout(() => setShaking(false), 200);
    }

    setResult({ isCorrect, submittedAnswer: trimmed });

    const attempt: AttemptDraft = {
      questionIndex: 1,
      source: 'olympiad',
      grade,
      moduleId: activeTopic.moduleId,
      topicId: activeTopic.id,
      tier,
      questionText: problem.questionText,
      correctAnswer: problem.correctAnswer,
      userAnswer: trimmed,
      isCorrect,
      hintsUsed: hintStep,
      timeSpentMs,
      hints: [...problem.hints],
      explanation: problem.explanation,
      templateKey: problem.templateKey,
    };

    setRecentLog((prev) => [attempt, ...prev].slice(0, 12));

    try {
      await onSaveSession({
        mode: 'olympiad',
        grade,
        moduleId: activeTopic.moduleId,
        topicId: activeTopic.id,
        topicTitle: `${activeTopic.title}（${TIER_LABELS[tier].name}）`,
        durationSec: Math.max(1, Math.round(timeSpentMs / 1000)),
        attempts: [attempt],
      });
    } catch {
      // Non-blocking error; attempt already shown locally
    }
  };

  const activeModuleMeta = OLYMPIAD_MODULES.find((m) => m.id === activeModule) ?? OLYMPIAD_MODULES[0];
  const currentMastery = activeTopic ? masteryMap[activeTopic.id] : undefined;

  return (
    <div className="mx-auto max-w-[1360px] px-4 sm:px-6 lg:px-8 py-4 lg:py-5 space-y-4">
      {/* Top Xueersi Rhythm Toolbar */}
      <div className="rounded-xl border border-[var(--tw-border)] tw-glass-card px-3 py-2.5 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-0.5 rounded-lg border border-[var(--tw-border)] bg-[var(--tw-elevated)] p-0.5">
            {GRADES.map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => onChangeGrade(g)}
                className={`rounded-md px-2.5 py-1 text-xs font-medium whitespace-nowrap cursor-pointer transition-colors ${
                  grade === g
                    ? 'bg-[var(--tw-surface)] text-[var(--tw-accent-text)] shadow-xs'
                    : 'text-[var(--tw-text-muted)] hover:text-[var(--tw-text)]'
                }`}
              >
                {g}年级
              </button>
            ))}
          </div>

          <div className="text-xs text-[var(--tw-text-muted)]">
            学而思七大模块 · 讲练结合 · 举一反三（100% 离线变式引擎）
          </div>
        </div>

        {/* 7 Modules Selector */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
          {OLYMPIAD_MODULES.map((mod) => {
            const topicForMod = gradeTopics.find((t) => t.moduleId === mod.id);
            const stars = topicForMod ? masteryMap[topicForMod.id]?.stars ?? 0 : 0;
            const isActive = activeModule === mod.id;
            return (
              <button
                key={mod.id}
                type="button"
                onClick={() => setActiveModule(mod.id)}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-all ${
                  isActive
                    ? 'border-[var(--tw-accent)] bg-[var(--tw-accent-soft)] text-[var(--tw-accent-text)]'
                    : 'border-[var(--tw-border-subtle)] bg-[var(--tw-surface)]/80 text-[var(--tw-text-secondary)] hover:bg-[var(--tw-hover)]'
                }`}
              >
                <span>{mod.shortName}</span>
                {stars > 0 && (
                  <span className="font-mono text-[11px] text-[var(--tw-warm)]">
                    {'★'.repeat(stars)}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main 8:4 Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left 8 Columns: Formula Secret + Tiered Problem + Hints + Scratchpad */}
        <section className="lg:col-span-8 space-y-4">
          {activeTopic && (
            <>
              {/* Step 1: 学而思知识秘籍 */}
              <div className="rounded-2xl border border-[var(--tw-border)] tw-glass-card overflow-hidden">
                <button
                  type="button"
                  onClick={() => setShowFormula((s) => !s)}
                  className="w-full flex items-center justify-between gap-3 px-5 py-3.5 text-left hover:bg-[var(--tw-hover)] transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <BookOpen className="h-4 w-4 text-[var(--tw-accent-text)] shrink-0" />
                    <span className="font-display text-sm sm:text-base font-bold text-[var(--tw-text)] truncate">
                      知识秘籍 · {activeTopic.title}
                    </span>
                    <span className="hidden sm:inline text-xs text-[var(--tw-text-muted)]">
                      {activeTopic.season} · {activeModuleMeta.name}
                    </span>
                  </div>
                  {showFormula ? (
                    <ChevronUp className="h-4 w-4 text-[var(--tw-text-muted)] shrink-0" />
                  ) : (
                    <ChevronDown className="h-4 w-4 text-[var(--tw-text-muted)] shrink-0" />
                  )}
                </button>

                {showFormula && (
                  <div className="px-5 pb-4 pt-1 border-t border-[var(--tw-border-subtle)] space-y-2.5">
                    <div className="rounded-xl bg-[var(--tw-accent-soft)]/70 px-4 py-3 space-y-1">
                      <div className="text-xs font-semibold text-[var(--tw-accent-text)]">
                        {activeTopic.formulaTitle}
                      </div>
                      <p className="text-sm font-medium text-[var(--tw-text)] leading-relaxed">
                        {activeTopic.formulaRule}
                      </p>
                    </div>
                    <ul className="space-y-1 text-xs text-[var(--tw-text-secondary)] pl-1">
                      {activeTopic.keyPoints.map((kp, i) => (
                        <li key={i} className="leading-relaxed">
                          {i + 1}. {kp}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              {/* Step 2: 阶梯例题与交互作答 */}
              <div className="rounded-2xl border border-[var(--tw-border)] tw-glass-card p-6 sm:p-7 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--tw-border-subtle)] pb-3.5">
                  {/* 3-Tier Xueersi Difficulty Switcher */}
                  <div className="flex items-center gap-1 rounded-xl border border-[var(--tw-border)] bg-[var(--tw-elevated)] p-1">
                    {TIERS.map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => setTier(t)}
                        className={`rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap cursor-pointer transition-all ${
                          tier === t
                            ? 'bg-[var(--tw-surface)] text-[var(--tw-accent-text)] shadow-xs'
                            : 'text-[var(--tw-text-muted)] hover:text-[var(--tw-text)]'
                        }`}
                      >
                        <span className="text-[var(--tw-warm)] mr-1">{TIER_LABELS[t].stars}</span>
                        <span>{TIER_LABELS[t].name}</span>
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setShowScratchpad((s) => !s)}
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium whitespace-nowrap cursor-pointer transition-colors ${
                        showScratchpad
                          ? 'border-[var(--tw-accent)] bg-[var(--tw-accent-soft)] text-[var(--tw-accent-text)]'
                          : 'border-[var(--tw-border)] bg-[var(--tw-surface)] text-[var(--tw-text-secondary)] hover:bg-[var(--tw-hover)]'
                      }`}
                    >
                      <PenTool className="h-3.5 w-3.5" />
                      <span>{showScratchpad ? '收起草稿纸' : '打开草稿纸'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => loadNewProblem(activeTopic.id, tier)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--tw-border)] bg-[var(--tw-surface)] px-3 py-1.5 text-xs font-medium text-[var(--tw-text-secondary)] hover:bg-[var(--tw-hover)] whitespace-nowrap cursor-pointer"
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                      <span>举一反三（换一题）</span>
                    </button>
                  </div>
                </div>

                {/* Problem Statement */}
                <div className="space-y-4">
                  <div className="text-xs text-[var(--tw-text-muted)]">
                    {TIER_LABELS[tier].name} · {TIER_LABELS[tier].desc}
                  </div>
                  <p className="text-base sm:text-lg font-medium text-[var(--tw-text)] leading-relaxed">
                    {problem.questionText}
                  </p>

                  {problem.diagram && <OlympiadDiagram diagram={problem.diagram} />}
                </div>

                {/* Collapsible Scratchpad */}
                {showScratchpad && <ScratchpadCanvas resetSignal={problem.id} />}

                {/* Answer Input Row */}
                <form
                  onSubmit={handleSubmit}
                  className={`flex flex-wrap items-center gap-2.5 pt-2 ${
                    shaking ? 'animate-key-shake' : ''
                  }`}
                >
                  <div className="relative flex-1 min-w-[200px]">
                    <input
                      type="text"
                      value={answerInput}
                      onChange={(e) => setAnswerInput(e.target.value)}
                      placeholder={`请输入答案${problem.unit ? `（单位：${problem.unit}）` : ''}...`}
                      aria-label="输入奥数答案"
                      className="w-full h-12 rounded-xl border border-[var(--tw-border)] bg-[var(--tw-surface)] px-4 pr-14 font-mono text-lg font-semibold text-[var(--tw-text)] focus:outline-none focus:ring-2 focus:ring-[var(--tw-accent)]"
                    />
                    {problem.unit && (
                      <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-medium text-[var(--tw-text-muted)]">
                        {problem.unit}
                      </span>
                    )}
                  </div>
                  <button
                    type="submit"
                    className="h-12 px-6 rounded-xl bg-[var(--tw-accent)] text-[var(--tw-accent-fg)] hover:bg-[var(--tw-accent-hover)] font-semibold text-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    提交检验
                  </button>
                  {result && (
                    <button
                      type="button"
                      onClick={() => loadNewProblem(activeTopic.id, tier)}
                      className="h-12 px-4 rounded-xl border border-[var(--tw-accent)] bg-[var(--tw-accent-soft)] text-[var(--tw-accent-text)] font-semibold text-sm hover:opacity-90 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      再刷一道变式
                    </button>
                  )}
                </form>

                {/* Result Banner */}
                {result && (
                  <div
                    className={`rounded-xl p-4 space-y-2 ${
                      result.isCorrect
                        ? 'bg-[var(--tw-accent-soft)] text-[var(--tw-accent-text)]'
                        : 'bg-[var(--tw-danger-soft)] text-[var(--tw-danger)]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="inline-flex items-center gap-2 font-semibold text-sm">
                        {result.isCorrect ? (
                          <>
                            <CheckCircle2 className="h-4 w-4 shrink-0" />
                            <span>太棒了！完全正确，已点亮本专题 {TIER_LABELS[tier].stars}</span>
                          </>
                        ) : (
                          <>
                            <XCircle className="h-4 w-4 shrink-0" />
                            <span>
                              你的答案「{result.submittedAnswer}」还差一点，标准答案是{' '}
                              <span className="font-mono">
                                {problem.correctAnswer}
                                {problem.unit}
                              </span>
                              （已自动收录错题本）
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                    <p className="text-xs sm:text-sm text-[var(--tw-text)] leading-relaxed">
                      <strong>完整解析：</strong>
                      {problem.explanation}
                    </p>
                  </div>
                )}

                {/* Step-by-Step Progressive Hints */}
                <div className="border-t border-[var(--tw-border-subtle)] pt-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[var(--tw-text-muted)] inline-flex items-center gap-1.5">
                      <Lightbulb className="h-3.5 w-3.5 text-[var(--tw-warm)]" />
                      <span>分步思路引导（先自己思考，再逐级解锁）</span>
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setHintStep((s) => (s < 1 ? 1 : s))}
                        className={`rounded-lg border px-2.5 py-1 text-xs font-medium cursor-pointer transition-colors ${
                          hintStep >= 1
                            ? 'border-[var(--tw-accent)] bg-[var(--tw-accent-soft)] text-[var(--tw-accent-text)]'
                            : 'border-[var(--tw-border)] bg-[var(--tw-surface)] text-[var(--tw-text-secondary)] hover:bg-[var(--tw-hover)]'
                        }`}
                      >
                        思路提示 1
                      </button>
                      <button
                        type="button"
                        onClick={() => setHintStep((s) => (s < 2 ? 2 : s))}
                        className={`rounded-lg border px-2.5 py-1 text-xs font-medium cursor-pointer transition-colors ${
                          hintStep >= 2
                            ? 'border-[var(--tw-accent)] bg-[var(--tw-accent-soft)] text-[var(--tw-accent-text)]'
                            : 'border-[var(--tw-border)] bg-[var(--tw-surface)] text-[var(--tw-text-secondary)] hover:bg-[var(--tw-hover)]'
                        }`}
                      >
                        思路提示 2
                      </button>
                      <button
                        type="button"
                        onClick={() => setHintStep(3)}
                        className={`rounded-lg border px-2.5 py-1 text-xs font-medium cursor-pointer transition-colors ${
                          hintStep >= 3
                            ? 'border-[var(--tw-warm)] bg-[var(--tw-warm-soft)] text-[var(--tw-warm)]'
                            : 'border-[var(--tw-border)] bg-[var(--tw-surface)] text-[var(--tw-text-secondary)] hover:bg-[var(--tw-hover)]'
                        }`}
                      >
                        查看完整解析
                      </button>
                    </div>
                  </div>

                  {hintStep >= 1 && (
                    <div className="space-y-2 text-xs sm:text-sm text-[var(--tw-text-secondary)]">
                      <div className="rounded-xl bg-[var(--tw-elevated)]/80 px-3.5 py-2.5 leading-relaxed">
                        <span className="font-semibold text-[var(--tw-accent-text)]">第一步：</span>
                        {problem.hints[0]}
                      </div>
                      {hintStep >= 2 && (
                        <div className="rounded-xl bg-[var(--tw-elevated)]/80 px-3.5 py-2.5 leading-relaxed">
                          <span className="font-semibold text-[var(--tw-accent-text)]">第二步：</span>
                          {problem.hints[1]}
                        </div>
                      )}
                      {hintStep >= 3 && (
                        <div className="rounded-xl bg-[var(--tw-warm-soft)] px-3.5 py-2.5 leading-relaxed text-[var(--tw-text)]">
                          <span className="font-semibold text-[var(--tw-warm)]">
                            完整解答（答案 {problem.correctAnswer}
                            {problem.unit}）：
                          </span>
                          {problem.explanation}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </>
          )}
        </section>

        {/* Right 4 Columns: Xueersi 7-Module Roadmap & Mastery */}
        <aside className="lg:col-span-4 space-y-4">
          <div className="rounded-2xl border border-[var(--tw-border)] tw-glass-card p-5 space-y-3.5">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-[var(--tw-text)]">
                {grade}年级 · 学而思七大模块地图
              </h3>
              <span className="font-mono text-xs text-[var(--tw-warm)] tabular-nums">
                已获 {gradeTopics.reduce((acc, t) => acc + (masteryMap[t.id]?.stars ?? 0), 0)} / 21 ★
              </span>
            </div>

            <div className="space-y-1.5">
              {gradeTopics.map((topic) => {
                const mod = OLYMPIAD_MODULES.find((m) => m.id === topic.moduleId);
                const mRow = masteryMap[topic.id];
                const stars = mRow?.stars ?? 0;
                const isSelected = topic.moduleId === activeModule;
                return (
                  <button
                    key={topic.id}
                    type="button"
                    onClick={() => setActiveModule(topic.moduleId)}
                    className={`w-full flex items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-left transition-all cursor-pointer ${
                      isSelected
                        ? 'border-[var(--tw-accent)] bg-[var(--tw-accent-soft)]'
                        : 'border-[var(--tw-border-subtle)] bg-[var(--tw-surface)]/75 hover:bg-[var(--tw-hover)]'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-[var(--tw-text)] truncate">
                        {topic.title}
                      </div>
                      <div className="text-[11px] text-[var(--tw-text-muted)]">
                        {mod?.shortName} · {topic.season}
                        {mRow ? ` · 已解 ${mRow.solved_count} 题` : ''}
                      </div>
                    </div>
                    <div className="flex items-center gap-0.5 shrink-0" aria-label={`已获得 ${stars} 星`}>
                      {[1, 2, 3].map((s) => (
                        <Star
                          key={s}
                          className={`h-3.5 w-3.5 ${
                            s <= stars
                              ? 'fill-[var(--tw-warm)] text-[var(--tw-warm)]'
                              : 'text-[var(--tw-border)]'
                          }`}
                        />
                      ))}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Current Topic Progress & Session Log */}
          <div className="rounded-2xl border border-[var(--tw-border)] tw-glass-card p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-[var(--tw-text)]">本次奥数作答记录</h3>
              <span className="font-mono text-xs text-[var(--tw-text-muted)] tabular-nums">
                本专题累计 {currentMastery?.solved_count ?? 0} 题
              </span>
            </div>
            {recentLog.length === 0 ? (
              <p className="text-xs text-[var(--tw-text-muted)] leading-relaxed">
                完成当前例题后，你的作答、所用提示次数与对错结果会即时记录在这里，并同步保存至服务端数据库。
              </p>
            ) : (
              <div className="space-y-2 max-h-60 overflow-y-auto">
                {recentLog.map((item, idx) => (
                  <div
                    key={`${item.templateKey}-${idx}`}
                    className="rounded-xl border border-[var(--tw-border-subtle)] bg-[var(--tw-surface)]/75 px-3 py-2 text-xs space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-medium text-[var(--tw-text-secondary)] truncate">
                        {item.tier ? TIER_LABELS[item.tier].name : '例题'} · 用时{' '}
                        {(item.timeSpentMs / 1000).toFixed(1)}s
                      </span>
                      <span
                        className={`font-semibold whitespace-nowrap ${
                          item.isCorrect ? 'text-[var(--tw-accent-text)]' : 'text-[var(--tw-danger)]'
                        }`}
                      >
                        {item.isCorrect ? '✓ 正确' : '✕ 错题'}
                      </span>
                    </div>
                    <div className="text-[11px] text-[var(--tw-text-muted)] truncate">
                      答：{item.userAnswer}（正：{item.correctAnswer}）
                      {item.hintsUsed ? ` · 提示 ${item.hintsUsed} 次` : ''}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
