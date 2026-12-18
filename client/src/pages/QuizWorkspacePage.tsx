import { useEffect, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  Clock,
  FileText,
  Send,
} from "lucide-react";
import type { QuizSession } from "../types/quiz";
import {
  AnimatedProgressBar,
  ConfirmDialog,
  GlassCard,
  ModeBadge,
} from "../components/ui/Primitives";
import { QuizQuestionCard } from "../components/quiz/QuizQuestionCard";
import { formatDuration } from "../utils/formatters";

interface QuizWorkspacePageProps {
  session: QuizSession;
  userAnswers: Record<number, number>;
  onSelectAnswer: (questionIndex: number, optionIndex: number) => void;
  onRegenerateQuestion: (questionIndex: number) => Promise<void>;
  regeneratingIndex: number | null;
  onSubmitQuiz: (elapsedSeconds: number) => void;
}

export function QuizWorkspacePage({
  session,
  userAnswers,
  onSelectAnswer,
  onRegenerateQuestion,
  regeneratingIndex,
  onSubmitQuiz,
}: QuizWorkspacePageProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const total = session.questions.length;
  const answeredCount = Object.keys(userAnswers).length;
  const unansweredCount = total - answeredCount;
  const currentQuestion = session.questions[currentIndex];

  // Reset index when a new session starts
  useEffect(() => {
    setCurrentIndex(0);
    setElapsedSeconds(0);
    setIsSubmitting(false);
  }, [session.id]);

  // Live quiz timer
  useEffect(() => {
    const timer = window.setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [session.id]);

  // Keyboard navigation (1-4 / A-D to select option, Left/Right arrows for prev/next)
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (confirmOpen) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT")
      ) {
        return;
      }

      if (e.key === "ArrowRight") {
        setCurrentIndex((prev) => Math.min(total - 1, prev + 1));
      } else if (e.key === "ArrowLeft") {
        setCurrentIndex((prev) => Math.max(0, prev - 1));
      } else if (["1", "2", "3", "4"].includes(e.key)) {
        onSelectAnswer(currentIndex, Number(e.key) - 1);
      } else {
        const letterMap: Record<string, number> = { a: 0, b: 1, c: 2, d: 3 };
        const lower = e.key.toLowerCase();
        if (lower in letterMap) {
          onSelectAnswer(currentIndex, letterMap[lower]);
        }
      }
    };

    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [confirmOpen, currentIndex, total, onSelectAnswer]);

  const handleConfirmSubmit = () => {
    if (isSubmitting) return;
    setIsSubmitting(true);
    setConfirmOpen(false);
    onSubmitQuiz(elapsedSeconds);
  };

  if (!currentQuestion) return null;

  return (
    <div className="space-y-6">
      {/* Quiz Top Info Bar */}
      <GlassCard className="p-4 sm:p-5 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <ModeBadge mode={session.mode} model={session.model} />
              <span className="rounded-full border border-[#E0D8C3] dark:border-white/10 bg-slate-100 dark:bg-white/5 px-2.5 py-0.5 text-xs font-semibold text-[#384632] dark:text-[#EAE4D3]">
                {session.difficulty}
              </span>
              <span className="inline-flex items-center gap-1 text-xs text-[#687361] dark:text-[#969180]">
                <FileText className="h-3.5 w-3.5" />
                {session.sourceFiles.join(", ")}
              </span>
            </div>
            <h1 className="text-lg sm:text-xl font-bold text-[#182215] dark:text-white">
              {session.topic}
            </h1>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5 rounded-xl border border-[#E0D8C3] dark:border-white/10 bg-[#EFE8D6]/80 dark:bg-white/5 px-3 py-1.5 text-xs font-mono text-[#384632] dark:text-[#EAE4D3]">
              <Clock className="h-3.5 w-3.5 text-lime-500" />
              <span>{formatDuration(elapsedSeconds)}</span>
            </div>
            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => setConfirmOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-lime-600 px-4 py-2 text-xs sm:text-sm font-semibold text-white shadow-sm hover:bg-lime-700 disabled:opacity-50"
            >
              <Send className="h-3.5 w-3.5" />
              <span>Submit Quiz</span>
            </button>
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs text-[#687361] dark:text-[#969180]">
            <span>
              Progress: <strong className="text-[#263322] dark:text-[#EAE4D3]">{answeredCount}</strong> of{" "}
              {total} answered
            </span>
            <span>
              {unansweredCount === 0
                ? "All questions answered"
                : `${unansweredCount} remaining`}
            </span>
          </div>
          <AnimatedProgressBar value={answeredCount} max={total} />
        </div>
      </GlassCard>

      {/* Main Question + Navigation Palette */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 space-y-4">
          <QuizQuestionCard
            question={currentQuestion}
            index={currentIndex}
            total={total}
            selectedOption={userAnswers[currentIndex]}
            onSelectOption={(optIdx) => onSelectAnswer(currentIndex, optIdx)}
            canRegenerate={session.mode === "live" && Boolean(session.notesContext)}
            isRegenerating={regeneratingIndex === currentIndex}
            onRegenerate={() => onRegenerateQuestion(currentIndex)}
          />

          <div className="flex items-center justify-between gap-3">
            <button
              type="button"
              disabled={currentIndex === 0}
              onClick={() => setCurrentIndex((prev) => Math.max(0, prev - 1))}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#E0D8C3] dark:border-white/10 bg-white/80 dark:bg-white/5 px-4 py-2.5 text-sm font-medium text-[#384632] dark:text-[#EAE4D3] hover:bg-[#EFE8D6] dark:hover:bg-white/10 disabled:opacity-40"
            >
              <ChevronLeft className="h-4 w-4" />
              <span>Previous</span>
            </button>

            <span className="hidden sm:inline text-xs text-[#7E8778]">
              Keys: 1–4 or A–D to answer · ← / → to navigate
            </span>

            {currentIndex < total - 1 ? (
              <button
                type="button"
                onClick={() => setCurrentIndex((prev) => Math.min(total - 1, prev + 1))}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#1C2A17] dark:bg-[#F5F0E1] text-[#FAF7F0] dark:text-[#142010] px-4 py-2.5 text-sm font-semibold hover:opacity-90"
              >
                <span>Next</span>
                <ChevronRight className="h-4 w-4" />
              </button>
            ) : (
              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => setConfirmOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-lime-600 px-4 py-2.5 text-sm font-semibold text-white"
              >
                <CheckCircle2 className="h-4 w-4" />
                <span>Finish & Grade</span>
              </button>
            )}
          </div>
        </div>

        {/* Question Palette */}
        <GlassCard className="lg:col-span-4 p-5 h-fit space-y-4">
          <h2 className="text-sm font-semibold text-[#182215] dark:text-white">
            Question Navigator
          </h2>
          <div className="grid grid-cols-5 gap-2">
            {session.questions.map((q, idx) => {
              const isCurrent = idx === currentIndex;
              const isAnswered = userAnswers[idx] !== undefined;
              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => setCurrentIndex(idx)}
                  aria-label={`Jump to question ${idx + 1}${
                    isAnswered ? " (answered)" : " (unanswered)"
                  }`}
                  className={`h-10 rounded-xl text-xs font-bold border transition-all ${
                    isCurrent
                      ? "border-lime-500 bg-lime-600 text-white shadow-sm ring-2 ring-lime-500/30"
                      : isAnswered
                      ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                      : "border-[#E0D8C3] dark:border-white/10 bg-[#EFE8D6]/70 dark:bg-white/[0.03] text-[#525E4C] dark:text-[#D4CEBC] hover:border-lime-400/50"
                  }`}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-4 border-t border-[#E0D8C3] dark:border-white/10 pt-3 text-[11px] text-[#687361] dark:text-[#969180]">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-lime-600" />
              Current
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
              Answered ({answeredCount})
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-slate-300 dark:bg-white/20" />
              Unanswered ({unansweredCount})
            </span>
          </div>
        </GlassCard>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        title="Submit Quiz for Grading?"
        description={
          unansweredCount > 0
            ? `You still have ${unansweredCount} unanswered ${
                unansweredCount === 1 ? "question" : "questions"
              }. Unanswered items count as incorrect. Submit anyway?`
            : `You have answered all ${total} questions. Ready to view your deterministic score and explanations?`
        }
        confirmLabel="Submit & Grade"
        cancelLabel="Review Answers"
        onConfirm={handleConfirmSubmit}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  );
}
