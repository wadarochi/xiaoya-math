import 'dotenv/config';
import express, { type NextFunction, type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import {
  computeMistakeFingerprint,
  createAuthSession,
  db,
  DEFAULT_PREFERENCES,
  hashPassword,
  hashSessionToken,
  parsePreferences,
  toSafeUser,
  verifyPassword,
  type DbUserRow,
  type SafeUser,
  type UserPreferences,
} from './server/db.ts';

interface AuthenticatedRequest extends Request {
  authUser?: SafeUser;
  authTokenHash?: string;
}

interface IncomingAttempt {
  questionIndex?: number;
  source: 'oral' | 'olympiad';
  grade: number;
  moduleId?: string;
  topicId: string;
  tier?: number;
  questionText: string;
  correctAnswer: string;
  userAnswer: string;
  isCorrect: boolean;
  hintsUsed?: number;
  timeSpentMs?: number;
  hints?: string[];
  explanation?: string;
  templateKey?: string;
}

interface IncomingSessionPayload {
  mode: 'oral_daily' | 'oral_free' | 'oral_timed' | 'olympiad';
  grade: number;
  moduleId?: string;
  topicId: string;
  topicTitle: string;
  durationSec: number;
  qpm?: number;
  createdAt?: string;
  attempts: IncomingAttempt[];
}

const USERNAME_RE = /^[a-zA-Z0-9_\-\u4e00-\u9fa5]{2,24}$/;

function clampInt(val: unknown, min: number, max: number, fallback: number): number {
  const n = typeof val === 'number' ? val : Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, Math.round(n)));
}

function clampString(val: unknown, maxLen: number, fallback = ''): string {
  if (typeof val !== 'string') return fallback;
  return val.trim().slice(0, maxLen);
}

function sanitizePreferences(input: unknown, base: UserPreferences): UserPreferences {
  if (!input || typeof input !== 'object') return base;
  const obj = input as Record<string, unknown>;
  const validThemes = new Set(['light', 'dark']);
  const validDark = new Set(['obsidian', 'espresso', 'forest', 'nordic', 'indigo']);
  const validScenes = new Set([
    'auto',
    'pure',
    'morning-meadow',
    'sunny-bookhouse',
    'starry-camping',
    'firefly-forest',
  ]);
  return {
    theme:
      typeof obj.theme === 'string' && validThemes.has(obj.theme)
        ? (obj.theme as UserPreferences['theme'])
        : base.theme,
    darkTheme:
      typeof obj.darkTheme === 'string' && validDark.has(obj.darkTheme)
        ? (obj.darkTheme as UserPreferences['darkTheme'])
        : base.darkTheme,
    backgroundScene:
      typeof obj.backgroundScene === 'string' && validScenes.has(obj.backgroundScene)
        ? (obj.backgroundScene as UserPreferences['backgroundScene'])
        : base.backgroundScene,
    soundEnabled:
      typeof obj.soundEnabled === 'boolean' ? obj.soundEnabled : base.soundEnabled,
  };
}

function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const header = req.headers.authorization || '';
  const match = header.match(/^Bearer\s+([a-f0-9]{32,128})$/i);
  if (!match) {
    res.status(401).json({ error: '请先登录学生账号' });
    return;
  }
  const tokenHash = hashSessionToken(match[1]);
  const sessionRow = db
    .prepare(
      `SELECT s.token_hash, s.expires_at, u.*
       FROM auth_sessions s
       JOIN users u ON u.id = s.user_id
       WHERE s.token_hash = ?`,
    )
    .get(tokenHash) as (DbUserRow & { token_hash: string; expires_at: string }) | undefined;

  if (!sessionRow) {
    res.status(401).json({ error: '登录状态已失效，请重新登录' });
    return;
  }
  if (new Date(sessionRow.expires_at).getTime() < Date.now()) {
    db.prepare(`DELETE FROM auth_sessions WHERE token_hash = ?`).run(tokenHash);
    res.status(401).json({ error: '登录已过期，请重新登录' });
    return;
  }

  req.authUser = toSafeUser(sessionRow);
  req.authTokenHash = tokenHash;
  next();
}

function getUserOverviewStats(userId: number) {
  const totals = db
    .prepare(
      `SELECT
        COUNT(*) AS sessionCount,
        COALESCE(SUM(total_count), 0) AS totalQuestions,
        COALESCE(SUM(correct_count), 0) AS totalCorrect,
        COALESCE(SUM(duration_sec), 0) AS totalDurationSec
       FROM practice_sessions
       WHERE user_id = ?`,
    )
    .get(userId) as {
    sessionCount: number;
    totalQuestions: number;
    totalCorrect: number;
    totalDurationSec: number;
  };

  const todayStats = db
    .prepare(
      `SELECT
        COALESCE(SUM(total_count), 0) AS todayQuestions,
        COALESCE(SUM(correct_count), 0) AS todayCorrect,
        COUNT(*) AS todaySessions
       FROM practice_sessions
       WHERE user_id = ? AND date(created_at, 'localtime') = date('now', 'localtime')`,
    )
    .get(userId) as {
    todayQuestions: number;
    todayCorrect: number;
    todaySessions: number;
  };

  const pendingMistakes = db
    .prepare(
      `SELECT COUNT(*) AS cnt FROM mistakes WHERE user_id = ? AND mastered = 0`,
    )
    .get(userId) as { cnt: number };

  const masteryStars = db
    .prepare(
      `SELECT COALESCE(SUM(stars), 0) AS totalStars, COUNT(*) AS touchedTopics
       FROM olympiad_mastery WHERE user_id = ?`,
    )
    .get(userId) as { totalStars: number; touchedTopics: number };

  const activeDates = db
    .prepare(
      `SELECT DISTINCT date(created_at, 'localtime') AS d
       FROM practice_sessions
       WHERE user_id = ?
       ORDER BY d DESC
       LIMIT 60`,
    )
    .all(userId) as Array<{ d: string }>;

  let streakDays = 0;
  if (activeDates.length > 0) {
    const today = new Date();
    const fmt = (dt: Date) =>
      `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(
        dt.getDate(),
      ).padStart(2, '0')}`;
    const set = new Set(activeDates.map((r) => r.d));
    const cursor = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    if (!set.has(fmt(cursor))) {
      cursor.setDate(cursor.getDate() - 1);
    }
    while (set.has(fmt(cursor))) {
      streakDays += 1;
      cursor.setDate(cursor.getDate() - 1);
    }
  }

  const dailyTrend = db
    .prepare(
      `SELECT
        date(created_at, 'localtime') AS dateKey,
        COALESCE(SUM(total_count), 0) AS totalCount,
        COALESCE(SUM(correct_count), 0) AS correctCount,
        COUNT(*) AS sessionCount
       FROM practice_sessions
       WHERE user_id = ?
       GROUP BY dateKey
       ORDER BY dateKey DESC
       LIMIT 14`,
    )
    .all(userId) as Array<{
    dateKey: string;
    totalCount: number;
    correctCount: number;
    sessionCount: number;
  }>;

  return {
    ...totals,
    ...todayStats,
    pendingMistakes: pendingMistakes.cnt,
    totalStars: masteryStars.totalStars,
    touchedTopics: masteryStars.touchedTopics,
    streakDays,
    dailyTrend: dailyTrend.reverse(),
  };
}

function saveSessionInTransaction(userId: number, payload: IncomingSessionPayload): number {
  const mode =
    payload.mode === 'oral_daily' ||
    payload.mode === 'oral_timed' ||
    payload.mode === 'olympiad'
      ? payload.mode
      : 'oral_free';
  const grade = clampInt(payload.grade, 1, 6, 3);
  const moduleId = clampString(payload.moduleId, 40);
  const topicId = clampString(payload.topicId, 80, 'general');
  const topicTitle = clampString(payload.topicTitle, 120, '综合练习');
  const durationSec = clampInt(payload.durationSec, 0, 86400, 0);
  const rawAttempts = Array.isArray(payload.attempts) ? payload.attempts.slice(0, 200) : [];

  const totalCount = rawAttempts.length;
  const correctCount = rawAttempts.filter((a) => Boolean(a.isCorrect)).length;
  const wrongCount = totalCount - correctCount;
  const qpm =
    typeof payload.qpm === 'number' && Number.isFinite(payload.qpm)
      ? Math.max(0, Math.min(300, Math.round(payload.qpm * 10) / 10))
      : durationSec > 0
        ? Math.round((correctCount / (durationSec / 60)) * 10) / 10
        : 0;
  const createdAt =
    typeof payload.createdAt === 'string' && !Number.isNaN(Date.parse(payload.createdAt))
      ? new Date(payload.createdAt).toISOString()
      : new Date().toISOString();

  const tx = db.transaction(() => {
    const insertSession = db.prepare(
      `INSERT INTO practice_sessions
        (user_id, mode, grade, module_id, topic_id, topic_title, total_count, correct_count, wrong_count, duration_sec, qpm, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    );
    const sessionRes = insertSession.run(
      userId,
      mode,
      grade,
      moduleId,
      topicId,
      topicTitle,
      totalCount,
      correctCount,
      wrongCount,
      durationSec,
      qpm,
      createdAt,
    );
    const sessionId = Number(sessionRes.lastInsertRowid);

    const insertAttempt = db.prepare(
      `INSERT INTO attempt_records
        (session_id, user_id, question_index, source, grade, module_id, topic_id, tier,
         question_text, correct_answer, user_answer, is_correct, hints_used, time_spent_ms,
         hints_json, explanation, template_key, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    );

    const upsertMistake = db.prepare(
      `INSERT INTO mistakes
        (user_id, fingerprint, source, grade, module_id, topic_id, topic_title, tier,
         question_text, correct_answer, user_last_answer, hints_json, explanation,
         template_key, wrong_count, correct_streak, mastered, last_attempted_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 0, 0, ?, ?)
       ON CONFLICT(user_id, fingerprint) DO UPDATE SET
         user_last_answer = excluded.user_last_answer,
         wrong_count = mistakes.wrong_count + 1,
         correct_streak = 0,
         mastered = 0,
         last_attempted_at = excluded.last_attempted_at,
         updated_at = excluded.updated_at`,
    );

    const upsertMastery = db.prepare(
      `INSERT INTO olympiad_mastery
        (user_id, topic_id, grade, module_id, stars, solved_count, best_tier, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(user_id, topic_id) DO UPDATE SET
         stars = MAX(olympiad_mastery.stars, excluded.stars),
         solved_count = olympiad_mastery.solved_count + excluded.solved_count,
         best_tier = MAX(olympiad_mastery.best_tier, excluded.best_tier),
         updated_at = excluded.updated_at`,
    );

    rawAttempts.forEach((a, idx) => {
      const source = a.source === 'olympiad' ? 'olympiad' : 'oral';
      const itemGrade = clampInt(a.grade, 1, 6, grade);
      const itemModule = clampString(a.moduleId, 40, moduleId);
      const itemTopic = clampString(a.topicId, 80, topicId);
      const tier = clampInt(a.tier, 1, 3, 1);
      const qText = clampString(a.questionText, 800, '');
      const correctAns = clampString(a.correctAnswer, 120, '');
      const userAns = clampString(a.userAnswer, 120, '');
      const isCorrect = a.isCorrect ? 1 : 0;
      const hintsUsed = clampInt(a.hintsUsed, 0, 10, 0);
      const timeSpentMs = clampInt(a.timeSpentMs, 0, 3600000, 0);
      const hintsArr = Array.isArray(a.hints)
        ? a.hints.slice(0, 5).map((h) => clampString(h, 400))
        : [];
      const hintsJson = JSON.stringify(hintsArr);
      const explanation = clampString(a.explanation, 1500, '');
      const templateKey = clampString(a.templateKey, 120, '');

      insertAttempt.run(
        sessionId,
        userId,
        clampInt(a.questionIndex, 0, 500, idx + 1),
        source,
        itemGrade,
        itemModule,
        itemTopic,
        tier,
        qText,
        correctAns,
        userAns,
        isCorrect,
        hintsUsed,
        timeSpentMs,
        hintsJson,
        explanation,
        templateKey,
        createdAt,
      );

      if (!isCorrect && qText) {
        const fp = computeMistakeFingerprint(source, itemTopic, qText);
        upsertMistake.run(
          userId,
          fp,
          source,
          itemGrade,
          itemModule,
          itemTopic,
          topicTitle,
          tier,
          qText,
          correctAns,
          userAns,
          hintsJson,
          explanation,
          templateKey,
          createdAt,
          createdAt,
        );
      }

      if (source === 'olympiad' && isCorrect) {
        upsertMastery.run(
          userId,
          itemTopic,
          itemGrade,
          itemModule,
          tier,
          1,
          tier,
          createdAt,
        );
      }
    });

    return sessionId;
  });

  return tx();
}

async function createServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'xiaoya-math', db: 'sqlite' });
  });

  // Register local student account
  app.post('/api/auth/register', (req, res) => {
    const username = clampString(req.body?.username, 24);
    const displayName = clampString(req.body?.displayName, 24) || username;
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const selectedGrade = clampInt(req.body?.selectedGrade, 1, 6, 3);
    const preferences = sanitizePreferences(req.body?.preferences, DEFAULT_PREFERENCES);

    if (!USERNAME_RE.test(username)) {
      res.status(400).json({ error: '用户名需为 2–24 位中英文、数字或下划线' });
      return;
    }
    if (password.length < 4 || password.length > 64) {
      res.status(400).json({ error: '密码长度需在 4–64 个字符之间' });
      return;
    }

    const existing = db
      .prepare(`SELECT id FROM users WHERE username = ?`)
      .get(username) as { id: number } | undefined;
    if (existing) {
      res.status(409).json({ error: '该用户名已存在，请换一个或直接登录' });
      return;
    }

    const passwordHash = hashPassword(password);
    const result = db
      .prepare(
        `INSERT INTO users (username, display_name, password_hash, selected_grade, preferences_json)
         VALUES (?, ?, ?, ?, ?)`,
      )
      .run(username, displayName, passwordHash, selectedGrade, JSON.stringify(preferences));

    const userId = Number(result.lastInsertRowid);

    // Optional migration of guest sessions on registration
    if (Array.isArray(req.body?.guestSessions)) {
      const guestSessions = (req.body.guestSessions as IncomingSessionPayload[]).slice(0, 50);
      for (const gs of guestSessions) {
        if (gs && Array.isArray(gs.attempts) && gs.attempts.length > 0) {
          saveSessionInTransaction(userId, gs);
        }
      }
    }

    const token = createAuthSession(userId);
    const userRow = db
      .prepare(`SELECT * FROM users WHERE id = ?`)
      .get(userId) as DbUserRow;

    res.status(201).json({
      token,
      user: toSafeUser(userRow),
      stats: getUserOverviewStats(userId),
    });
  });

  // Login local student account
  app.post('/api/auth/login', (req, res) => {
    const username = clampString(req.body?.username, 24);
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!username || !password) {
      res.status(400).json({ error: '请输入用户名和密码' });
      return;
    }

    const userRow = db
      .prepare(`SELECT * FROM users WHERE username = ?`)
      .get(username) as DbUserRow | undefined;

    if (!userRow || !verifyPassword(password, userRow.password_hash)) {
      res.status(401).json({ error: '用户名或密码不正确' });
      return;
    }

    // Optional import of guest sessions accumulated before login
    if (Array.isArray(req.body?.guestSessions)) {
      const guestSessions = (req.body.guestSessions as IncomingSessionPayload[]).slice(0, 50);
      for (const gs of guestSessions) {
        if (gs && Array.isArray(gs.attempts) && gs.attempts.length > 0) {
          saveSessionInTransaction(userRow.id, gs);
        }
      }
    }

    const token = createAuthSession(userRow.id);
    res.json({
      token,
      user: toSafeUser(userRow),
      stats: getUserOverviewStats(userRow.id),
    });
  });

  // Logout
  app.post('/api/auth/logout', requireAuth, (req: AuthenticatedRequest, res) => {
    if (req.authTokenHash) {
      db.prepare(`DELETE FROM auth_sessions WHERE token_hash = ?`).run(req.authTokenHash);
    }
    res.json({ ok: true });
  });

  // Current user + overview stats
  app.get('/api/auth/me', requireAuth, (req: AuthenticatedRequest, res) => {
    const user = req.authUser!;
    res.json({
      user,
      stats: getUserOverviewStats(user.id),
    });
  });

  // Update user preferences & grade
  app.patch('/api/user/preferences', requireAuth, (req: AuthenticatedRequest, res) => {
    const user = req.authUser!;
    const currentRow = db
      .prepare(`SELECT * FROM users WHERE id = ?`)
      .get(user.id) as DbUserRow;
    const currentPrefs = parsePreferences(currentRow.preferences_json);

    const nextDisplayName =
      typeof req.body?.displayName === 'string' && req.body.displayName.trim().length > 0
        ? clampString(req.body.displayName, 24)
        : currentRow.display_name;
    const nextGrade =
      req.body?.selectedGrade !== undefined
        ? clampInt(req.body.selectedGrade, 1, 6, currentRow.selected_grade)
        : currentRow.selected_grade;
    const nextPrefs = sanitizePreferences(req.body?.preferences, currentPrefs);

    db.prepare(
      `UPDATE users
       SET display_name = ?, selected_grade = ?, preferences_json = ?, updated_at = datetime('now')
       WHERE id = ?`,
    ).run(nextDisplayName, nextGrade, JSON.stringify(nextPrefs), user.id);

    const updated = db.prepare(`SELECT * FROM users WHERE id = ?`).get(user.id) as DbUserRow;
    res.json({ user: toSafeUser(updated) });
  });

  // Submit practice session with full per-question attempts
  app.post('/api/sessions', requireAuth, (req: AuthenticatedRequest, res) => {
    const user = req.authUser!;
    const payload = req.body as IncomingSessionPayload;
    if (!payload || !Array.isArray(payload.attempts) || payload.attempts.length === 0) {
      res.status(400).json({ error: '练习记录不能为空' });
      return;
    }

    const sessionId = saveSessionInTransaction(user.id, payload);
    const sessionRow = db
      .prepare(`SELECT * FROM practice_sessions WHERE id = ? AND user_id = ?`)
      .get(sessionId, user.id);

    res.status(201).json({
      session: sessionRow,
      stats: getUserOverviewStats(user.id),
    });
  });

  // List past practice sessions
  app.get('/api/sessions', requireAuth, (req: AuthenticatedRequest, res) => {
    const user = req.authUser!;
    const limit = clampInt(req.query.limit, 1, 50, 20);
    const offset = clampInt(req.query.offset, 0, 10000, 0);
    const gradeFilter = req.query.grade ? clampInt(req.query.grade, 1, 6, 0) : 0;
    const modeFilter = typeof req.query.mode === 'string' ? req.query.mode : '';

    const conditions = ['user_id = ?'];
    const params: unknown[] = [user.id];

    if (gradeFilter >= 1 && gradeFilter <= 6) {
      conditions.push('grade = ?');
      params.push(gradeFilter);
    }
    if (['oral_daily', 'oral_free', 'oral_timed', 'olympiad'].includes(modeFilter)) {
      conditions.push('mode = ?');
      params.push(modeFilter);
    }

    const whereSql = conditions.join(' AND ');
    const rows = db
      .prepare(
        `SELECT * FROM practice_sessions
         WHERE ${whereSql}
         ORDER BY created_at DESC, id DESC
         LIMIT ? OFFSET ?`,
      )
      .all(...params, limit, offset);

    const countRow = db
      .prepare(`SELECT COUNT(*) AS total FROM practice_sessions WHERE ${whereSql}`)
      .get(...params) as { total: number };

    res.json({
      sessions: rows,
      total: countRow.total,
    });
  });

  // Get single test session + ALL per-question attempts (exact right/wrong history)
  app.get('/api/sessions/:id', requireAuth, (req: AuthenticatedRequest, res) => {
    const user = req.authUser!;
    const sessionId = clampInt(req.params.id, 1, 1_000_000_000, 0);
    if (!sessionId) {
      res.status(400).json({ error: '无效的测试记录编号' });
      return;
    }

    const session = db
      .prepare(`SELECT * FROM practice_sessions WHERE id = ? AND user_id = ?`)
      .get(sessionId, user.id);

    if (!session) {
      res.status(404).json({ error: '未找到该测试记录' });
      return;
    }

    const attempts = db
      .prepare(
        `SELECT * FROM attempt_records
         WHERE session_id = ? AND user_id = ?
         ORDER BY question_index ASC, id ASC`,
      )
      .all(sessionId, user.id) as Array<Record<string, unknown>>;

    res.json({
      session,
      attempts: attempts.map((a) => ({
        ...a,
        is_correct: Boolean(a.is_correct),
        hints: (() => {
          try {
            return JSON.parse(String(a.hints_json || '[]'));
          } catch {
            return [];
          }
        })(),
      })),
    });
  });

  // List mistakes
  app.get('/api/mistakes', requireAuth, (req: AuthenticatedRequest, res) => {
    const user = req.authUser!;
    const gradeFilter = req.query.grade ? clampInt(req.query.grade, 1, 6, 0) : 0;
    const sourceFilter = typeof req.query.source === 'string' ? req.query.source : '';
    const moduleFilter = typeof req.query.moduleId === 'string' ? req.query.moduleId : '';
    const statusFilter = typeof req.query.status === 'string' ? req.query.status : 'all';

    const conditions = ['user_id = ?'];
    const params: unknown[] = [user.id];

    if (gradeFilter >= 1 && gradeFilter <= 6) {
      conditions.push('grade = ?');
      params.push(gradeFilter);
    }
    if (sourceFilter === 'oral' || sourceFilter === 'olympiad') {
      conditions.push('source = ?');
      params.push(sourceFilter);
    }
    if (moduleFilter) {
      conditions.push('module_id = ?');
      params.push(moduleFilter.slice(0, 40));
    }
    if (statusFilter === 'pending') {
      conditions.push('mastered = 0');
    } else if (statusFilter === 'mastered') {
      conditions.push('mastered = 1');
    }

    const rows = db
      .prepare(
        `SELECT * FROM mistakes
         WHERE ${conditions.join(' AND ')}
         ORDER BY mastered ASC, updated_at DESC, id DESC
         LIMIT 200`,
      )
      .all(...params) as Array<Record<string, unknown>>;

    res.json({
      mistakes: rows.map((m) => ({
        ...m,
        mastered: Boolean(m.mastered),
        hints: (() => {
          try {
            return JSON.parse(String(m.hints_json || '[]'));
          } catch {
            return [];
          }
        })(),
      })),
    });
  });

  // Review a mistake (retry original or solve variant)
  app.post('/api/mistakes/:id/review', requireAuth, (req: AuthenticatedRequest, res) => {
    const user = req.authUser!;
    const mistakeId = clampInt(req.params.id, 1, 1_000_000_000, 0);
    const isCorrect = Boolean(req.body?.isCorrect);
    const userAnswer = clampString(req.body?.userAnswer, 120);

    const existing = db
      .prepare(`SELECT * FROM mistakes WHERE id = ? AND user_id = ?`)
      .get(mistakeId, user.id) as
      | { id: number; wrong_count: number; correct_streak: number; mastered: number }
      | undefined;

    if (!existing) {
      res.status(404).json({ error: '未找到该错题' });
      return;
    }

    const nextStreak = isCorrect ? existing.correct_streak + 1 : 0;
    const nextWrong = isCorrect ? existing.wrong_count : existing.wrong_count + 1;
    const nextMastered = nextStreak >= 2 ? 1 : isCorrect ? existing.mastered : 0;

    db.prepare(
      `UPDATE mistakes
       SET correct_streak = ?, wrong_count = ?, mastered = ?,
           user_last_answer = CASE WHEN ? != '' THEN ? ELSE user_last_answer END,
           last_attempted_at = datetime('now'),
           updated_at = datetime('now')
       WHERE id = ? AND user_id = ?`,
    ).run(nextStreak, nextWrong, nextMastered, userAnswer, userAnswer, mistakeId, user.id);

    const updated = db
      .prepare(`SELECT * FROM mistakes WHERE id = ? AND user_id = ?`)
      .get(mistakeId, user.id) as Record<string, unknown>;

    res.json({
      mistake: {
        ...updated,
        mastered: Boolean(updated.mastered),
        hints: (() => {
          try {
            return JSON.parse(String(updated.hints_json || '[]'));
          } catch {
            return [];
          }
        })(),
      },
      stats: getUserOverviewStats(user.id),
    });
  });

  // Toggle mistake mastered manually
  app.patch('/api/mistakes/:id', requireAuth, (req: AuthenticatedRequest, res) => {
    const user = req.authUser!;
    const mistakeId = clampInt(req.params.id, 1, 1_000_000_000, 0);
    const mastered = req.body?.mastered ? 1 : 0;

    const info = db
      .prepare(
        `UPDATE mistakes SET mastered = ?, updated_at = datetime('now') WHERE id = ? AND user_id = ?`,
      )
      .run(mastered, mistakeId, user.id);

    if (info.changes === 0) {
      res.status(404).json({ error: '未找到该错题' });
      return;
    }
    res.json({ ok: true, mastered: Boolean(mastered), stats: getUserOverviewStats(user.id) });
  });

  // Delete a mistake
  app.delete('/api/mistakes/:id', requireAuth, (req: AuthenticatedRequest, res) => {
    const user = req.authUser!;
    const mistakeId = clampInt(req.params.id, 1, 1_000_000_000, 0);
    db.prepare(`DELETE FROM mistakes WHERE id = ? AND user_id = ?`).run(mistakeId, user.id);
    res.json({ ok: true, stats: getUserOverviewStats(user.id) });
  });

  // Olympiad mastery progress
  app.get('/api/mastery', requireAuth, (req: AuthenticatedRequest, res) => {
    const user = req.authUser!;
    const rows = db
      .prepare(`SELECT * FROM olympiad_mastery WHERE user_id = ?`)
      .all(user.id);
    res.json({ mastery: rows, stats: getUserOverviewStats(user.id) });
  });

  // Export portable JSON backup of authenticated account's complete records
  app.get('/api/export', requireAuth, (req: AuthenticatedRequest, res) => {
    const user = req.authUser!;
    const sessions = db
      .prepare(`SELECT * FROM practice_sessions WHERE user_id = ? ORDER BY created_at DESC`)
      .all(user.id) as Array<{ id: number }>;

    const attemptsBySession = new Map<number, unknown[]>();
    const allAttempts = db
      .prepare(
        `SELECT * FROM attempt_records WHERE user_id = ? ORDER BY session_id ASC, question_index ASC`,
      )
      .all(user.id) as Array<{ session_id: number }>;

    for (const a of allAttempts) {
      const list = attemptsBySession.get(a.session_id) ?? [];
      list.push(a);
      attemptsBySession.set(a.session_id, list);
    }

    const mistakes = db
      .prepare(`SELECT * FROM mistakes WHERE user_id = ? ORDER BY updated_at DESC`)
      .all(user.id);
    const mastery = db
      .prepare(`SELECT * FROM olympiad_mastery WHERE user_id = ?`)
      .all(user.id);

    res.json({
      app: 'xiaoya-math',
      version: 1,
      exportedAt: new Date().toISOString(),
      user,
      sessions: sessions.map((s) => ({
        ...s,
        attempts: attemptsBySession.get(s.id) ?? [],
      })),
      mistakes,
      mastery,
    });
  });

  // Serve Vite dev middleware or static dist in production
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('App build not found. Run npm run build first.');
      }
    });
  }

  const port = Number(process.env.PORT || 3000);
  const host = process.env.HOST?.trim() || '0.0.0.0';
  app.listen(port, host, () => {
    console.log(`xiaoya-math server listening on http://${host}:${port}`);
  });
}

createServer().catch((err) => {
  console.error('Failed to start xiaoya-math server:', err);
  process.exit(1);
});
