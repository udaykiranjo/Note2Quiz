import { useState } from "react";
import {
  CheckCircle2,
  XCircle,
  MinusCircle,
  Clock,
  RotateCcw,
  PlusCircle,
  Sparkles,
  Target,
  AlertTriangle,
  BrainCircuit,
} from "lucide-react";
import type { CoachPlan, QuizAttempt } from "../types/quiz";
import {
  AnimatedProgressBar,
  AnimatedTabs,
  GlassCard,
  ModeBadge,
} from "../components/ui/Primitives";
import { getPerformanceBand } from "../utils/grading";
import { formatDateTime, formatDuration } from "../utils/formatters";
import { fetchCoachingPlanApi } from "../services/api";
import { useToast } from "../hooks/useToast";

const OPTION_LETTERS = ["A", "B", "C", "D"] as const;

interface ResultsPageProps {
  attempt: QuizAttempt;
  isLiveAvailable: boolean;
  onSaveCoachPlan: (attemptId: string, plan: CoachPlan) => void;
  onRetakeQuiz: (attempt: QuizAttempt) => void;
  onCreateAnother: () => void;
}

export function ResultsPage({
  attempt,
  isLiveAvailable,
  onSaveCoachPlan,
  onRetakeQuiz,
  onCreateAnother,
}: ResultsPageProps) {
  const { pushToast } = useToast();
  const [reviewFilter, setReviewFilter] = useState<"all" | "missed" | "correct">(
    "all"
  );
  const [isLoadingCoach, setIsLoadingCoach] = useState(false);

  const band = getPerformanceBand(attempt.percentage);

  const filteredQuestions = attempt.questions
    .map((q, index) => ({ q, index }))
    .filter(({ q, index }) => {
      const chosen = attempt.userAnswers[index];
      const isCorrect = chosen === q.correct_index;
      if (reviewFilter === "missed") return !isCorrect;
      if (reviewFilter === "correct") return isCorrect;
      return true;
    });

  const handleGenerateCoachPlan = async () => {
    if (!isLiveAvailable) {
      pushToast({
        type: "info",
        title: "Live Gemini AI Required",
        description:
          "AI Performance Coach requires a configured backend GEMINI_API_KEY and Live AI Mode.",
      });
      return;
    }

    setIsLoadingCoach(true);
    try {
      const missedQuestions = attempt.questions
        .map((q, idx) => ({
          question: q.question,
          options: q.options,
          selectedIndex: attempt.userAnswers[idx] ?? null,
          correctIndex: q.correct_index,
          topic: q.topic,
        }))
        .filter((m) => m.selectedIndex !== m.correctIndex);

      const plan = await fetchCoachingPlanApi({
        topic: attempt.topic,
        scorePercentage: attempt.percentage,
        difficulty: attempt.difficulty,
        weakTopics: attempt.weakTopics,
        missedQuestions,
      });

      onSaveCoachPlan(attempt.id, plan);
      pushToast({
        type: "success",
        title: "AI Revision Plan Ready",
        description: "Personalized feedback and wrong-answer analysis saved.",
      });
    } catch (err) {
      pushToast({
        type: "error",
        title: "AI Coach unavailable",
        description:
          err instanceof Error ? err.message : "Could not generate coaching plan.",
      });
    } finally {
      setIsLoadingCoach(false);
    }
  };

  const toneColors = {
    emerald: "text-emerald-600 dark:text-emerald-400 border-emerald-500/30 bg-emerald-500/10",
    lime: "text-lime-700 dark:text-lime-400 border-lime-500/35 bg-lime-500/15",
    amber: "text-amber-600 dark:text-amber-400 border-amber-500/30 bg-amber-500/10",
    rose: "text-rose-600 dark:text-rose-400 border-rose-500/30 bg-rose-500/10",
  }[band.tone];

  return (
    <div className="space-y-6">
      {/* Header & Primary Actions */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <ModeBadge mode={attempt.mode} model={attempt.model} />
            <span className="rounded-full border border-[#E0D8C3] dark:border-white/10 px-2.5 py-0.5 text-xs font-medium text-[#525E4C] dark:text-[#D4CEBC]">
              {attempt.difficulty} · {formatDateTime(attempt.completedAt)}
            </span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-[#182215] dark:text-white">
            {attempt.topic}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => onRetakeQuiz(attempt)}
            className="inline-flex items-center gap-2 rounded-xl border border-[#E0D8C3] dark:border-white/10 bg-white/80 dark:bg-white/5 px-4 py-2.5 text-sm font-semibold text-[#263322] dark:text-white hover:border-lime-500/40"
          >
            <RotateCcw className="h-4 w-4" />
            <span>Retake Quiz</span>
          </button>
          <button
            type="button"
            onClick={onCreateAnother}
            className="inline-flex items-center gap-2 rounded-xl bg-lime-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-lime-700"
          >
            <PlusCircle className="h-4 w-4" />
            <span>Generate Another Quiz</span>
          </button>
        </div>
      </div>

      {/* Score Summary Dashboard */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <GlassCard className="lg:col-span-5 p-6 flex flex-col justify-between space-y-5">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#687361] dark:text-[#969180]">
                Final Score
              </p>
              <p className="mt-2 text-5xl font-extrabold tracking-tight text-[#182215] dark:text-white">
                {attempt.percentage}%
              </p>
              <span
                className={`mt-3 inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold ${toneColors}`}
              >
                {band.label}
              </span>
            </div>
            <div className="rounded-2xl border border-[#E0D8C3] dark:border-white/10 bg-[#EFE8D6]/70 dark:bg-white/5 px-3.5 py-2.5 text-right">
              <span className="flex items-center justify-end gap-1 text-[11px] text-[#687361] dark:text-[#969180]">
                <Clock className="h-3.5 w-3.5" />
                Time Taken
              </span>
              <p className="mt-0.5 text-base font-bold font-mono text-[#182215] dark:text-white">
                {formatDuration(attempt.timeTakenSeconds)}
              </p>
            </div>
          </div>

          <p className="text-sm text-[#525E4C] dark:text-[#D4CEBC] leading-relaxed">
            {band.feedback}
          </p>

          <div className="grid grid-cols-4 gap-2 pt-2 border-t border-[#E0D8C3] dark:border-white/10">
            <div className="rounded-xl bg-[#EFE8D6]/70 dark:bg-white/[0.03] p-2.5 text-center">
              <p className="text-[11px] text-[#687361] dark:text-[#969180]">Total</p>
              <p className="text-base font-bold text-[#182215] dark:text-white">
                {attempt.totalQuestions}
              </p>
            </div>
            <div className="rounded-xl bg-emerald-500/10 p-2.5 text-center">
              <p className="text-[11px] text-emerald-600 dark:text-emerald-400">
                Correct
              </p>
              <p className="text-base font-bold text-emerald-600 dark:text-emerald-400">
                {attempt.correctCount}
              </p>
            </div>
            <div className="rounded-xl bg-rose-500/10 p-2.5 text-center">
              <p className="text-[11px] text-rose-600 dark:text-rose-400">
                Incorrect
              </p>
              <p className="text-base font-bold text-rose-600 dark:text-rose-400">
                {attempt.incorrectCount}
              </p>
            </div>
            <div className="rounded-xl bg-amber-500/10 p-2.5 text-center">
              <p className="text-[11px] text-amber-600 dark:text-amber-400">
                Skipped
              </p>
              <p className="text-base font-bold text-amber-600 dark:text-amber-400">
                {attempt.unansweredCount}
              </p>
            </div>
          </div>
        </GlassCard>

        {/* Topic-Wise Performance & Weak Topics */}
        <GlassCard className="lg:col-span-7 p-6 space-y-5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Target className="h-4 w-4 text-lime-500" />
              <h2 className="text-base font-semibold text-[#182215] dark:text-white">
                Topic-Wise Performance
              </h2>
            </div>
            <span className="text-xs text-[#687361] dark:text-[#969180]">
              {attempt.weakTopics.length > 0
                ? `${attempt.weakTopics.length} weak ${
                    attempt.weakTopics.length === 1 ? "topic" : "topics"
                  } flagged (<70%)`
                : "No weak topics detected"}
            </span>
          </div>

          <div className="space-y-3.5 max-h-60 overflow-y-auto pr-1">
            {attempt.topicPerformance.map((tp) => {
              const barColor =
                tp.percentage >= 70
                  ? "bg-emerald-600"
                  : tp.percentage >= 50
                  ? "bg-amber-500"
                  : "bg-rose-600";
              return (
                <div key={tp.topic} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-[#263322] dark:text-[#EAE4D3] truncate pr-2">
                      {tp.topic}
                    </span>
                    <span className="font-mono text-[#525E4C] dark:text-[#D4CEBC] shrink-0">
                      {tp.correct}/{tp.total} ({tp.percentage}%)
                    </span>
                  </div>
                  <AnimatedProgressBar value={tp.percentage} barClassName={barColor} />
                </div>
              );
            })}
          </div>

          {attempt.weakTopics.length > 0 && (
            <div className="rounded-xl border border-amber-500/25 bg-amber-500/5 p-3.5 space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-700 dark:text-amber-300">
                <AlertTriangle className="h-3.5 w-3.5" />
                <span>Priority Revision Topics</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {attempt.weakTopics.map((wt) => (
                  <span
                    key={wt}
                    className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 text-xs font-medium text-amber-800 dark:text-amber-200"
                  >
                    {wt}
                  </span>
                ))}
              </div>
            </div>
          )}
        </GlassCard>
      </div>

      {/* Study Coach */}
      <GlassCard className="p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-lime-500/15 text-lime-700 dark:text-lime-400">
              <BrainCircuit className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-[#182215] dark:text-white">
                Revision Coach
              </h2>
              <p className="text-xs text-[#687361] dark:text-[#969180]">
                Builds a revision plan and explains why missed answers were incorrect.
              </p>
            </div>
          </div>

          {!attempt.coachPlan && (
            <button
              type="button"
              disabled={isLoadingCoach || !isLiveAvailable}
              onClick={handleGenerateCoachPlan}
              className="inline-flex items-center gap-2 rounded-xl bg-lime-600 px-4 py-2 text-xs font-semibold text-white hover:bg-lime-700 disabled:opacity-45"
            >
              <Sparkles className={`h-3.5 w-3.5 ${isLoadingCoach ? "animate-spin" : ""}`} />
              <span>
                {isLoadingCoach
                  ? "Building Plan..."
                  : isLiveAvailable
                  ? "Build Revision Plan"
                  : "Live Mode Required"}
              </span>
            </button>
          )}
        </div>

        {!attempt.coachPlan && !isLiveAvailable && (
          <p className="text-xs text-[#687361] dark:text-[#969180]">
            Revision Coach is only available when connected to the backend generator in Live Mode.
          </p>
        )}

        {attempt.coachPlan && (
          <div className="space-y-4 pt-2 border-t border-[#E0D8C3] dark:border-white/10">
            <p className="text-sm text-[#384632] dark:text-[#EAE4D3] leading-relaxed">
              {attempt.coachPlan.overallFeedback}
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="rounded-xl border border-[#E0D8C3] dark:border-white/10 bg-[#EFE8D6]/60 dark:bg-white/[0.03] p-4 space-y-2">
                <p className="text-xs font-bold uppercase tracking-wider text-lime-600 dark:text-lime-300">
                  Revision Plan
                </p>
                <ul className="space-y-1.5 text-xs text-[#384632] dark:text-[#D4CEBC] list-disc pl-4">
                  {attempt.coachPlan.revisionPlan.map((step, i) => (
                    <li key={i}>{step}</li>
                  ))}
                </ul>
              </div>
              <div className="rounded-xl border border-[#E0D8C3] dark:border-white/10 bg-[#EFE8D6]/60 dark:bg-white/[0.03] p-4 space-y-2">
                <p className="text-xs font-bold uppercase tracking-wider text-lime-600 dark:text-lime-300">
                  Recommended Next Steps ({attempt.coachPlan.recommendedDifficulty} Difficulty)
                </p>
                <ul className="space-y-1.5 text-xs text-[#384632] dark:text-[#D4CEBC] list-disc pl-4">
                  {attempt.coachPlan.nextSteps.map((step, i) => (
                    <li key={i}>{step}</li>
                  ))}
                </ul>
              </div>
            </div>

            {attempt.coachPlan.wrongAnswerInsights.length > 0 && (
              <div className="space-y-2">
                <p className="text-xs font-bold uppercase tracking-wider text-[#687361] dark:text-[#969180]">
                  Why Wrong Answers Were Incorrect
                </p>
                <div className="space-y-2">
                  {attempt.coachPlan.wrongAnswerInsights.map((insight, i) => (
                    <div
                      key={i}
                      className="rounded-xl border border-rose-500/20 bg-rose-500/5 p-3 text-xs space-y-1"
                    >
                      <p className="font-semibold text-[#182215] dark:text-white">
                        {insight.question}
                      </p>
                      <p className="text-[#384632] dark:text-[#D4CEBC]">
                        {insight.whyWrong}
                      </p>
                      <p className="text-lime-600 dark:text-lime-300 font-medium">
                        Concept to review: {insight.conceptToReview}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </GlassCard>

      {/* Detailed Answer Review */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="text-lg font-bold text-[#182215] dark:text-white">
            Detailed Answer Review
          </h2>
          <AnimatedTabs
            layoutId="review-filter-tabs"
            activeTab={reviewFilter}
            onChange={setReviewFilter}
            tabs={[
              { id: "all", label: "All", badge: attempt.totalQuestions },
              {
                id: "missed",
                label: "Missed",
                badge: attempt.incorrectCount + attempt.unansweredCount,
              },
              { id: "correct", label: "Correct", badge: attempt.correctCount },
            ]}
          />
        </div>

        <div className="space-y-4">
          {filteredQuestions.map(({ q, index }) => {
            const chosen = attempt.userAnswers[index];
            const isUnanswered = chosen === undefined;
            const isCorrect = chosen === q.correct_index;

            return (
              <GlassCard key={q.id} className="p-5 sm:p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="rounded-lg bg-[#E7DEC7]/80 dark:bg-white/10 px-2.5 py-1 text-xs font-bold text-[#384632] dark:text-[#EAE4D3]">
                      Q{index + 1}
                    </span>
                    <span className="rounded-lg border border-[#E0D8C3] dark:border-white/10 px-2.5 py-1 text-xs text-[#525E4C] dark:text-[#D4CEBC]">
                      {q.topic}
                    </span>
                  </div>

                  {isCorrect ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Correct
                    </span>
                  ) : isUnanswered ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-3 py-1 text-xs font-semibold text-amber-600 dark:text-amber-400">
                      <MinusCircle className="h-3.5 w-3.5" />
                      Unanswered
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/15 px-3 py-1 text-xs font-semibold text-rose-600 dark:text-rose-400">
                      <XCircle className="h-3.5 w-3.5" />
                      Incorrect
                    </span>
                  )}
                </div>

                <p className="text-base font-semibold text-[#182215] dark:text-white">
                  {q.question}
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {q.options.map((opt, optIdx) => {
                    const isAnswerKey = optIdx === q.correct_index;
                    const isUserPick = optIdx === chosen;
                    return (
                      <div
                        key={optIdx}
                        className={`flex items-start gap-2.5 rounded-xl border p-3 text-sm ${
                          isAnswerKey
                            ? "border-emerald-500/50 bg-emerald-500/10 text-emerald-900 dark:text-emerald-100"
                            : isUserPick
                            ? "border-rose-500/50 bg-rose-500/10 text-rose-900 dark:text-rose-100"
                            : "border-[#E0D8C3] dark:border-white/10 bg-[#F7F2E6]/70 dark:bg-white/[0.02] text-[#525E4C] dark:text-[#D4CEBC]"
                        }`}
                      >
                        <span className="font-bold shrink-0">
                          {OPTION_LETTERS[optIdx]}.
                        </span>
                        <span className="flex-1">{opt}</span>
                        {isAnswerKey && (
                          <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 shrink-0">
                            Correct
                          </span>
                        )}
                        {isUserPick && !isAnswerKey && (
                          <span className="text-[11px] font-semibold text-rose-600 dark:text-rose-400 shrink-0">
                            Your pick
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>

                <div className="rounded-xl border border-lime-500/20 bg-lime-500/5 p-3.5 text-xs sm:text-sm text-[#384632] dark:text-[#EAE4D3] leading-relaxed">
                  <strong className="text-lime-700 dark:text-lime-300">
                    Explanation:{" "}
                  </strong>
                  {q.explanation}
                </div>
              </GlassCard>
            );
          })}
        </div>
      </div>
    </div>
  );
}
