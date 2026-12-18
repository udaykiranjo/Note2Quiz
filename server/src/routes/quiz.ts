import { Router } from "express";
import {
  CoachRequestSchema,
  GenerateQuizRequestSchema,
  RegenerateQuestionRequestSchema,
  SummarizeRequestSchema,
} from "../schemas/quiz.js";
import {
  generateCoachingPlan,
  generateQuiz,
  regenerateSingleQuestion,
  summarizeNotes,
} from "../services/gemini.js";
import { createRateLimiter } from "../middleware/rateLimiter.js";

export const quizRouter = Router();

const aiRateLimiter = createRateLimiter({
  windowMs: 5 * 60 * 1000,
  maxRequests: 40,
});

quizRouter.use(aiRateLimiter);

quizRouter.post("/generate", async (req, res, next) => {
  try {
    const payload = GenerateQuizRequestSchema.parse(req.body);
    const result = await generateQuiz(payload);
    return res.json({
      ...result,
      mode: "live",
      generatedAt: new Date().toISOString(),
    });
  } catch (err) {
    next(err);
  }
});

quizRouter.post("/regenerate", async (req, res, next) => {
  try {
    const payload = RegenerateQuestionRequestSchema.parse(req.body);
    const question = await regenerateSingleQuestion(payload);
    return res.json({ question });
  } catch (err) {
    next(err);
  }
});

quizRouter.post("/summarize", async (req, res, next) => {
  try {
    const payload = SummarizeRequestSchema.parse(req.body);
    const summary = await summarizeNotes(payload);
    return res.json(summary);
  } catch (err) {
    next(err);
  }
});

quizRouter.post("/coach", async (req, res, next) => {
  try {
    const payload = CoachRequestSchema.parse(req.body);
    const plan = await generateCoachingPlan(payload);
    return res.json(plan);
  } catch (err) {
    next(err);
  }
});
