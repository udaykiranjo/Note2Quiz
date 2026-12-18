export type AppPage =
  | "dashboard"
  | "create"
  | "workspace"
  | "results"
  | "history"
  | "settings";

export type Difficulty = "Easy" | "Medium" | "Hard";
export type QuizMode = "live" | "demo";
export type QuestionCountOption = 3 | 5 | 8 | 10 | 15 | 20;

export interface UploadedDoc {
  id: string;
  name: string;
  size: number;
  fileType: "pdf" | "txt" | "md" | "unknown";
  pageCount: number;
  charCount: number;
  status: "success" | "warning" | "error";
  error?: string;
  text: string;
  uploadedAt: string;
}

export interface RecentDocRecord {
  id: string;
  name: string;
  size: number;
  fileType: "pdf" | "txt" | "md" | "unknown";
  pageCount: number;
  charCount: number;
  uploadedAt: string;
  previewSnippet: string;
  cachedText?: string;
}

export interface QuizQuestion {
  id: string;
  question: string;
  options: [string, string, string, string];
  correct_index: number;
  explanation: string;
  topic: string;
}

export interface CoverageInfo {
  totalChars: number;
  totalChunks: number;
  selectedChunkCount: number;
  coverageMode: "full" | "focused-chunks" | "distributed-syllabus";
  coveredUnits: string[];
}

export interface QuizSession {
  id: string;
  title: string;
  topic: string;
  sourceFiles: string[];
  difficulty: Difficulty;
  mode: QuizMode;
  model?: string;
  createdAt: string;
  questions: QuizQuestion[];
  notesContext?: string;
  coverage?: CoverageInfo;
}

export interface TopicPerformance {
  topic: string;
  total: number;
  correct: number;
  percentage: number;
}

export interface CoachPlan {
  overallFeedback: string;
  revisionPlan: string[];
  nextSteps: string[];
  recommendedDifficulty: Difficulty;
  wrongAnswerInsights: Array<{
    question: string;
    whyWrong: string;
    conceptToReview: string;
  }>;
  model?: string;
}

export interface QuizAttempt {
  id: string;
  quizId: string;
  title: string;
  topic: string;
  sourceFiles: string[];
  difficulty: Difficulty;
  mode: QuizMode;
  model?: string;
  completedAt: string;
  timeTakenSeconds: number;
  totalQuestions: number;
  correctCount: number;
  incorrectCount: number;
  unansweredCount: number;
  percentage: number;
  questions: QuizQuestion[];
  userAnswers: Record<number, number>;
  topicPerformance: TopicPerformance[];
  weakTopics: string[];
  coachPlan?: CoachPlan;
}

export interface DetectedUnit {
  id: string;
  title: string;
  charCount: number;
  preview: string;
}

export interface SummaryGuide {
  overview: string;
  detectedUnits: Array<{
    unitTitle: string;
    summary: string;
    keyTopics: string[];
  }>;
  keyTakeaways: string[];
  model?: string;
}

export interface HealthStatus {
  status: string;
  aiConfigured: boolean;
  verified?: boolean;
  model: string;
  mode: "live" | "demo-only";
  message: string;
}

export interface UserPreferences {
  theme: "dark" | "light";
  defaultQuestionCount: QuestionCountOption;
  defaultDifficulty: Difficulty;
}

export interface ToastItem {
  id: string;
  type: "success" | "error" | "warning" | "info";
  title: string;
  description?: string;
}
