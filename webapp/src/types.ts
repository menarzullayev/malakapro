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
