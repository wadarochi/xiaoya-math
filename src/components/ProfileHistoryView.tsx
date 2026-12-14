import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Database,
  Download,
  History,
  LogIn,
  LogOut,
  Star,
  UserPlus,
  XCircle,
} from 'lucide-react';
import { useState } from 'react';
import { exportServerBackup, fetchSessionDetail } from '../lib/api';
import { getOlympiadTopicsByGrade, OLYMPIAD_MODULES } from '../lib/olympiadEngine';
import type {
  AttemptRecordRow,
  GradeLevel,
  MasteryRow,
  OverviewStats,
  PracticeSessionRow,
  SafeUser,
} from '../types';

interface ProfileHistoryViewProps {
  user: SafeUser | null;
  grade: GradeLevel;
  stats: OverviewStats;
  sessions: PracticeSessionRow[];
  masteryMap: Record<string, MasteryRow>;
  guestSessionCount: number;
  guestAttemptsMap: Record<number, AttemptRecordRow[]>;
  onRegister: (params: {
    username: string;
    displayName: string;
    password: string;
    importGuest: boolean;
  }) => Promise<void>;
  onLogin: (params: {
    username: string;
    password: string;
    importGuest: boolean;
  }) => Promise<void>;
  onLogout: () => Promise<void>;
}

const MODE_LABELS: Record<PracticeSessionRow['mode'], string> = {
  oral_daily: '数感每日一练',
  oral_free: '专题刷题',
  oral_timed: '限时冲刺',
  olympiad: '奥数思维',
};

export function ProfileHistoryView({
  user,
  grade,
  stats,
  sessions,
  masteryMap,
  guestSessionCount,
  guestAttemptsMap,
  onRegister,
  onLogin,
  onLogout,
}: ProfileHistoryViewProps) {
  const [authTab, setAuthTab] = useState<'login' | 'register'>('login');
  const [username, setUsername] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [password, setPassword] = useState('');
  const [importGuest, setImportGuest] = useState(true);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [historyGradeFilter, setHistoryGradeFilter] = useState<number>(0);
  const [historyModeFilter, setHistoryModeFilter] = useState<string>('all');
  const [expandedSessionId, setExpandedSessionId] = useState<number | null>(null);
  const [detailsCache, setDetailsCache] = useState<Record<number, AttemptRecordRow[]>>({});
  const [loadingDetailId, setLoadingDetailId] = useState<number | null>(null);
  const [exporting, setExporting] = useState(false);

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthLoading(true);
    try {
      if (authTab === 'register') {
        await onRegister({
          username: username.trim(),
          displayName: displayName.trim() || username.trim(),
          password,
          importGuest,
        });
      } else {
        await onLogin({
          username: username.trim(),
          password,
          importGuest,
        });
      }
      setPassword('');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : '操作失败');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleToggleSessionDetail = async (sessionId: number) => {
    if (expandedSessionId === sessionId) {
      setExpandedSessionId(null);
      return;
    }
    setExpandedSessionId(sessionId);

    if (!user) {
      if (guestAttemptsMap[sessionId]) {
        setDetailsCache((prev) => ({ ...prev, [sessionId]: guestAttemptsMap[sessionId] }));
      }
      return;
    }

    if (detailsCache[sessionId]) return;
    setLoadingDetailId(sessionId);
    try {
      const detail = await fetchSessionDetail(sessionId);
      setDetailsCache((prev) => ({ ...prev, [sessionId]: detail.attempts }));
    } catch {
      setDetailsCache((prev) => ({ ...prev, [sessionId]: [] }));
    } finally {
      setLoadingDetailId(null);
    }
  };

  const handleExportJson = async () => {
    setExporting(true);
    try {
      const payload = user
        ? await exportServerBackup()
        : {
            app: 'xiaoya-math',
            mode: 'guest',
            exportedAt: new Date().toISOString(),
            sessions: sessions.map((s) => ({
              ...s,
              attempts: guestAttemptsMap[s.id] ?? [],
            })),
          };
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `xiaoya-math-${user ? user.username : 'guest'}-${new Date()
        .toISOString()
        .slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
    } finally {
      setExporting(false);
    }
  };

  const filteredSessions = sessions.filter((s) => {
    if (historyGradeFilter !== 0 && s.grade !== historyGradeFilter) return false;
    if (historyModeFilter !== 'all' && s.mode !== historyModeFilter) return false;
    return true;
  });

  const gradeTopics = getOlympiadTopicsByGrade(grade);
  const overallAcc =
    stats.totalQuestions > 0 ? Math.round((stats.totalCorrect / stats.totalQuestions) * 100) : 0;
  const maxTrend = Math.max(...stats.dailyTrend.map((d) => d.totalCount), 1);

  return (
    <div className="mx-auto max-w-[1360px] px-4 sm:px-6 lg:px-8 py-4 lg:py-5 space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left 8 Columns: Account Card + Full Past Test History with Per-Question Breakdown */}
        <section className="lg:col-span-8 space-y-6">
          {/* Student Account / Server SQLite Auth Card */}
          <div className="rounded-2xl border border-[var(--tw-border)] tw-glass-card p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--tw-border-subtle)] pb-3.5">
              <div className="flex items-center gap-2.5">
                <Database className="h-4 w-4 text-[var(--tw-accent-text)]" />
                <h2 className="font-display text-lg font-bold text-[var(--tw-text)]">
                  学生账号与服务端数据库
                </h2>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={exporting}
                  onClick={() => void handleExportJson()}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--tw-border)] bg-[var(--tw-surface)] px-3 py-1.5 text-xs font-medium text-[var(--tw-text-secondary)] hover:bg-[var(--tw-hover)] cursor-pointer whitespace-nowrap"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>{exporting ? '导出中...' : '导出 JSON 备份'}</span>
                </button>
                {user && (
                  <button
                    type="button"
                    onClick={() => void onLogout()}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--tw-border)] bg-[var(--tw-surface)] px-3 py-1.5 text-xs font-medium text-[var(--tw-danger)] hover:bg-[var(--tw-hover)] cursor-pointer whitespace-nowrap"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    <span>切换 / 退出账号</span>
                  </button>
                )}
              </div>
            </div>

            {user ? (
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="text-base font-bold text-[var(--tw-text)]">
                    {user.displayName}{' '}
                    <span className="font-mono text-xs font-normal text-[var(--tw-text-muted)]">
                      @{user.username}
                    </span>
                  </div>
                  <p className="text-xs text-[var(--tw-text-muted)]">
                    当前年级：{user.selectedGrade}年级 · 所有测试记录、逐题对错与错题本均保存在本服务端的 SQLite 数据库中，内网任意设备登录同一账号即可同步。
                  </p>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <p className="text-xs sm:text-sm text-[var(--tw-text-secondary)] leading-relaxed">
                  登录或创建一个本地学生账号（密码在服务端加盐哈希存储），即可把每一次口算测验、奥数练习中<strong>每一道题的对错详情</strong>永久保存在部署服务端数据库中，电脑与平板随时同步。
                </p>

                <div className="flex items-center gap-1 rounded-xl border border-[var(--tw-border)] bg-[var(--tw-elevated)] p-1 w-fit">
                  <button
                    type="button"
                    onClick={() => {
                      setAuthTab('login');
                      setAuthError(null);
                    }}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold cursor-pointer ${
                      authTab === 'login'
                        ? 'bg-[var(--tw-surface)] text-[var(--tw-accent-text)] shadow-xs'
                        : 'text-[var(--tw-text-muted)] hover:text-[var(--tw-text)]'
                    }`}
                  >
                    <LogIn className="h-3.5 w-3.5" />
                    <span>登录已有账号</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAuthTab('register');
                      setAuthError(null);
                    }}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold cursor-pointer ${
                      authTab === 'register'
                        ? 'bg-[var(--tw-surface)] text-[var(--tw-accent-text)] shadow-xs'
                        : 'text-[var(--tw-text-muted)] hover:text-[var(--tw-text)]'
                    }`}
                  >
                    <UserPlus className="h-3.5 w-3.5" />
                    <span>创建新学生账号</span>
                  </button>
                </div>

                <form onSubmit={handleAuthSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="space-y-1 text-xs">
                    <span className="font-medium text-[var(--tw-text-secondary)]">用户名</span>
                    <input
                      type="text"
                      required
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder="如 xiaoya 或 小芽"
                      className="w-full h-10 rounded-xl border border-[var(--tw-border)] bg-[var(--tw-surface)] px-3 text-sm text-[var(--tw-text)] focus:outline-none focus:ring-2 focus:ring-[var(--tw-accent)]"
                    />
                  </label>

                  {authTab === 'register' && (
                    <label className="space-y-1 text-xs">
                      <span className="font-medium text-[var(--tw-text-secondary)]">
                        孩子昵称（选填）
                      </span>
                      <input
                        type="text"
                        value={displayName}
                        onChange={(e) => setDisplayName(e.target.value)}
                        placeholder="如 小芽同学"
                        className="w-full h-10 rounded-xl border border-[var(--tw-border)] bg-[var(--tw-surface)] px-3 text-sm text-[var(--tw-text)] focus:outline-none focus:ring-2 focus:ring-[var(--tw-accent)]"
                      />
                    </label>
                  )}

                  <label className="space-y-1 text-xs">
                    <span className="font-medium text-[var(--tw-text-secondary)]">密码（至少 4 位）</span>
                    <input
                      type="password"
                      required
                      minLength={4}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="输入密码"
                      className="w-full h-10 rounded-xl border border-[var(--tw-border)] bg-[var(--tw-surface)] px-3 text-sm text-[var(--tw-text)] focus:outline-none focus:ring-2 focus:ring-[var(--tw-accent)]"
                    />
                  </label>

                  <div className="sm:col-span-2 flex flex-wrap items-center justify-between gap-3 pt-1">
                    {guestSessionCount > 0 ? (
                      <label className="inline-flex items-center gap-2 text-xs text-[var(--tw-text-secondary)] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={importGuest}
                          onChange={(e) => setImportGuest(e.target.checked)}
                          className="rounded accent-[var(--tw-accent)]"
                        />
                        <span>同时把本浏览器暂存的 {guestSessionCount} 次访客练习导入账号</span>
                      </label>
                    ) : (
                      <span className="text-xs text-[var(--tw-text-muted)]">
                        支持家庭内网一机多孩各自建号
                      </span>
                    )}

                    <button
                      type="submit"
                      disabled={authLoading}
                      className="h-10 px-5 rounded-xl bg-[var(--tw-accent)] text-[var(--tw-accent-fg)] hover:bg-[var(--tw-accent-hover)] text-sm font-semibold cursor-pointer disabled:opacity-60 whitespace-nowrap"
                    >
                      {authLoading
                        ? '处理中...'
                        : authTab === 'register'
                          ? '注册并登录'
                          : '立即登录'}
                    </button>
                  </div>

                  {authError && (
                    <div className="sm:col-span-2 rounded-xl bg-[var(--tw-danger-soft)] px-3.5 py-2 text-xs font-medium text-[var(--tw-danger)]">
                      {authError}
                    </div>
                  )}
                </form>
              </div>
            )}
          </div>

          {/* Complete Historical Test Log with Per-Question Details */}
          <div className="rounded-2xl border border-[var(--tw-border)] tw-glass-card p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--tw-border-subtle)] pb-3.5">
              <div className="flex items-center gap-2">
                <History className="h-4 w-4 text-[var(--tw-accent-text)]" />
                <h2 className="font-display text-lg font-bold text-[var(--tw-text)]">
                  过往测试记录与逐题对错明细
                </h2>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <select
                  aria-label="按年级筛选历史"
                  value={historyGradeFilter}
                  onChange={(e) => setHistoryGradeFilter(Number(e.target.value))}
                  className="rounded-lg border border-[var(--tw-border)] bg-[var(--tw-surface)] px-2.5 py-1 text-xs font-medium text-[var(--tw-text-secondary)] cursor-pointer"
                >
                  <option value={0}>全部年级</option>
                  {[1, 2, 3, 4, 5, 6].map((g) => (
                    <option key={g} value={g}>
                      {g}年级
                    </option>
                  ))}
                </select>
                <select
                  aria-label="按模式筛选历史"
                  value={historyModeFilter}
                  onChange={(e) => setHistoryModeFilter(e.target.value)}
                  className="rounded-lg border border-[var(--tw-border)] bg-[var(--tw-surface)] px-2.5 py-1 text-xs font-medium text-[var(--tw-text-secondary)] cursor-pointer"
                >
                  <option value="all">全部模式</option>
                  <option value="oral_daily">数感每日一练</option>
                  <option value="oral_free">专题刷题</option>
                  <option value="oral_timed">限时冲刺</option>
                  <option value="olympiad">奥数思维</option>
                </select>
              </div>
            </div>

            {filteredSessions.length === 0 ? (
              <div className="py-10 text-center text-sm text-[var(--tw-text-muted)]">
                暂无练习测试记录，完成一组口算或奥数例题后，每道题的对错记录都会显示在这里。
              </div>
            ) : (
              <div className="space-y-2.5">
                {filteredSessions.map((s) => {
                  const isOpen = expandedSessionId === s.id;
                  const acc = s.total_count > 0 ? Math.round((s.correct_count / s.total_count) * 100) : 0;
                  const detailRows = detailsCache[s.id];
                  const dt = new Date(s.created_at);
                  const dateLabel = Number.isNaN(dt.getTime())
                    ? s.created_at
                    : `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(
                        dt.getDate(),
                      ).padStart(2, '0')} ${String(dt.getHours()).padStart(2, '0')}:${String(
                        dt.getMinutes(),
                      ).padStart(2, '0')}`;

                  return (
                    <div
                      key={s.id}
                      className="rounded-xl border border-[var(--tw-border)] bg-[var(--tw-surface)]/80 overflow-hidden"
                    >
                      <button
                        type="button"
                        onClick={() => void handleToggleSessionDetail(s.id)}
                        className="w-full flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-left hover:bg-[var(--tw-hover)] transition-colors cursor-pointer"
                      >
                        <div className="space-y-0.5 min-w-0">
                          <div className="text-sm font-semibold text-[var(--tw-text)] truncate">
                            {s.topic_title}
                          </div>
                          <div className="text-xs text-[var(--tw-text-muted)] font-mono tabular-nums">
                            {dateLabel} · {s.grade}年级 · {MODE_LABELS[s.mode]} · 用时 {s.duration_sec}s
                          </div>
                        </div>

                        <div className="flex items-center gap-4 font-mono text-xs tabular-nums shrink-0">
                          <span className="text-[var(--tw-text-secondary)]">
                            对 {s.correct_count} / 错 {s.wrong_count}
                          </span>
                          <span
                            className={`font-bold ${
                              acc >= 85
                                ? 'text-[var(--tw-accent-text)]'
                                : acc >= 60
                                  ? 'text-[var(--tw-warm)]'
                                  : 'text-[var(--tw-danger)]'
                            }`}
                          >
                            {acc}%
                          </span>
                          {isOpen ? (
                            <ChevronUp className="h-4 w-4 text-[var(--tw-text-muted)]" />
                          ) : (
                            <ChevronDown className="h-4 w-4 text-[var(--tw-text-muted)]" />
                          )}
                        </div>
                      </button>

                      {isOpen && (
                        <div className="border-t border-[var(--tw-border-subtle)] bg-[var(--tw-elevated)]/40 px-4 py-3 space-y-2">
                          {loadingDetailId === s.id ? (
                            <div className="py-3 text-center text-xs text-[var(--tw-text-muted)]">
                              正在加载逐题作答明细...
                            </div>
                          ) : !detailRows || detailRows.length === 0 ? (
                            <div className="py-3 text-center text-xs text-[var(--tw-text-muted)]">
                              暂无逐题明细记录
                            </div>
                          ) : (
                            <div className="divide-y divide-[var(--tw-border-subtle)]">
                              {detailRows.map((a) => (
                                <div key={a.id} className="py-2.5 space-y-1 text-xs sm:text-sm">
                                  <div className="flex flex-wrap items-start justify-between gap-2">
                                    <div className="flex items-start gap-2 min-w-0 flex-1">
                                      <span className="font-mono text-xs text-[var(--tw-text-muted)] tabular-nums mt-0.5">
                                        #{a.question_index}
                                      </span>
                                      <span className="text-[var(--tw-text)] font-medium leading-relaxed">
                                        {a.question_text}
                                      </span>
                                    </div>
                                    <span
                                      className={`inline-flex items-center gap-1 text-xs font-semibold shrink-0 ${
                                        a.is_correct
                                          ? 'text-[var(--tw-accent-text)]'
                                          : 'text-[var(--tw-danger)]'
                                      }`}
                                    >
                                      {a.is_correct ? (
                                        <>
                                          <CheckCircle2 className="h-3.5 w-3.5" />
                                          <span>正确</span>
                                        </>
                                      ) : (
                                        <>
                                          <XCircle className="h-3.5 w-3.5" />
                                          <span>错误</span>
                                        </>
                                      )}
                                    </span>
                                  </div>
                                  <div className="flex flex-wrap items-center gap-3 pl-6 font-mono text-xs text-[var(--tw-text-muted)] tabular-nums">
                                    <span
                                      className={
                                        a.is_correct
                                          ? 'text-[var(--tw-accent-text)]'
                                          : 'text-[var(--tw-danger)]'
                                      }
                                    >
                                      学生作答：{a.user_answer || '（未作答）'}
                                    </span>
                                    <span>标准答案：{a.correct_answer}</span>
                                    <span>耗时 {(a.time_spent_ms / 1000).toFixed(1)}s</span>
                                    {a.hints_used > 0 && <span>查看提示 {a.hints_used} 次</span>}
                                  </div>
                                  {!a.is_correct && a.explanation && (
                                    <p className="pl-6 text-xs text-[var(--tw-text-secondary)] leading-relaxed">
                                      解析：{a.explanation}
                                    </p>
                                  )}
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        {/* Right 4 Columns: Analytics & Module Mastery */}
        <aside className="lg:col-span-4 space-y-4">
          <div className="rounded-2xl border border-[var(--tw-border)] tw-glass-card p-5 space-y-3.5">
            <h3 className="text-sm font-semibold text-[var(--tw-text)]">累计学习总览</h3>
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl border border-[var(--tw-border-subtle)] bg-[var(--tw-surface)]/80 p-3">
                <div className="text-xs text-[var(--tw-text-muted)]">累计做题</div>
                <div className="mt-0.5 font-mono text-xl font-bold text-[var(--tw-text)] tabular-nums">
                  {stats.totalQuestions}
                </div>
              </div>
              <div className="rounded-xl border border-[var(--tw-border-subtle)] bg-[var(--tw-surface)]/80 p-3">
                <div className="text-xs text-[var(--tw-text-muted)]">综合正确率</div>
                <div className="mt-0.5 font-mono text-xl font-bold text-[var(--tw-accent-text)] tabular-nums">
                  {overallAcc}%
                </div>
              </div>
              <div className="rounded-xl border border-[var(--tw-border-subtle)] bg-[var(--tw-surface)]/80 p-3">
                <div className="text-xs text-[var(--tw-text-muted)]">测试场次</div>
                <div className="mt-0.5 font-mono text-xl font-bold text-[var(--tw-text)] tabular-nums">
                  {stats.sessionCount}
                </div>
              </div>
              <div className="rounded-xl border border-[var(--tw-border-subtle)] bg-[var(--tw-surface)]/80 p-3">
                <div className="text-xs text-[var(--tw-text-muted)]">奥数总星级</div>
                <div className="mt-0.5 font-mono text-xl font-bold text-[var(--tw-warm)] tabular-nums">
                  {stats.totalStars} ★
                </div>
              </div>
            </div>
          </div>

          {/* Recent 14-day Trend Bar Chart */}
          <div className="rounded-2xl border border-[var(--tw-border)] tw-glass-card p-5 space-y-3">
            <h3 className="text-sm font-semibold text-[var(--tw-text)]">近期刷题趋势</h3>
            {stats.dailyTrend.length === 0 ? (
              <p className="text-xs text-[var(--tw-text-muted)]">完成练习后将自动绘制每日刷题柱状图。</p>
            ) : (
              <div className="flex items-end gap-1.5 h-28 pt-3">
                {stats.dailyTrend.map((d) => {
                  const pct = Math.max(12, Math.round((d.totalCount / maxTrend) * 100));
                  return (
                    <div
                      key={d.dateKey}
                      className="flex-1 flex flex-col items-center gap-1 min-w-0"
                      title={`${d.dateKey}：共 ${d.totalCount} 题，答对 ${d.correctCount} 题`}
                    >
                      <div className="w-full flex items-end justify-center h-20">
                        <div
                          className="w-full max-w-6 rounded-t-md bg-[var(--tw-accent)]/85 transition-all"
                          style={{ height: `${pct}%` }}
                        />
                      </div>
                      <span className="font-mono text-[10px] text-[var(--tw-text-muted)] truncate w-full text-center">
                        {d.dateKey.slice(5)}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Current Grade 7-Module Mastery */}
          <div className="rounded-2xl border border-[var(--tw-border)] tw-glass-card p-5 space-y-3">
            <h3 className="text-sm font-semibold text-[var(--tw-text)]">
              {grade}年级 · 奥数七大模块星级
            </h3>
            <div className="space-y-2">
              {gradeTopics.map((t) => {
                const mod = OLYMPIAD_MODULES.find((m) => m.id === t.moduleId);
                const row = masteryMap[t.id];
                const stars = row?.stars ?? 0;
                return (
                  <div
                    key={t.id}
                    className="flex items-center justify-between gap-2 text-xs py-1 border-b border-[var(--tw-border-subtle)] last:border-b-0"
                  >
                    <span className="text-[var(--tw-text-secondary)] truncate">
                      {mod?.shortName} · {t.title}
                    </span>
                    <span className="inline-flex items-center gap-0.5 shrink-0">
                      {[1, 2, 3].map((n) => (
                        <Star
                          key={n}
                          className={`h-3 w-3 ${
                            n <= stars
                              ? 'fill-[var(--tw-warm)] text-[var(--tw-warm)]'
                              : 'text-[var(--tw-border)]'
                          }`}
                        />
                      ))}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
