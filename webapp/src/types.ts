export interface TestListItem {
  id: string;
  title: string;
  timeLimit: number;
  tier: string;
  isDemo: boolean;
  kind: string;
  questionCount: number;
}

export interface Option {
  id: string;
  text: string;
  order: number;
}

export interface Question {
  id: string;
  content: string;
  points: number;
  order: number;
  type: string;
  options: Option[];
}

export interface AttemptStart {
  attemptId: string;
  startedAt: string;
  id: string;
  title: string;
  timeLimit: number;
  questions: Question[];
}

export interface AnswerResult {
  isCorrect: boolean;
}

export interface FinishResult {
  attemptId: string;
  score: number;
  total: number;
  percentage: number;
  status: string;
}

// ─────────────── Simulyator (M2) ───────────────
export interface StatDef {
  key: string;
  label?: string;
  color?: string;
  initial: number;
}

export interface SimulatorListItem {
  id: string;
  name: string;
  description: string;
  tier: string;
  isDemo: boolean;
  color: string | null;
  passPercent: number;
  stats: StatDef[];
  situationCount: number;
}

export interface SimChoice {
  id: string;
  text: string;
  order: number;
}

export interface Situation {
  id: string;
  order: number;
  index: number;
  content: string;
  choices: SimChoice[];
}

export type StatMap = Record<string, number>;

export interface SimulatorStart {
  attemptId: string;
  startedAt: string;
  stats: StatMap;
  statDefs: StatDef[];
  situation: Situation | null;
  index: number;
  total: number;
  done: boolean;
}

export interface SimulatorChoiceResult {
  stats: StatMap;
  situation: Situation | null;
  index: number;
  total: number;
  done: boolean;
}

export interface SimulatorRank {
  name: string;
  emoji: string;
  desc: string;
}

export interface SimulatorFinishResult {
  attemptId: string;
  stats: StatMap;
  score: number;
  rank: SimulatorRank | null;
  status: string;
}

// ─────────────── Kurs / Dars (M3) ───────────────
export interface CourseListItem {
  id: string;
  title: string;
  description: string;
  category: string;
  tier: string;
  isPremium: boolean;
  isDemo: boolean;
  lessonsCount: number;
  completedCount: number;
  percentage: number;
}

export interface CourseLessonRef {
  id: string;
  title: string;
  order: number;
  tier: string;
  completed: boolean;
}

export interface CourseDetail {
  id: string;
  title: string;
  description: string;
  category: string;
  tier: string;
  isPremium: boolean;
  isDemo: boolean;
  lessonsCount: number;
  lessons: CourseLessonRef[];
}

export interface LessonDetail {
  id: string;
  courseId: string;
  title: string;
  body: string;
  order: number;
  tier: string;
  status: string | null;
  progressPercent: number;
}

export interface LessonAttemptStart {
  attemptId: string;
  lessonId: string;
  status: string;
  progressPercent: number;
  startedAt: string;
}

export interface LessonAttemptComplete {
  attemptId: string;
  lessonId: string;
  status: string;
  progressPercent: number;
  finishedAt: string;
}

// ─────────────── Live + Duel (M4) ───────────────
export interface LiveTestListItem {
  id: string;
  name: string;
  description: string;
  scheduledTime: string | null;
  timeLimitMinutes: number;
  basePoints: number;
  tier: string;
  isPremium: boolean;
  questionCount: number;
}

export interface LiveQuestionOption {
  id: string;
  text: string;
  order: number;
}

export interface LiveQuestion {
  id: string;
  content: string;
  points: number;
  options: LiveQuestionOption[];
}

export interface LiveTestDetail {
  id: string;
  name: string;
  description: string;
  scheduledTime: string | null;
  timeLimitMinutes: number;
  basePoints: number;
  tier: string;
  isPremium: boolean;
  questions: LiveQuestion[];
}

export interface LiveJoinResult {
  sessionId: string;
  liveTestId: string;
  status: string;
  participantId: string;
  score: number;
  isCompleted: boolean;
}

export interface LiveAnswerResult {
  isCorrect: boolean;
  score: number;
}

export interface LeaderboardRow {
  userId: string;
  fullName?: string;
  score: number;
  isCompleted?: boolean;
  rank: number;
}

export interface Leaderboard {
  sessionId: string | null;
  status: string | null;
  leaderboard: LeaderboardRow[];
}

export interface DuelStart {
  duelId: string;
  vsBot: boolean;
  opponentId: string | null;
  status: string;
  basePoints: number;
  questions: LiveQuestion[];
}

export interface DuelAnswerResult {
  isCorrect: boolean;
  score: number;
}

export interface DuelResult {
  duelId: string;
  status: string;
  vsBot: boolean;
  score1: number;
  score2: number;
  user1: { id: string | null; fullName: string };
  user2: { id: string | null; fullName: string };
  winner: "user1" | "user2" | "draw";
}

// ─────────────── Materiallar (M5) ───────────────
export interface MaterialModuleListItem {
  id: string;
  name: string;
  description: string;
  category: string;
  tier: string;
  isPremium: boolean;
  isDemo: boolean;
  topicsCount: number;
  filesCount: number;
  hasAccess: boolean;
}

export interface MaterialTopicRef {
  id: string;
  name: string;
  order: number;
  filesCount: number;
}

export interface MaterialModuleDetail {
  id: string;
  name: string;
  description: string;
  category: string;
  tier: string;
  isPremium: boolean;
  isDemo: boolean;
  hasAccess: boolean;
  topicsCount: number;
  topics: MaterialTopicRef[];
}

export interface MaterialFileRef {
  id: string;
  name: string;
  type: string; // pdf | audio | video
  sizeBytes: number;
  order: number;
  downloadUrl: string | null;
}

export interface MaterialTopicDetail {
  id: string;
  moduleId: string;
  name: string;
  order: number;
  hasAccess: boolean;
  files: MaterialFileRef[];
}

export interface FileDownload {
  fileId: string;
  type: string;
  sizeBytes: number;
  url: string;
  expiresIn: number;
}
