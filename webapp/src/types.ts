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
