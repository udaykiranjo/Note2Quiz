import { GoogleGenAI, Type } from "@google/genai";
import { getConfig } from "../utils/env.js";
import { selectRelevantChunks } from "../utils/chunking.js";
import {
  CoachResponseSchema,
  QuestionSchema,
  QuizResponseSchema,
  SummaryResponseSchema,
  type Difficulty,
  type ValidatedCoach,
  type ValidatedQuestion,
  type ValidatedSummary,
} from "../schemas/quiz.js";

export type GeminiErrorCode =
  | "MISSING_API_KEY"
  | "INVALID_API_KEY"
  | "QUOTA_EXCEEDED"
  | "MODEL_UNAVAILABLE"
  | "VALIDATION_FAILED"
  | "EMPTY_RESPONSE"
  | "INSUFFICIENT_CONTENT"
  | "AI_PROVIDER_ERROR";

export class GeminiServiceError extends Error {
  readonly statusCode: number;
  readonly code: GeminiErrorCode;

  constructor(code: GeminiErrorCode, message: string, statusCode = 502) {
    super(message);
    this.name = "GeminiServiceError";
    this.code = code;
    this.statusCode = statusCode;
  }
}

function getClient(): { ai: GoogleGenAI; model: string } {
  const { geminiApiKey, geminiModel } = getConfig();
  if (!geminiApiKey) {
    throw new GeminiServiceError(
      "MISSING_API_KEY",
      "Gemini API key is not configured on the server. Add GEMINI_API_KEY in server/.env or switch to Demo Mode.",
      503
    );
  }
  return {
    ai: new GoogleGenAI({ apiKey: geminiApiKey }),
    model: geminiModel,
  };
}

function mapProviderError(err: unknown): GeminiServiceError {
  if (err instanceof GeminiServiceError) return err;

  const rawMsg = err instanceof Error ? err.message : String(err);
  const lower = rawMsg.toLowerCase();

  if (
    lower.includes("api_key_invalid") ||
    lower.includes("api key not valid") ||
    lower.includes("unauthorized") ||
    lower.includes("permission_denied") ||
    lower.includes("401") ||
    lower.includes("403")
  ) {
    return new GeminiServiceError(
      "INVALID_API_KEY",
      "The configured Gemini API key was rejected by Google AI. Verify GEMINI_API_KEY in server/.env or use Demo Mode.",
      502
    );
  }

  if (
    lower.includes("resource_exhausted") ||
    lower.includes("quota") ||
    lower.includes("429") ||
    lower.includes("rate limit")
  ) {
    return new GeminiServiceError(
      "QUOTA_EXCEEDED",
      "Gemini API rate limit or quota exceeded. Please wait a moment and retry, or switch to Demo Mode.",
      429
    );
  }

  if (
    lower.includes("not_found") ||
    lower.includes("404") ||
    lower.includes("model") && lower.includes("not found")
  ) {
    return new GeminiServiceError(
      "MODEL_UNAVAILABLE",
      `The configured Gemini model (${getConfig().geminiModel}) is unavailable for your API key. Update GEMINI_MODEL in server/.env.`,
      502
    );
  }

  return new GeminiServiceError(
    "AI_PROVIDER_ERROR",
    "Gemini AI failed to complete the request. You can retry or switch to Demo Mode.",
    502
  );
}

function isTransientError(err: GeminiServiceError): boolean {
  return err.code === "AI_PROVIDER_ERROR" || err.code === "EMPTY_RESPONSE";
}

function normalizeStem(q: string): string {
  return q
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function hasUniqueOptions(options: string[]): boolean {
  const normalized = options.map((o) => o.trim().toLowerCase());
  return new Set(normalized).size === 4;
}

const QUIZ_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    topic: { type: Type.STRING },
    questions: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          question: { type: Type.STRING },
          options: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          correct_index: { type: Type.INTEGER },
          explanation: { type: Type.STRING },
          topic: { type: Type.STRING },
        },
        required: ["question", "options", "correct_index", "explanation", "topic"],
      },
    },
  },
  required: ["topic", "questions"],
};

export interface GenerateQuizResult {
  topic: string;
  model: string;
  questions: ValidatedQuestion[];
  coverage: {
    totalChars: number;
    totalChunks: number;
    selectedChunkCount: number;
    coverageMode: "full" | "focused-chunks" | "distributed-syllabus";
    coveredUnits: string[];
  };
}

export async function generateQuiz(params: {
  notes: string;
  count: number;
  difficulty: Difficulty;
  focusTopic?: string;
  selectedUnit?: string;
}): Promise<GenerateQuizResult> {
  const { notes, count, difficulty, focusTopic = "", selectedUnit = "" } = params;

  if (!notes || notes.trim().length < 50) {
    throw new GeminiServiceError(
      "INSUFFICIENT_CONTENT",
      "Please provide at least 50 characters of study material.",
      400
    );
  }

  const { ai, model } = getClient();
  const selection = selectRelevantChunks(notes, { focusTopic, selectedUnit });
  const effectiveFocus =
    [selectedUnit, focusTopic].filter(Boolean).join(" — ") || "Entire uploaded syllabus";

  const collected: ValidatedQuestion[] = [];
  const seenStems = new Set<string>();
  let resolvedTopic = effectiveFocus;

  const MAX_ATTEMPTS = 3;

  for (let attempt = 1; attempt <= MAX_ATTEMPTS && collected.length < count; attempt++) {
    const needed = count - collected.length;
    const avoidClause =
      collected.length > 0
        ? `\nDO NOT repeat or paraphrase any of these already-generated questions:\n${collected
            .map((q, i) => `${i + 1}. ${q.question}`)
            .join("\n")}\n`
        : "";

    const prompt = `You are an expert university professor and academic assessment designer.
Generate EXACTLY ${needed} multiple-choice questions (MCQs) grounded STRICTLY in the study material below.

Parameters:
- Target question count: ${needed}
- Difficulty: ${difficulty}
- Focus scope: ${effectiveFocus}

Strict quality rules:
1. Ground every question, option, and explanation ONLY in the provided study material. Do NOT invent outside facts.
2. Cover diverse concepts across ALL sections/units included in the material unless a specific unit/topic focus was requested.
3. Each question must have EXACTLY 4 distinct, plausible, unambiguous options.
4. Exactly ONE option is correct, and "correct_index" MUST be its 0-based index (0, 1, 2, or 3).
5. Provide a clear, concise academic explanation referencing the underlying concept from the notes.
6. Set each question's "topic" field to the specific unit/subtopic it tests.
7. Match "${difficulty}" difficulty:
   - Easy: foundational definitions, direct recall, core terminology.
   - Medium: conceptual understanding, comparisons, cause-and-effect, applied scenarios.
   - Hard: multi-step reasoning, edge cases, protocol/algorithm analysis, subtle distinctions.
${avoidClause}
STUDY MATERIAL:
${selection.preparedText}`;

    try {
      const response = await ai.models.generateContent({
        model,
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: QUIZ_RESPONSE_SCHEMA,
          temperature: attempt === 1 ? 0.4 : 0.6,
        },
      });

      if (!response.text) {
        throw new GeminiServiceError(
          "EMPTY_RESPONSE",
          "Gemini returned an empty response.",
          502
        );
      }

      const parsedJson = JSON.parse(response.text);
      const parsed = QuizResponseSchema.parse(parsedJson);
      if (parsed.topic && attempt === 1) {
        resolvedTopic = parsed.topic;
      }

      for (const q of parsed.questions) {
        if (collected.length >= count) break;
        const stem = normalizeStem(q.question);
        if (!stem || seenStems.has(stem)) continue;
        if (!hasUniqueOptions(q.options)) continue;
        seenStems.add(stem);
        collected.push(q);
      }
    } catch (err) {
      const mapped = err instanceof GeminiServiceError
        ? err
        : err instanceof SyntaxError || (err instanceof Error && err.name === "ZodError")
        ? new GeminiServiceError(
            "VALIDATION_FAILED",
            "AI output failed structured validation.",
            502
          )
        : mapProviderError(err);

      // Fail immediately on non-transient config/auth/quota errors
      if (
        mapped.code === "MISSING_API_KEY" ||
        mapped.code === "INVALID_API_KEY" ||
        mapped.code === "QUOTA_EXCEEDED" ||
        mapped.code === "MODEL_UNAVAILABLE"
      ) {
        throw mapped;
      }

      if (attempt === MAX_ATTEMPTS && collected.length < count) {
        if (!isTransientError(mapped) && mapped.code !== "VALIDATION_FAILED") {
          throw mapped;
        }
      }
    }
  }

  if (collected.length !== count) {
    throw new GeminiServiceError(
      "VALIDATION_FAILED",
      `Could not validate the exact requested count of ${count} unique questions after retries (received ${collected.length}). Please retry or try a smaller question count.`,
      502
    );
  }

  return {
    topic: focusTopic || selectedUnit || resolvedTopic || "Uploaded Study Notes",
    model,
    questions: collected,
    coverage: {
      totalChars: selection.totalChars,
      totalChunks: selection.totalChunks,
      selectedChunkCount: selection.selectedChunkCount,
      coverageMode: selection.coverageMode,
      coveredUnits: selection.coveredUnits,
    },
  };
}

export async function regenerateSingleQuestion(params: {
  notes: string;
  difficulty: Difficulty;
  focusTopic?: string;
  targetTopic?: string;
  existingQuestions: string[];
}): Promise<ValidatedQuestion> {
  const { ai, model } = getClient();
  const selection = selectRelevantChunks(params.notes, {
    focusTopic: params.targetTopic || params.focusTopic,
    maxChars: 18000,
  });

  const SINGLE_SCHEMA = {
    type: Type.OBJECT,
    properties: {
      question: { type: Type.STRING },
      options: { type: Type.ARRAY, items: { type: Type.STRING } },
      correct_index: { type: Type.INTEGER },
      explanation: { type: Type.STRING },
      topic: { type: Type.STRING },
    },
    required: ["question", "options", "correct_index", "explanation", "topic"],
  };

  const existingSet = new Set(params.existingQuestions.map(normalizeStem));

  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      const response = await ai.models.generateContent({
        model,
        contents: `Generate ONE fresh, exam-relevant MCQ grounded ONLY in the study material below.
Difficulty: ${params.difficulty}
Target topic: ${params.targetTopic || params.focusTopic || "Any covered topic"}

Avoid duplicating or closely paraphrasing any of these existing questions:
${params.existingQuestions.map((q, i) => `${i + 1}. ${q}`).join("\n")}

Return exactly 4 distinct options and a valid correct_index (0-3).

STUDY MATERIAL:
${selection.preparedText}`,
        config: {
          responseMimeType: "application/json",
          responseSchema: SINGLE_SCHEMA,
          temperature: 0.65,
        },
      });

      if (!response.text) {
        throw new GeminiServiceError("EMPTY_RESPONSE", "Gemini returned an empty response.", 502);
      }

      const candidate = QuestionSchema.parse(JSON.parse(response.text));
      if (!hasUniqueOptions(candidate.options)) continue;
      if (existingSet.has(normalizeStem(candidate.question))) continue;
      return candidate;
    } catch (err) {
      const mapped = mapProviderError(err);
      if (mapped.code !== "AI_PROVIDER_ERROR" && mapped.code !== "EMPTY_RESPONSE") {
        throw mapped;
      }
      if (attempt === 2) throw mapped;
    }
  }

  throw new GeminiServiceError(
    "VALIDATION_FAILED",
    "Failed to regenerate a distinct valid question. Please try again.",
    502
  );
}

export async function summarizeNotes(params: {
  notes: string;
  focusTopic?: string;
}): Promise<ValidatedSummary & { model: string }> {
  const { ai, model } = getClient();
  const selection = selectRelevantChunks(params.notes, {
    focusTopic: params.focusTopic,
    maxChars: 24000,
  });

  const SUMMARY_SCHEMA = {
    type: Type.OBJECT,
    properties: {
      overview: { type: Type.STRING },
      detectedUnits: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            unitTitle: { type: Type.STRING },
            summary: { type: Type.STRING },
            keyTopics: { type: Type.ARRAY, items: { type: Type.STRING } },
          },
          required: ["unitTitle", "summary", "keyTopics"],
        },
      },
      keyTakeaways: { type: Type.ARRAY, items: { type: Type.STRING } },
    },
    required: ["overview", "detectedUnits", "keyTakeaways"],
  };

  try {
    const response = await ai.models.generateContent({
      model,
      contents: `Analyze the academic notes/syllabus below and produce a concise structured study guide.
Identify all units/sections, summarize each unit, list key subtopics, and highlight high-yield exam takeaways.
Ground everything strictly in the provided text.

STUDY MATERIAL:
${selection.preparedText}`,
      config: {
        responseMimeType: "application/json",
        responseSchema: SUMMARY_SCHEMA,
        temperature: 0.3,
      },
    });

    if (!response.text) {
      throw new GeminiServiceError("EMPTY_RESPONSE", "Gemini returned an empty summary.", 502);
    }

    const parsed = SummaryResponseSchema.parse(JSON.parse(response.text));
    return { ...parsed, model };
  } catch (err) {
    if (err instanceof SyntaxError || (err instanceof Error && err.name === "ZodError")) {
      throw new GeminiServiceError(
        "VALIDATION_FAILED",
        "AI summary failed structured validation.",
        502
      );
    }
    throw mapProviderError(err);
  }
}

export async function generateCoachingPlan(params: {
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
}): Promise<ValidatedCoach & { model: string }> {
  const { ai, model } = getClient();

  const COACH_SCHEMA = {
    type: Type.OBJECT,
    properties: {
      overallFeedback: { type: Type.STRING },
      revisionPlan: { type: Type.ARRAY, items: { type: Type.STRING } },
      nextSteps: { type: Type.ARRAY, items: { type: Type.STRING } },
      recommendedDifficulty: { type: Type.STRING },
      wrongAnswerInsights: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            question: { type: Type.STRING },
            whyWrong: { type: Type.STRING },
            conceptToReview: { type: Type.STRING },
          },
          required: ["question", "whyWrong", "conceptToReview"],
        },
      },
    },
    required: [
      "overallFeedback",
      "revisionPlan",
      "nextSteps",
      "recommendedDifficulty",
      "wrongAnswerInsights",
    ],
  };

  const missedSummary = params.missedQuestions
    .slice(0, 8)
    .map((m, idx) => {
      const chosen =
        m.selectedIndex !== null ? m.options[m.selectedIndex] : "Unanswered (skipped)";
      const correct = m.options[m.correctIndex];
      return `${idx + 1}. [${m.topic}] Q: ${m.question}
   Student chose: ${chosen}
   Correct answer: ${correct}`;
    })
    .join("\n\n");

  try {
    const response = await ai.models.generateContent({
      model,
      contents: `You are an encouraging, precise AI academic tutor.
Analyze this student's quiz attempt and create a personalized revision plan.

Quiz Topic: ${params.topic}
Attempted Difficulty: ${params.difficulty}
Score: ${params.scorePercentage.toFixed(1)}%
Weak Topics Identified: ${params.weakTopics.length > 0 ? params.weakTopics.join(", ") : "None (strong performance!)"}

Missed / Unanswered Questions:
${missedSummary || "None — student answered every question correctly!"}

Instructions:
1. Give concise, constructive overall feedback.
2. Provide 3-5 actionable revision plan items focused on the weak topics.
3. Provide 2-4 concrete next study steps.
4. Set "recommendedDifficulty" to EXACTLY one of: "Easy", "Medium", or "Hard".
5. For each missed question above, explain specifically WHY the student's chosen option is wrong (or why skipping hurts on that concept) and name the core concept to review.`,
      config: {
        responseMimeType: "application/json",
        responseSchema: COACH_SCHEMA,
        temperature: 0.4,
      },
    });

    if (!response.text) {
      throw new GeminiServiceError("EMPTY_RESPONSE", "Gemini returned an empty coaching plan.", 502);
    }

    const parsed = CoachResponseSchema.parse(JSON.parse(response.text));
    return { ...parsed, model };
  } catch (err) {
    if (err instanceof SyntaxError || (err instanceof Error && err.name === "ZodError")) {
      throw new GeminiServiceError(
        "VALIDATION_FAILED",
        "AI coaching output failed structured validation.",
        502
      );
    }
    throw mapProviderError(err);
  }
}

export async function verifyGeminiConnection(): Promise<{
  connected: boolean;
  model: string;
  message: string;
}> {
  const { ai, model } = getClient();
  try {
    const response = await ai.models.generateContent({
      model,
      contents: "Reply with the single word: OK",
    });
    return {
      connected: Boolean(response.text),
      model,
      message: `Connected to Gemini (${model}).`,
    };
  } catch (err) {
    const mapped = mapProviderError(err);
    return {
      connected: false,
      model,
      message: mapped.message,
    };
  }
}
