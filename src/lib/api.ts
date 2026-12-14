import type {
  AttemptRecordRow,
  GradeLevel,
  MasteryRow,
  MistakeRow,
  OverviewStats,
  PracticeSessionRow,
  SafeUser,
  SessionSubmission,
  UserPreferences,
} from '../types';

export const DEFAULT_PREFS: UserPreferences = {
  theme: 'light',
  darkTheme: 'obsidian',
  backgroundScene: 'auto',
  soundEnabled: true,
};

// Keep auth token strictly in memory (never written to localStorage/sessionStorage)
let authTokenInMemory: string | null = null;

export function setAuthToken(token: string | null): void {
  authTokenInMemory = token;
}

export function getAuthToken(): string | null {
  return authTokenInMemory;
}

async function apiRequest<T>(url: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers);
  if (!headers.has('Content-Type') && options.body) {
    headers.set('Content-Type', 'application/json');
  }
  if (authTokenInMemory) {
    headers.set('Authorization', `Bearer ${authTokenInMemory}`);
  }

  const res = await fetch(url, { ...options, headers });
  const text = await res.text();
  let data: unknown = {};
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    data = { error: text || '服务响应异常' };
  }

  if (!res.ok) {
    const errMsg =
      typeof data === 'object' && data && 'error' in data
        ? String((data as { error: unknown }).error)
        : `请求失败 (${res.status})`;
    throw new Error(errMsg);
  }
  return data as T;
}

export async function registerAccount(params: {
  username: string;
  displayName: string;
  password: string;
  selectedGrade: GradeLevel;
  preferences: UserPreferences;
  guestSessions?: SessionSubmission[];
}): Promise<{ token: string; user: SafeUser; stats: OverviewStats }> {
  const res = await apiRequest<{ token: string; user: SafeUser; stats: OverviewStats }>(
    '/api/auth/register',
    {
      method: 'POST',
      body: JSON.stringify(params),
    },
  );
  setAuthToken(res.token);
  return res;
}

export async function loginAccount(params: {
  username: string;
  password: string;
  guestSessions?: SessionSubmission[];
}): Promise<{ token: string; user: SafeUser; stats: OverviewStats }> {
  const res = await apiRequest<{ token: string; user: SafeUser; stats: OverviewStats }>(
    '/api/auth/login',
    {
      method: 'POST',
      body: JSON.stringify(params),
    },
  );
  setAuthToken(res.token);
  return res;
}

export async function logoutAccount(): Promise<void> {
  if (authTokenInMemory) {
    try {
      await apiRequest('/api/auth/logout', { method: 'POST' });
    } catch {
      // Ignore network errors on logout
    }
  }
  setAuthToken(null);
}

export async function updateServerPreferences(patch: {
  displayName?: string;
  selectedGrade?: GradeLevel;
  preferences?: Partial<UserPreferences>;
}): Promise<{ user: SafeUser }> {
  return apiRequest<{ user: SafeUser }>('/api/user/preferences', {
    method: 'PATCH',
    body: JSON.stringify(patch),
  });
}

export async function submitServerSession(
  payload: SessionSubmission,
): Promise<{ session: PracticeSessionRow; stats: OverviewStats }> {
  return apiRequest<{ session: PracticeSessionRow; stats: OverviewStats }>('/api/sessions', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function fetchServerSessions(params?: {
  limit?: number;
  offset?: number;
  grade?: number;
  mode?: string;
}): Promise<{ sessions: PracticeSessionRow[]; total: number }> {
  const qs = new URLSearchParams();
  if (params?.limit) qs.set('limit', String(params.limit));
  if (params?.offset) qs.set('offset', String(params.offset));
  if (params?.grade) qs.set('grade', String(params.grade));
  if (params?.mode) qs.set('mode', params.mode);
  const query = qs.toString();
  return apiRequest<{ sessions: PracticeSessionRow[]; total: number }>(
    `/api/sessions${query ? `?${query}` : ''}`,
  );
}

export async function fetchSessionDetail(
  sessionId: number,
): Promise<{ session: PracticeSessionRow; attempts: AttemptRecordRow[] }> {
  return apiRequest<{ session: PracticeSessionRow; attempts: AttemptRecordRow[] }>(
    `/api/sessions/${sessionId}`,
  );
}

export async function fetchServerMistakes(params?: {
  grade?: number;
  source?: string;
  moduleId?: string;
  status?: string;
}): Promise<{ mistakes: MistakeRow[] }> {
  const qs = new URLSearchParams();
  if (params?.grade) qs.set('grade', String(params.grade));
  if (params?.source) qs.set('source', params.source);
  if (params?.moduleId) qs.set('moduleId', params.moduleId);
  if (params?.status) qs.set('status', params.status);
  const query = qs.toString();
  return apiRequest<{ mistakes: MistakeRow[] }>(`/api/mistakes${query ? `?${query}` : ''}`);
}

export async function reviewServerMistake(
  id: number,
  isCorrect: boolean,
  userAnswer: string,
): Promise<{ mistake: MistakeRow; stats: OverviewStats }> {
  return apiRequest<{ mistake: MistakeRow; stats: OverviewStats }>(`/api/mistakes/${id}/review`, {
    method: 'POST',
    body: JSON.stringify({ isCorrect, userAnswer }),
  });
}

export async function toggleServerMistakeMastered(
  id: number,
  mastered: boolean,
): Promise<{ ok: boolean; mastered: boolean; stats: OverviewStats }> {
  return apiRequest<{ ok: boolean; mastered: boolean; stats: OverviewStats }>(
    `/api/mistakes/${id}`,
    {
      method: 'PATCH',
      body: JSON.stringify({ mastered }),
    },
  );
}

export async function deleteServerMistake(
  id: number,
): Promise<{ ok: boolean; stats: OverviewStats }> {
  return apiRequest<{ ok: boolean; stats: OverviewStats }>(`/api/mistakes/${id}`, {
    method: 'DELETE',
  });
}

export async function fetchServerMastery(): Promise<{
  mastery: MasteryRow[];
  stats: OverviewStats;
}> {
  return apiRequest<{ mastery: MasteryRow[]; stats: OverviewStats }>('/api/mastery');
}

export async function exportServerBackup(): Promise<unknown> {
  return apiRequest<unknown>('/api/export');
}

// ===== Guest local fallback (non-sensitive UI preferences & unsaved guest sessions) =====
const PREFS_KEY = 'xiaoya_math_prefs_v1';
const GRADE_KEY = 'xiaoya_math_grade_v1';
const GUEST_SESSIONS_KEY = 'xiaoya_math_guest_sessions_v1';

export function loadLocalPrefs(): UserPreferences {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (!raw) return { ...DEFAULT_PREFS };
    return { ...DEFAULT_PREFS, ...(JSON.parse(raw) as Partial<UserPreferences>) };
  } catch {
    return { ...DEFAULT_PREFS };
  }
}

export function saveLocalPrefs(prefs: UserPreferences): void {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadLocalGrade(): GradeLevel {
  try {
    const v = Number(localStorage.getItem(GRADE_KEY));
    if (v >= 1 && v <= 6) return v as GradeLevel;
  } catch {
    // ignore
  }
  return 3;
}

export function saveLocalGrade(grade: GradeLevel): void {
  try {
    localStorage.setItem(GRADE_KEY, String(grade));
  } catch {
    // ignore
  }
}

export interface GuestStoredSession extends SessionSubmission {
  localId: number;
  createdAt: string;
}

export function loadGuestSessions(): GuestStoredSession[] {
  try {
    const raw = localStorage.getItem(GUEST_SESSIONS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveGuestSessions(list: GuestStoredSession[]): void {
  try {
    localStorage.setItem(GUEST_SESSIONS_KEY, JSON.stringify(list.slice(0, 60)));
  } catch {
    // ignore
  }
}

export function clearGuestSessions(): void {
  try {
    localStorage.removeItem(GUEST_SESSIONS_KEY);
  } catch {
    // ignore
  }
}
