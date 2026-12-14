export type ActiveTab = 'oral' | 'olympiad' | 'mistakes' | 'profile';

export type GradeLevel = 1 | 2 | 3 | 4 | 5 | 6;

export type ThemeMode = 'light' | 'dark';

export type DarkThemePreset = 'obsidian' | 'espresso' | 'forest' | 'nordic' | 'indigo';

export type BackgroundSceneId =
  | 'auto'
  | 'pure'
  | 'morning-meadow'
  | 'sunny-bookhouse'
  | 'starry-camping'
  | 'firefly-forest';

export interface UserPreferences {
  theme: ThemeMode;
  darkTheme: DarkThemePreset;
  backgroundScene: BackgroundSceneId;
  soundEnabled: boolean;
}

export type OlympiadModuleId =
  | 'calculation'
  | 'word_problem'
  | 'motion'
  | 'geometry'
  | 'number_theory'
  | 'counting'
  | 'logic';

export type OlympiadTier = 1 | 2 | 3;

export type CalculationStage = 'explore' | 'sail' | 'canyon';

export interface OralTopic {
  id: string;
  grade: GradeLevel;
  title: string;
  subtitle: string;
  answerHint: string;
  stage?: CalculationStage;
}

export interface OralProblem {
  id: string;
  grade: GradeLevel;
  topicId: string;
  topicTitle: string;
  questionText: string;
  correctAnswer: string;
  answerHint: string;
  explanation: string;
  templateKey: string;
  stage?: CalculationStage;
  stageLabel?: string;
  stageNote?: string;
}

export type OlympiadDiagramData =
  | {
      type: 'segments';
      title: string;
      rows: Array<{ label: string; units: number; highlightText?: string }>;
      totalLabel?: string;
      diffLabel?: string;
    }
  | {
      type: 'motion';
      mode: 'meet' | 'chase' | 'bridge';
      leftLabel: string;
      rightLabel: string;
      leftSpeed: string;
      rightSpeed?: string;
      distanceLabel: string;
      note?: string;
    }
  | {
      type: 'geometry';
      shape: 'rect' | 'triangle' | 'composite' | 'circle' | 'cuboid';
      dimA: string;
      dimB?: string;
      dimC?: string;
      caption: string;
    }
  | {
      type: 'venn';
      leftLabel: string;
      rightLabel: string;
      leftVal: number;
      rightVal: number;
      overlapVal: number | string;
      totalLabel: string;
    }
  | {
      type: 'sequence';
      items: Array<string | number>;
      caption: string;
    };

export interface OlympiadProblem {
  id: string;
  grade: GradeLevel;
  moduleId: OlympiadModuleId;
  topicId: string;
  topicTitle: string;
  tier: OlympiadTier;
  questionText: string;
  correctAnswer: string;
  unit: string;
  hints: [string, string];
  explanation: string;
  templateKey: string;
  diagram?: OlympiadDiagramData;
}

export interface OlympiadTopicMeta {
  id: string;
  grade: GradeLevel;
  moduleId: OlympiadModuleId;
  season: '暑假启蒙' | '秋季夯实' | '寒假突破' | '春季冲刺';
  title: string;
  formulaTitle: string;
  formulaRule: string;
  keyPoints: string[];
  generate: (tier: OlympiadTier) => OlympiadProblem;
}

export interface SafeUser {
  id: number;
  username: string;
  displayName: string;
  selectedGrade: GradeLevel;
  preferences: UserPreferences;
  createdAt: string;
}

export interface OverviewStats {
  sessionCount: number;
  totalQuestions: number;
  totalCorrect: number;
  totalDurationSec: number;
  todayQuestions: number;
  todayCorrect: number;
  todaySessions: number;
  pendingMistakes: number;
  totalStars: number;
  touchedTopics: number;
  streakDays: number;
  dailyTrend: Array<{
    dateKey: string;
    totalCount: number;
    correctCount: number;
    sessionCount: number;
  }>;
}

export interface AttemptDraft {
  questionIndex: number;
  source: 'oral' | 'olympiad';
  grade: GradeLevel;
  moduleId?: string;
  topicId: string;
  tier?: OlympiadTier;
  questionText: string;
  correctAnswer: string;
  userAnswer: string;
  isCorrect: boolean;
  hintsUsed?: number;
  timeSpentMs: number;
  hints?: string[];
  explanation: string;
  templateKey: string;
}

export interface SessionSubmission {
  mode: 'oral_daily' | 'oral_free' | 'oral_timed' | 'olympiad';
  grade: GradeLevel;
  moduleId?: string;
  topicId: string;
  topicTitle: string;
  durationSec: number;
  qpm?: number;
  createdAt?: string;
  attempts: AttemptDraft[];
}

export interface PracticeSessionRow {
  id: number;
  mode: 'oral_daily' | 'oral_free' | 'oral_timed' | 'olympiad';
  grade: number;
  module_id: string;
  topic_id: string;
  topic_title: string;
  total_count: number;
  correct_count: number;
  wrong_count: number;
  duration_sec: number;
  qpm: number;
  created_at: string;
}

export interface AttemptRecordRow {
  id: number;
  session_id: number;
  question_index: number;
  source: 'oral' | 'olympiad';
  grade: number;
  module_id: string;
  topic_id: string;
  tier: number;
  question_text: string;
  correct_answer: string;
  user_answer: string;
  is_correct: boolean;
  hints_used: number;
  time_spent_ms: number;
  hints: string[];
  explanation: string;
  template_key: string;
  created_at: string;
}

export interface MistakeRow {
  id: number;
  source: 'oral' | 'olympiad';
  grade: number;
  module_id: string;
  topic_id: string;
  topic_title: string;
  tier: number;
  question_text: string;
  correct_answer: string;
  user_last_answer: string;
  hints: string[];
  explanation: string;
  template_key: string;
  wrong_count: number;
  correct_streak: number;
  mastered: boolean;
  last_attempted_at: string;
  updated_at: string;
}

export interface MasteryRow {
  topic_id: string;
  grade: number;
  module_id: OlympiadModuleId;
  stars: number;
  solved_count: number;
  best_tier: number;
  updated_at: string;
}
