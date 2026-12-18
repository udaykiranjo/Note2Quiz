import { z } from "zod";

export const DifficultySchema = z.enum(["Easy", "Medium", "Hard"]);
export type Difficulty = z.infer<typeof DifficultySchema>;

export const GenerateQuizRequestSchema = z.object({
  notes: z
    .string()
    .trim()
    .min(50, "Please provide at least 50 characters of study material.")
    .max(350000, "Study material exceeds the maximum 350,000-character limit."),
  count: z
    .number()
    .int("Question count must be an integer.")
    .min(1, "Question count must be at least 1.")
    .max(20, "Question count cannot exceed 20."),
  difficulty: DifficultySchema.default("Medium"),
  focusTopic: z.string().trim().max(200).optional().default(""),
  selectedUnit: z.string().trim().max(200).optional().default(""),
});

export const QuestionSchema = z.object({
  question: z.string().trim().min(10, "Question text is too short."),
  options: z
    .array(z.string().trim().min(1, "Option cannot be empty."))
    .length(4, "Each question must have exactly 4 options."),
  correct_index: z
    .number()
    .int()
    .min(0, "correct_index must be between 0 and 3.")
    .max(3, "correct_index must be between 0 and 3."),
  explanation: z.string().trim().min(5, "Explanation is required."),
  topic: z.string().trim().min(1, "Topic is required."),
});

export const QuizResponseSchema = z.object({
  topic: z.string().trim().min(1),
  questions: z.array(QuestionSchema).min(1),
});

export const SummarizeRequestSchema = z.object({
  notes: z
    .string()
    .trim()
    .min(50, "Please provide at least 50 characters of study material.")
    .max(350000),
  focusTopic: z.string().trim().max(200).optional().default(""),
});

export const SummaryResponseSchema = z.object({
  overview: z.string().trim().min(10),
  detectedUnits: z
    .array(
      z.object({
        unitTitle: z.string().trim().min(1),
        summary: z.string().trim().min(5),
        keyTopics: z.array(z.string().trim().min(1)).min(1),
      })
    )
    .min(1),
  keyTakeaways: z.array(z.string().trim().min(3)).min(1),
});

export const RegenerateQuestionRequestSchema = z.object({
  notes: z.string().trim().min(50).max(350000),
  difficulty: DifficultySchema.default("Medium"),
  focusTopic: z.string().trim().max(200).optional().default(""),
  targetTopic: z.string().trim().max(200).optional().default(""),
  existingQuestions: z.array(z.string().trim()).max(30).default([]),
});

export const CoachRequestSchema = z.object({
  topic: z.string().trim().min(1).max(200),
  scorePercentage: z.number().min(0).max(100),
  difficulty: DifficultySchema,
  weakTopics: z.array(z.string().trim()).max(30).default([]),
  missedQuestions: z
    .array(
      z.object({
        question: z.string().trim().min(1),
        options: z.array(z.string()).length(4),
        selectedIndex: z.number().int().min(0).max(3).nullable(),
        correctIndex: z.number().int().min(0).max(3),
        topic: z.string().trim().min(1),
      })
    )
    .max(20)
    .default([]),
});

export const CoachResponseSchema = z.object({
  overallFeedback: z.string().trim().min(10),
  revisionPlan: z.array(z.string().trim().min(5)).min(1).max(6),
  nextSteps: z.array(z.string().trim().min(5)).min(1).max(5),
  recommendedDifficulty: DifficultySchema,
  wrongAnswerInsights: z
    .array(
      z.object({
        question: z.string().trim().min(1),
        whyWrong: z.string().trim().min(5),
        conceptToReview: z.string().trim().min(2),
      })
    )
    .default([]),
});

export type ValidatedQuestion = z.infer<typeof QuestionSchema>;
export type ValidatedQuiz = z.infer<typeof QuizResponseSchema>;
export type ValidatedSummary = z.infer<typeof SummaryResponseSchema>;
export type ValidatedCoach = z.infer<typeof CoachResponseSchema>;
