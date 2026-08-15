export interface Option {
  key: string;
  text: string;
}

export type QuestionType =
  | 'single_choice'
  | 'fill_in_the_blank'
  | 'calculation';

export interface QuestionInput {
  serial_number: number;
  type: QuestionType;
  category_name: string;
  content: string;
  options?: Option[];
}

export interface PaperData {
  paper_title: string;
  questions: QuestionInput[];
}

export type GradingResult = 'correct' | 'wrong' | 'uncertain' | null;

export interface QuestionRecord {
  timeSpentMs: number;
  userAnswer: string | null;
  grading: GradingResult;
  note: string;
}

export type AppPhase = 'idle' | 'testing' | 'grading' | 'finished';

export interface TimerState {
  lastActiveTimestamp: number | null;
  currentQuestionId: number | null;
}

export interface AppState {
  phase: AppPhase;
  isPaused: boolean;
  paperData: PaperData | null;
  records: Record<number, QuestionRecord>;
  currentQuestionId: number;
  totalTimeSpentMs: number;
  timer: TimerState;
}

export interface ExportQuestion extends QuestionInput {
  time_spent_ms: number;
  user_answer: string | null;
  grading: GradingResult;
  user_note: string;
}

export interface ExportData {
  schema_version: 1;
  paper_title: string;
  total_time_spent_ms: number;
  submit_timestamp: string;
  questions: ExportQuestion[];
}
