import Database from 'better-sqlite3';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';

export interface UserPreferences {
  theme: 'light' | 'dark';
  darkTheme: 'obsidian' | 'espresso' | 'forest' | 'nordic' | 'indigo';
  backgroundScene:
    | 'auto'
    | 'pure'
    | 'morning-meadow'
    | 'sunny-bookhouse'
    | 'starry-camping'
    | 'firefly-forest';
  soundEnabled: boolean;
}

export const DEFAULT_PREFERENCES: UserPreferences = {
  theme: 'light',
  darkTheme: 'obsidian',
  backgroundScene: 'auto',
  soundEnabled: true,
};

export interface DbUserRow {
  id: number;
  username: string;
  display_name: string;
  password_hash: string;
  selected_grade: number;
  preferences_json: string;
  created_at: string;
  updated_at: string;
}

export interface SafeUser {
  id: number;
  username: string;
  displayName: string;
  selectedGrade: number;
  preferences: UserPreferences;
  createdAt: string;
}

function normalizeDbInput(rawValue: string): string {
  const trimmed = rawValue.trim();
  if (trimmed.startsWith('sqlite:///')) {
    return trimmed.slice('sqlite://'.length);
  }
  if (trimmed.startsWith('sqlite://')) {
    return trimmed.slice('sqlite://'.length);
  }
  if (trimmed.startsWith('file:')) {
    return trimmed.slice('file:'.length);
  }
  return trimmed;
}

function resolveDatabasePath(): string {
  const configured = process.env.DATABASE_URL?.trim() || process.env.DB_PATH?.trim() || '';
  const raw = configured ? normalizeDbInput(configured) : './data/xiaoya-math.db';
  const baseDir = path.resolve(process.cwd());
  const resolved = path.resolve(baseDir, raw);
  // Keep relative paths safely confined inside project directory; honor explicit absolute paths set by deployer
  if (!path.isAbsolute(raw) && !resolved.startsWith(baseDir + path.sep)) {
    return path.resolve(baseDir, 'data', 'xiaoya-math.db');
  }
  return resolved;
}

export const dbFilePath = resolveDatabasePath();
export const dbConfiguredViaEnv = Boolean(
  process.env.DATABASE_URL?.trim() || process.env.DB_PATH?.trim(),
);

fs.mkdirSync(path.dirname(dbFilePath), { recursive: true });

export const db = new Database(dbFilePath);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');
db.pragma('busy_timeout = 5000');

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT NOT NULL UNIQUE COLLATE NOCASE,
    display_name TEXT NOT NULL,
    password_hash TEXT NOT NULL,
    selected_grade INTEGER NOT NULL DEFAULT 3,
    preferences_json TEXT NOT NULL DEFAULT '{}',
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS auth_sessions (
    token_hash TEXT PRIMARY KEY,
    user_id INTEGER NOT NULL,
    expires_at TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE INDEX IF NOT EXISTS idx_auth_sessions_user ON auth_sessions(user_id);

  CREATE TABLE IF NOT EXISTS practice_sessions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    mode TEXT NOT NULL,
    grade INTEGER NOT NULL,
    module_id TEXT NOT NULL DEFAULT '',
    topic_id TEXT NOT NULL,
    topic_title TEXT NOT NULL,
    total_count INTEGER NOT NULL DEFAULT 0,
    correct_count INTEGER NOT NULL DEFAULT 0,
    wrong_count INTEGER NOT NULL DEFAULT 0,
    duration_sec INTEGER NOT NULL DEFAULT 0,
    qpm REAL NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE INDEX IF NOT EXISTS idx_practice_sessions_user_time
    ON practice_sessions(user_id, created_at DESC, id DESC);

  CREATE TABLE IF NOT EXISTS attempt_records (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    session_id INTEGER NOT NULL,
    user_id INTEGER NOT NULL,
    question_index INTEGER NOT NULL DEFAULT 0,
    source TEXT NOT NULL,
    grade INTEGER NOT NULL,
    module_id TEXT NOT NULL DEFAULT '',
    topic_id TEXT NOT NULL,
    tier INTEGER NOT NULL DEFAULT 1,
    question_text TEXT NOT NULL,
    correct_answer TEXT NOT NULL,
    user_answer TEXT NOT NULL DEFAULT '',
    is_correct INTEGER NOT NULL DEFAULT 0,
    hints_used INTEGER NOT NULL DEFAULT 0,
    time_spent_ms INTEGER NOT NULL DEFAULT 0,
    hints_json TEXT NOT NULL DEFAULT '[]',
    explanation TEXT NOT NULL DEFAULT '',
    template_key TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (session_id) REFERENCES practice_sessions(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE INDEX IF NOT EXISTS idx_attempt_records_session
    ON attempt_records(session_id, question_index ASC);

  CREATE INDEX IF NOT EXISTS idx_attempt_records_user
    ON attempt_records(user_id, created_at DESC);

  CREATE TABLE IF NOT EXISTS mistakes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    fingerprint TEXT NOT NULL,
    source TEXT NOT NULL,
    grade INTEGER NOT NULL,
    module_id TEXT NOT NULL DEFAULT '',
    topic_id TEXT NOT NULL,
    topic_title TEXT NOT NULL DEFAULT '',
    tier INTEGER NOT NULL DEFAULT 1,
    question_text TEXT NOT NULL,
    correct_answer TEXT NOT NULL,
    user_last_answer TEXT NOT NULL DEFAULT '',
    hints_json TEXT NOT NULL DEFAULT '[]',
    explanation TEXT NOT NULL DEFAULT '',
    template_key TEXT NOT NULL DEFAULT '',
    wrong_count INTEGER NOT NULL DEFAULT 1,
    correct_streak INTEGER NOT NULL DEFAULT 0,
    mastered INTEGER NOT NULL DEFAULT 0,
    last_attempted_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now')),
    UNIQUE(user_id, fingerprint),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE INDEX IF NOT EXISTS idx_mistakes_user_status
    ON mistakes(user_id, mastered, updated_at DESC);

  CREATE TABLE IF NOT EXISTS olympiad_mastery (
    user_id INTEGER NOT NULL,
    topic_id TEXT NOT NULL,
    grade INTEGER NOT NULL,
    module_id TEXT NOT NULL,
    stars INTEGER NOT NULL DEFAULT 0,
    solved_count INTEGER NOT NULL DEFAULT 0,
    best_tier INTEGER NOT NULL DEFAULT 0,
    updated_at TEXT NOT NULL DEFAULT (datetime('now')),
    PRIMARY KEY (user_id, topic_id),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );
`);

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const parts = stored.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  if (!salt || !keyHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const storedBuf = Buffer.from(keyHex, 'hex');
  if (derived.length !== storedBuf.length) return false;
  return crypto.timingSafeEqual(derived, storedBuf);
}

export function hashSessionToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export function createAuthSession(userId: number): string {
  const token = crypto.randomBytes(32).toString('hex');
  const tokenHash = hashSessionToken(token);
  const ttlDaysRaw = Number(process.env.SESSION_TTL_DAYS || 30);
  const ttlDays = Number.isFinite(ttlDaysRaw) ? Math.max(1, Math.min(365, ttlDaysRaw)) : 30;
  const expiresAt = new Date(Date.now() + ttlDays * 24 * 60 * 60 * 1000).toISOString();
  db.prepare(
    `INSERT INTO auth_sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)`,
  ).run(tokenHash, userId, expiresAt);
  return token;
}

export function parsePreferences(rawJson: string): UserPreferences {
  try {
    const parsed = JSON.parse(rawJson || '{}') as Partial<UserPreferences>;
    return {
      ...DEFAULT_PREFERENCES,
      ...parsed,
    };
  } catch {
    return { ...DEFAULT_PREFERENCES };
  }
}

export function toSafeUser(row: DbUserRow): SafeUser {
  return {
    id: row.id,
    username: row.username,
    displayName: row.display_name,
    selectedGrade: row.selected_grade,
    preferences: parsePreferences(row.preferences_json),
    createdAt: row.created_at,
  };
}

export function computeMistakeFingerprint(
  source: string,
  topicId: string,
  questionText: string,
): string {
  return crypto
    .createHash('sha256')
    .update(`${source}|${topicId}|${questionText.trim()}`)
    .digest('hex')
    .slice(0, 32);
}
