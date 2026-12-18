import type { QuizAttempt, QuizSession, TopicPerformance } from "../types/quiz";
import { createId } from "./formatters";

/**
 * Deterministically grades a completed quiz using validated answer keys.
 * Never delegates answer grading to an LLM.
 */
export function gradeQuizSession(
  session: QuizSession,
  userAnswers: Record<number, number>,
  timeTakenSeconds: number
): QuizAttempt {
  const totalQuestions = session.questions.length;
  let correctCount = 0;
  let incorrectCount = 0;
  let unansweredCount = 0;

  const topicMap = new Map<string, { total: number; correct: number }>();

  session.questions.forEach((q, idx) => {
    const topicName = q.topic?.trim() || session.topic || "General";
    const entry = topicMap.get(topicName) ?? { total: 0, correct: 0 };
    entry.total += 1;

    const chosen = userAnswers[idx];
    if (chosen === undefined || chosen === null) {
      unansweredCount += 1;
    } else if (chosen === q.correct_index) {
      correctCount += 1;
      entry.correct += 1;
    } else {
      incorrectCount += 1;
    }

    topicMap.set(topicName, entry);
  });

  const percentage =
    totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 1000) / 10 : 0;

  const topicPerformance: TopicPerformance[] = Array.from(topicMap.entries()).map(
    ([topic, stats]) => ({
      topic,
      total: stats.total,
      correct: stats.correct,
      percentage:
        stats.total > 0 ? Math.round((stats.correct / stats.total) * 1000) / 10 : 0,
    })
  );

  const weakTopics = topicPerformance
    .filter((t) => t.percentage < 70)
    .sort((a, b) => a.percentage - b.percentage)
    .map((t) => t.topic);

  return {
    id: createId("attempt"),
    quizId: session.id,
    title: session.title,
    topic: session.topic,
    sourceFiles: session.sourceFiles,
    difficulty: session.difficulty,
    mode: session.mode,
    model: session.model,
    completedAt: new Date().toISOString(),
    timeTakenSeconds: Math.max(1, Math.round(timeTakenSeconds)),
    totalQuestions,
    correctCount,
    incorrectCount,
    unansweredCount,
    percentage,
    questions: session.questions,
    userAnswers: { ...userAnswers },
    topicPerformance,
    weakTopics,
  };
}

export function getPerformanceBand(percentage: number): {
  label: string;
  feedback: string;
  tone: "emerald" | "lime" | "amber" | "rose";
} {
  if (percentage >= 85) {
    return {
      label: "Outstanding Mastery",
      feedback:
        "Excellent command of the material! Challenge yourself with Hard mode or another unit.",
      tone: "emerald",
    };
  }
  if (percentage >= 70) {
    return {
      label: "Solid Understanding",
      feedback:
        "Strong performance overall. Review the missed explanations below to lock in full marks.",
      tone: "lime",
    };
  }
  if (percentage >= 50) {
    return {
      label: "Developing Proficiency",
      feedback:
        "You have a fair foundation, with clear weak spots highlighted below for targeted revision.",
      tone: "amber",
    };
  }
  return {
    label: "Needs Focused Revision",
    feedback:
      "Revisit the source notes for the weak topics listed below, then retake this quiz.",
    tone: "rose",
  };
}
