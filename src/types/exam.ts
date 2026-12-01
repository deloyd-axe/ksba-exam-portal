export type OptionKey = 'A' | 'B' | 'C' | 'D' | 'E';

export interface QuestionOption {
  key: OptionKey;
  text: string;
}

export interface QuizQuestion {
  id: number;
  prompt: string;
  options: QuestionOption[];
  correctOption: OptionKey;
}

export type YearLevel = 'year-1' | 'year-2';

export interface CourseQuiz {
  slug: string;
  title: string;
  code?: string;
  year: YearLevel;
  durationMinutes: number;
  questionsPerPage: number;
  sourceLabel: string;
  questions: QuizQuestion[];
}

export type ScoreReleaseMode = 'immediate' | 'hold';

export interface CourseConfig {
  isOpen: boolean;
  durationMinutes: number;
  scoreRelease: ScoreReleaseMode;
  maxAttempts: number;
}

export type CourseConfigMap = Record<string, CourseConfig>;

export type SessionStatus = 'active' | 'submitted' | 'expired';

export interface StudentInfo {
  fullName: string;
  indexNumber: string;
}

export interface ExamSession {
  courseSlug: string;
  student: StudentInfo;
  attemptNumber: number;
  startedAt: number;
  deadlineAt: number;
  status: SessionStatus;
  currentPage: number;
  questionOrder: number[];
  optionOrders: Record<number, OptionKey[]>;
  answers: Record<number, OptionKey>;
  shieldCount: number;
  submittedAt?: number;
  submissionRef?: string;
  score?: number;
  totalQuestions?: number;
  percentage?: number;
  scoreReleaseAtSubmit?: ScoreReleaseMode;
  syncStatus?: 'synced' | 'pending';
}

export interface SubmissionRecord {
  submissionRef: string;
  courseSlug: string;
  courseTitle: string;
  student: StudentInfo;
  attemptNumber: number;
  startedAt: number;
  submittedAt: number;
  durationUsedSeconds: number;
  answeredCount: number;
  score: number;
  totalQuestions: number;
  percentage: number;
  shieldCount: number;
  answers: Record<number, OptionKey>;
}
