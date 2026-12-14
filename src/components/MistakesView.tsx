import {
  CheckCircle2,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Trash2,
  XCircle,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { isAnswerEquivalent } from '../lib/mathUtils';
import { generateOlympiadVariant, OLYMPIAD_MODULES } from '../lib/olympiadEngine';
import { generateOralProblem } from '../lib/oralEngine';
import { playCorrectSound, playWrongSound } from '../lib/sound';
import type { GradeLevel, MistakeRow, OlympiadProblem, OralProblem, UserPreferences } from '../types';
import { OlympiadDiagram } from './OlympiadDiagram';

interface MistakesViewProps {
  mistakes: MistakeRow[];
  preferences: UserPreferences;
  onReviewMistake: (id: number, isCorrect: boolean, userAnswer: string) => Promise<void>;
  onToggleMastered: (id: number, mastered: boolean) => Promise<void>;
  onDeleteMistake: (id: number) => Promise<void>;
}

const GRADES: Array<0 | GradeLevel> = [0, 1, 2, 3, 4, 5, 6];

export function MistakesView({
  mistakes,
  preferences,
  onReviewMistake,
  onToggleMastered,
  onDeleteMistake,
}: MistakesViewProps) {
  const [gradeFilter, setGradeFilter] = useState<0 | GradeLevel>(0);
  const [sourceFilter, setSourceFilter] = useState<'all' | 'oral' | 'olympiad'>('all');
  const [statusFilter, setStatusFilter] = useState<'pending' | 'mastered' | 'all'>('pending');
  const [selectedId, setSelectedId] = useState<number | null>(null);

  const [practiceMode, setPracticeMode] = useState<'original' | 'variant'>('original');
  const [variantProblem, setVariantProblem] = useState<OralProblem | OlympiadProblem | null>(null);
  const [answerInput, setAnswerInput] = useState('');
  const [feedback, setFeedback] = useState<{
    isCorrect: boolean;
    expected: string;
    explanation: string;
  } | null>(null);

  const filtered = useMemo(() => {
    return mistakes.filter((m) => {
      if (gradeFilter !== 0 && m.grade !== gradeFilter) return false;
      if (sourceFilter !== 'all' && m.source !== sourceFilter) return false;
      if (statusFilter === 'pending' && m.mastered) return false;
      if (statusFilter === 'mastered' && !m.mastered) return false;
      return true;
    });
  }, [mistakes, gradeFilter, sourceFilter, statusFilter]);

  const activeMistake = useMemo(
    () => filtered.find((m) => m.id === selectedId) ?? filtered[0] ?? null,
    [filtered, selectedId],
  );

  const startOriginal = (m: MistakeRow) => {
    setSelectedId(m.id);
    setPracticeMode('original');
    setVariantProblem(null);
    setAnswerInput('');
    setFeedback(null);
  };

  const startVariant = (m: MistakeRow) => {
    setSelectedId(m.id);
    setPracticeMode('variant');
    setAnswerInput('');
    setFeedback(null);
    if (m.template_key.startsWith('olympiad:')) {
      const v = generateOlympiadVariant(m.template_key);
      setVariantProblem(v);
    } else if (m.template_key.startsWith('oral:')) {
      const tid = m.template_key.slice('oral:'.length);
      setVariantProblem(generateOralProblem(tid));
    } else {
      setVariantProblem(generateOralProblem(m.topic_id));
    }
  };

  const handleSubmitPractice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeMistake || !answerInput.trim()) return;
    const expected =
      practiceMode === 'variant' && variantProblem
        ? variantProblem.correctAnswer
        : activeMistake.correct_answer;
    const explanation =
      practiceMode === 'variant' && variantProblem
        ? variantProblem.explanation
        : activeMistake.explanation;

    const isCorrect = isAnswerEquivalent(answerInput, expected);
    if (isCorrect) {
      playCorrectSound(preferences.soundEnabled);
    } else {
      playWrongSound(preferences.soundEnabled);
    }

    setFeedback({ isCorrect, expected, explanation });
    await onReviewMistake(activeMistake.id, isCorrect, answerInput.trim());
  };

  const getModuleName = (id: string) =>
    OLYMPIAD_MODULES.find((m) => m.id === id)?.shortName || '口算';

  return (
    <div className="mx-auto max-w-[1360px] px-4 sm:px-6 lg:px-8 py-4 lg:py-5 space-y-4">
      {/* Filter Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-[var(--tw-border)] tw-glass-card px-3 py-2">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-0.5 rounded-lg border border-[var(--tw-border)] bg-[var(--tw-elevated)] p-0.5">
            {GRADES.map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => setGradeFilter(g)}
                className={`rounded-md px-2 py-1 text-xs font-medium whitespace-nowrap cursor-pointer ${
                  gradeFilter === g
                    ? 'bg-[var(--tw-surface)] text-[var(--tw-accent-text)] shadow-xs'
                    : 'text-[var(--tw-text-muted)] hover:text-[var(--tw-text)]'
                }`}
              >
                {g === 0 ? '全部年级' : `${g}年级`}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-0.5 rounded-lg border border-[var(--tw-border)] bg-[var(--tw-elevated)] p-0.5">
            {(
              [
                ['all', '全部来源'],
                ['oral', '口算'],
                ['olympiad', '奥数'],
              ] as const
            ).map(([val, label]) => (
              <button
                key={val}
                type="button"
                onClick={() => setSourceFilter(val)}
                className={`rounded-md px-2.5 py-1 text-xs font-medium whitespace-nowrap cursor-pointer ${
                  sourceFilter === val
                    ? 'bg-[var(--tw-surface)] text-[var(--tw-accent-text)] shadow-xs'
                    : 'text-[var(--tw-text-muted)] hover:text-[var(--tw-text)]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-0.5 rounded-lg border border-[var(--tw-border)] bg-[var(--tw-elevated)] p-0.5">
            {(
              [
                ['pending', '待攻克'],
                ['mastered', '已掌握'],
                ['all', '全部'],
              ] as const
            ).map(([val, label]) => (
              <button
                key={val}
                type="button"
                onClick={() => setStatusFilter(val)}
                className={`rounded-md px-2.5 py-1 text-xs font-medium whitespace-nowrap cursor-pointer ${
                  statusFilter === val
                    ? 'bg-[var(--tw-surface)] text-[var(--tw-accent-text)] shadow-xs'
                    : 'text-[var(--tw-text-muted)] hover:text-[var(--tw-text)]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <span className="font-mono text-xs text-[var(--tw-text-muted)] tabular-nums">
          共 {filtered.length} 道错题
        </span>
      </div>

      {/* Main Split */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-[var(--tw-border)] tw-glass-card p-12 text-center space-y-2">
          <CheckCircle2 className="h-9 w-9 text-[var(--tw-accent-text)] mx-auto" />
          <h2 className="font-display text-lg font-bold text-[var(--tw-text)]">
            当前筛选下没有待攻克错题
          </h2>
          <p className="text-sm text-[var(--tw-text-muted)]">
            去「口算练习」或「奥数思维」挑战新题目吧，做错的题目会自动整理到这里。
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left 5 Columns: Mistake List */}
          <div className="lg:col-span-5 rounded-2xl border border-[var(--tw-border)] tw-glass-card p-4 space-y-2 max-h-[640px] overflow-y-auto">
            {filtered.map((m) => {
              const isSelected = activeMistake?.id === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => startOriginal(m)}
                  className={`w-full rounded-xl border p-3.5 text-left transition-all cursor-pointer space-y-1.5 ${
                    isSelected
                      ? 'border-[var(--tw-accent)] bg-[var(--tw-accent-soft)]/70'
                      : 'border-[var(--tw-border-subtle)] bg-[var(--tw-surface)]/80 hover:bg-[var(--tw-hover)]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-[11px] text-[var(--tw-text-muted)]">
                    <span>
                      {m.grade}年级 · {m.source === 'olympiad' ? `奥数/${getModuleName(m.module_id)}` : '口算'}
                    </span>
                    <span className="font-mono tabular-nums">
                      错 {m.wrong_count} 次 · 连对 {m.correct_streak}/2
                    </span>
                  </div>
                  <p className="text-sm font-medium text-[var(--tw-text)] line-clamp-2 leading-snug">
                    {m.question_text}
                  </p>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[var(--tw-danger)] font-mono">
                      上次错答：{m.user_last_answer || '未填'}
                    </span>
                    <span
                      className={
                        m.mastered
                          ? 'text-[var(--tw-accent-text)] font-semibold'
                          : 'text-[var(--tw-warm)] font-medium'
                      }
                    >
                      {m.mastered ? '✓ 已掌握' : '待攻克'}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Right 7 Columns: Active Mistake Re-practice & Variant Check */}
          {activeMistake && (
            <div className="lg:col-span-7 rounded-2xl border border-[var(--tw-border)] tw-glass-card p-6 sm:p-7 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--tw-border-subtle)] pb-3.5">
                <div className="space-y-0.5">
                  <div className="text-xs text-[var(--tw-text-muted)]">
                    {activeMistake.grade}年级 ·{' '}
                    {activeMistake.source === 'olympiad'
                      ? `奥数 · ${activeMistake.topic_title}`
                      : `口算 · ${activeMistake.topic_title || '基础计算'}`}{' '}
                    · 连续答对 2 次自动标为已掌握
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => startOriginal(activeMistake)}
                    className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium cursor-pointer ${
                      practiceMode === 'original'
                        ? 'border-[var(--tw-accent)] bg-[var(--tw-accent-soft)] text-[var(--tw-accent-text)]'
                        : 'border-[var(--tw-border)] bg-[var(--tw-surface)] text-[var(--tw-text-secondary)]'
                    }`}
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>原题重做</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => startVariant(activeMistake)}
                    className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium cursor-pointer ${
                      practiceMode === 'variant'
                        ? 'border-[var(--tw-accent)] bg-[var(--tw-accent-soft)] text-[var(--tw-accent-text)]'
                        : 'border-[var(--tw-border)] bg-[var(--tw-surface)] text-[var(--tw-text-secondary)]'
                    }`}
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>举一反三变式</span>
                  </button>
                </div>
              </div>

              <div className="space-y-4">
                <div className="flex items-center justify-between text-xs text-[var(--tw-text-muted)]">
                  <span>
                    {practiceMode === 'variant'
                      ? '同模型全新变式题（检验是否真正掌握思路）'
                      : `原错题回炉（上次错答：${activeMistake.user_last_answer || '无'}）`}
                  </span>
                  {practiceMode === 'variant' && (
                    <button
                      type="button"
                      onClick={() => startVariant(activeMistake)}
                      className="inline-flex items-center gap-1 text-[var(--tw-accent-text)] hover:underline cursor-pointer"
                    >
                      <RefreshCw className="h-3 w-3" />
                      <span>再换一题</span>
                    </button>
                  )}
                </div>

                <p className="text-lg sm:text-xl font-medium text-[var(--tw-text)] leading-relaxed">
                  {practiceMode === 'variant' && variantProblem
                    ? variantProblem.questionText
                    : activeMistake.question_text}
                </p>

                {practiceMode === 'variant' &&
                  variantProblem &&
                  'diagram' in variantProblem &&
                  variantProblem.diagram && <OlympiadDiagram diagram={variantProblem.diagram} />}
              </div>

              <form onSubmit={handleSubmitPractice} className="flex items-center gap-2.5">
                <input
                  type="text"
                  value={answerInput}
                  onChange={(e) => setAnswerInput(e.target.value)}
                  placeholder="输入你的新答案..."
                  className="flex-1 h-12 rounded-xl border border-[var(--tw-border)] bg-[var(--tw-surface)] px-4 font-mono text-lg font-semibold text-[var(--tw-text)] focus:outline-none focus:ring-2 focus:ring-[var(--tw-accent)]"
                />
                <button
                  type="submit"
                  className="h-12 px-5 rounded-xl bg-[var(--tw-accent)] text-[var(--tw-accent-fg)] hover:bg-[var(--tw-accent-hover)] font-semibold text-sm cursor-pointer whitespace-nowrap"
                >
                  检验答案
                </button>
              </form>

              {feedback && (
                <div
                  className={`rounded-xl p-4 space-y-1.5 ${
                    feedback.isCorrect
                      ? 'bg-[var(--tw-accent-soft)] text-[var(--tw-accent-text)]'
                      : 'bg-[var(--tw-danger-soft)] text-[var(--tw-danger)]'
                  }`}
                >
                  <div className="inline-flex items-center gap-1.5 font-semibold text-sm">
                    {feedback.isCorrect ? (
                      <>
                        <CheckCircle2 className="h-4 w-4" />
                        <span>回答正确！已累加掌握进度</span>
                      </>
                    ) : (
                      <>
                        <XCircle className="h-4 w-4" />
                        <span>标准答案：{feedback.expected}</span>
                      </>
                    )}
                  </div>
                  {feedback.explanation && (
                    <p className="text-xs sm:text-sm text-[var(--tw-text)] leading-relaxed">
                      <strong>解析：</strong>
                      {feedback.explanation}
                    </p>
                  )}
                </div>
              )}

              {/* Actions Footer */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--tw-border-subtle)] pt-4">
                <button
                  type="button"
                  onClick={() => void onToggleMastered(activeMistake.id, !activeMistake.mastered)}
                  className="rounded-lg border border-[var(--tw-border)] bg-[var(--tw-surface)] px-3 py-1.5 text-xs font-medium text-[var(--tw-text-secondary)] hover:bg-[var(--tw-hover)] cursor-pointer"
                >
                  {activeMistake.mastered ? '移回待攻克' : '手动标为已掌握'}
                </button>
                <button
                  type="button"
                  onClick={() => void onDeleteMistake(activeMistake.id)}
                  className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-[var(--tw-text-muted)] hover:text-[var(--tw-danger)] hover:bg-[var(--tw-hover)] cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>移除此错题</span>
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
