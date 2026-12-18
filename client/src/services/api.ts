import type {
  CoachPlan,
  CoverageInfo,
  Difficulty,
  HealthStatus,
  QuizQuestion,
  SummaryGuide,
} from "../types/quiz";
import { createId } from "../utils/formatters";

export class ApiClientError extends Error {
  readonly code: string;
  readonly status: number;

  constructor(code: string, message: string, status: number) {
    super(message);
    this.name = "ApiClientError";
    this.code = code;
    this.status = status;
  }
}

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(url, {
      ...init,
      headers: {
        "Content-Type": "application/json",
        ...(init?.headers ?? {}),
      },
    });
  } catch {
    throw new ApiClientError(
      "NETWORK_ERROR",
      "Cannot reach the Note2Quiz backend server. Ensure the server is running on port 5000, or switch to Demo Mode.",
      0
    );
  }

  const data = await response.json().catch(() => null);
  if (!response.ok) {
    const code = data?.error?.code || "API_ERROR";
    const message =
      data?.error?.message || `Server responded with status ${response.status}.`;
    throw new ApiClientError(code, message, response.status);
  }

  return data as T;
}

export async function fetchHealth(verify = false): Promise<HealthStatus> {
  return requestJson<HealthStatus>(`/api/health${verify ? "?verify=true" : ""}`);
}

export interface GenerateQuizApiResponse {
  topic: string;
  model: string;
  mode: "live";
  generatedAt: string;
  coverage: CoverageInfo;
  questions: Array<{
    question: string;
    options: [string, string, string, string];
    correct_index: number;
    explanation: string;
    topic: string;
  }>;
}

export async function generateQuizApi(payload: {
  notes: string;
  count: number;
  difficulty: Difficulty;
  focusTopic?: string;
  selectedUnit?: string;
}): Promise<{
  topic: string;
  model: string;
  coverage: CoverageInfo;
  questions: QuizQuestion[];
}> {
  const data = await requestJson<GenerateQuizApiResponse>("/api/quiz/generate", {
    method: "POST",
    body: JSON.stringify(payload),
  });

  return {
    topic: data.topic,
    model: data.model,
    coverage: data.coverage,
    questions: data.questions.map((q, idx) => ({
      ...q,
      id: createId(`q${idx + 1}`),
    })),
  };
}

export async function regenerateQuestionApi(payload: {
  notes: string;
  difficulty: Difficulty;
  focusTopic?: string;
  targetTopic?: string;
  existingQuestions: string[];
}): Promise<QuizQuestion> {
  const data = await requestJson<{
    question: {
      question: string;
      options: [string, string, string, string];
      correct_index: number;
      explanation: string;
      topic: string;
    };
  }>("/api/quiz/regenerate", {
    method: "POST",
    body: JSON.stringify(payload),
  });

  return {
    ...data.question,
    id: createId("regen"),
  };
}

export async function summarizeNotesApi(payload: {
  notes: string;
  focusTopic?: string;
}): Promise<SummaryGuide> {
  return requestJson<SummaryGuide>("/api/quiz/summarize", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function fetchCoachingPlanApi(payload: {
  topic: string;
  scorePercentage: number;
  difficulty: Difficulty;
  weakTopics: string[];
  missedQuestions: Array<{
    question: string;
    options: string[];
    selectedIndex: number | null;
    correctIndex: number;
    topic: string;
  }>;
}): Promise<CoachPlan> {
  return requestJson<CoachPlan>("/api/quiz/coach", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}
