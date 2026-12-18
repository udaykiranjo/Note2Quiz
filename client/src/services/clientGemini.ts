import { GoogleGenAI, Type } from "@google/genai";
import { z } from "zod";
import type { Difficulty, QuizQuestion } from "../types/quiz";
import { createId } from "../utils/formatters";

const QuestionSchema = z.object({
  question: z.string().trim().min(10),
  options: z.array(z.string().trim().min(1)).length(4),
  correct_index: z.number().int().min(0).max(3),
  explanation: z.string().trim().min(5),
  topic: z.string().trim().min(1),
});

const QuizSchema = z.object({
  topic: z.string().trim().min(1),
  questions: z.array(QuestionSchema).min(1),
});

export function getClientGeminiKey(): string {
  return (import.meta.env.VITE_GEMINI_API_KEY ?? "").trim();
}

export function getClientGeminiModel(): string {
  return (import.meta.env.VITE_GEMINI_MODEL ?? "gemini-2.5-flash").trim() || "gemini-2.5-flash";
}

export function isClientGeminiConfigured(): boolean {
  return Boolean(getClientGeminiKey());
}

/**
 * Generates MCQs directly via @google/genai when running as a standalone
 * Firebase-hosted SPA with VITE_GEMINI_API_KEY configured.
 */
export async function generateQuizWithClientGemini(params: {
  notes: string;
  count: number;
  difficulty: Difficulty;
  focusTopic?: string;
  selectedUnit?: string;
}): Promise<{ topic: string; model: string; questions: QuizQuestion[] }> {
  const apiKey = getClientGeminiKey();
  if (!apiKey) {
    throw new Error("VITE_GEMINI_API_KEY is not configured.");
  }

  const model = getClientGeminiModel();
  const ai = new GoogleGenAI({ apiKey });
  const effectiveFocus =
    [params.selectedUnit, params.focusTopic].filter(Boolean).join(" — ") ||
    "Entire uploaded syllabus";

  // Distribute coverage across start, middle, and end if notes are very large
  const trimmed = params.notes.trim();
  const preparedNotes =
    trimmed.length <= 24000
      ? trimmed
      : [
          trimmed.slice(0, 8000),
          trimmed.slice(
            Math.floor(trimmed.length / 2) - 4000,
            Math.floor(trimmed.length / 2) + 4000
          ),
          trimmed.slice(-8000),
        ].join("\n\n---\n\n");

  const response = await ai.models.generateContent({
    model,
    contents: `Generate EXACTLY ${params.count} academic multiple-choice questions grounded ONLY in the study material below.
Difficulty: ${params.difficulty}
Focus scope: ${effectiveFocus}

Rules:
- Each question must have exactly 4 distinct options and one correct answer (correct_index 0-3).
- Provide a concise explanation for each question.
- Do not invent facts outside the provided material.

STUDY MATERIAL:
${preparedNotes}`,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          topic: { type: Type.STRING },
          questions: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                question: { type: Type.STRING },
                options: { type: Type.ARRAY, items: { type: Type.STRING } },
                correct_index: { type: Type.INTEGER },
                explanation: { type: Type.STRING },
                topic: { type: Type.STRING },
              },
              required: ["question", "options", "correct_index", "explanation", "topic"],
            },
          },
        },
        required: ["topic", "questions"],
      },
      temperature: 0.4,
    },
  });

  if (!response.text) {
    throw new Error("Gemini returned an empty response.");
  }

  const parsed = QuizSchema.parse(JSON.parse(response.text));
  const seen = new Set<string>();
  const uniqueQuestions: QuizQuestion[] = [];

  for (const q of parsed.questions) {
    const key = q.question.trim().toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    uniqueQuestions.push({
      id: createId("cg"),
      question: q.question,
      options: q.options as [string, string, string, string],
      correct_index: q.correct_index,
      explanation: q.explanation,
      topic: q.topic,
    });
    if (uniqueQuestions.length >= params.count) break;
  }

  if (uniqueQuestions.length !== params.count) {
    throw new Error(
      `Expected ${params.count} unique questions but received ${uniqueQuestions.length}.`
    );
  }

  return {
    topic: params.focusTopic || params.selectedUnit || parsed.topic || "Study Notes",
    model,
    questions: uniqueQuestions,
  };
}
