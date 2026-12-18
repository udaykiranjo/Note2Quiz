import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Search,
  Trash2,
  Eye,
  RotateCcw,
  Clock,
  Calendar,
  History as HistoryIcon,
  Cloud,
  RefreshCw,
} from "lucide-react";
import type { QuizAttempt } from "../types/quiz";
import {
  AnimatedTabs,
  ConfirmDialog,
  GlassCard,
  ModeBadge,
} from "../components/ui/Primitives";
import { formatDateTime, formatDuration } from "../utils/formatters";
import {
  fetchQuizHistoryFromFirestore,
  isFirebaseConfigured,
  type FirestoreQuizRecord,
} from "../services/firebase";

interface HistoryPageProps {
  attempts: QuizAttempt[];
  onViewAttempt: (attempt: QuizAttempt) => void;
  onRetakeQuiz: (attempt: QuizAttempt) => void;
  onDeleteAttempt: (id: string) => void;
  onClearAll: () => void;
  onStartNewQuiz: () => void;
}

export function HistoryPage({
  attempts,
  onViewAttempt,
  onRetakeQuiz,
  onDeleteAttempt,
  onClearAll,
  onStartNewQuiz,
}: HistoryPageProps) {
  const [search, setSearch] = useState("");
  const [modeFilter, setModeFilter] = useState<"all" | "live" | "demo">("all");
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);

  const firebaseEnabled = isFirebaseConfigured();
  const [cloudRecords, setCloudRecords] = useState<FirestoreQuizRecord[]>([]);
  const [isLoadingCloud, setIsLoadingCloud] = useState(false);

  const loadCloudHistory = useCallback(async () => {
    if (!firebaseEnabled) return;
    setIsLoadingCloud(true);
    try {
      const rows = await fetchQuizHistoryFromFirestore(20);
      setCloudRecords(rows);
    } finally {
      setIsLoadingCloud(false);
    }
  }, [firebaseEnabled]);

  useEffect(() => {
    loadCloudHistory();
  }, [loadCloudHistory]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return attempts.filter((a) => {
      if (modeFilter !== "all" && a.mode !== modeFilter) return false;
      if (!q) return true;
      return (
        a.topic.toLowerCase().includes(q) ||
        a.difficulty.toLowerCase().includes(q) ||
        a.sourceFiles.some((f) => f.toLowerCase().includes(q))
      );
    });
  }, [attempts, search, modeFilter]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#182215] dark:text-white">
            Quiz History
          </h1>
          <p className="mt-1 text-sm text-[#687361] dark:text-[#969180]">
            Review past attempts, inspect detailed explanations, or retake any quiz.
          </p>
        </div>

        {attempts.length > 0 && (
          <button
            type="button"
            onClick={() => setConfirmClearOpen(true)}
            className="inline-flex items-center gap-1.5 self-start sm:self-auto rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2 text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-500/20"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>Clear Local History</span>
          </button>
        )}
      </div>

      {/* Cloud Firestore History Panel */}
      <GlassCard className="p-4 sm:p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Cloud className="h-4 w-4 text-lime-700 dark:text-lime-400" />
            <h2 className="text-sm font-semibold text-[#182215] dark:text-[#F5F0E1]">
              Cloud History (Firebase Firestore · <code className="font-mono text-xs">quiz_history</code>)
            </h2>
          </div>
          {firebaseEnabled && (
            <button
              type="button"
              disabled={isLoadingCloud}
              onClick={loadCloudHistory}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E0D8C3] dark:border-white/10 px-2.5 py-1 text-xs font-medium text-[#384632] dark:text-[#EAE4D3] hover:bg-[#EFE8D6] dark:hover:bg-white/5 disabled:opacity-50"
            >
              <RefreshCw className={`h-3 w-3 ${isLoadingCloud ? "animate-spin" : ""}`} />
              <span>{isLoadingCloud ? "Refreshing..." : "Refresh"}</span>
            </button>
          )}
        </div>

        {!firebaseEnabled ? (
          <p className="text-xs text-[#687361] dark:text-[#A5A08E]">
            Firebase environment variables are not configured yet — cloud syncing is skipped cleanly and local browser history remains active below.
          </p>
        ) : cloudRecords.length === 0 ? (
          <p className="text-xs text-[#687361] dark:text-[#A5A08E]">
            {isLoadingCloud
              ? "Loading recent quizzes from Firestore..."
              : "Connected to Firestore. Complete a quiz to save your first record to quiz_history."}
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {cloudRecords.slice(0, 6).map((rec) => (
              <div
                key={rec.id}
                className="rounded-xl border border-[#E0D8C3] dark:border-[#2C3A27] bg-[#F7F2E6]/70 dark:bg-[#10170E] p-3 space-y-1"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="truncate text-xs font-semibold text-[#182215] dark:text-[#F5F0E1]">
                    {rec.topic}
                  </p>
                  <span className="rounded-md bg-lime-500/20 px-2 py-0.5 text-[11px] font-bold text-lime-800 dark:text-lime-300 shrink-0">
                    {rec.score}/{rec.total} ({rec.percentage}%)
                  </span>
                </div>
                <p className="text-[11px] text-[#687361] dark:text-[#A5A08E]">
                  {rec.difficulty} · {rec.questionCount} Qs · {formatDateTime(rec.timestamp)}
                </p>
              </div>
            ))}
          </div>
        )}
      </GlassCard>

      {/* Filters */}
      {attempts.length > 0 && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#7E8778]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by topic, file name, or difficulty..."
              className="w-full rounded-xl border border-[#E0D8C3] dark:border-white/10 bg-[#FFFDF8] dark:bg-[#10170E] pl-10 pr-4 py-2.5 text-sm text-[#182215] dark:text-white placeholder:text-[#7E8778] focus:border-lime-500 focus:outline-none"
            />
          </div>

          <AnimatedTabs
            layoutId="history-mode-tabs"
            activeTab={modeFilter}
            onChange={setModeFilter}
            tabs={[
              { id: "all", label: "All", badge: attempts.length },
              {
                id: "live",
                label: "Gemini AI",
                badge: attempts.filter((a) => a.mode === "live").length,
              },
              {
                id: "demo",
                label: "Demo",
                badge: attempts.filter((a) => a.mode === "demo").length,
              },
            ]}
          />
        </div>
      )}

      {/* List or Empty State */}
      {attempts.length === 0 ? (
        <GlassCard className="p-10 text-center space-y-3">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-lime-500/15 text-lime-500">
            <HistoryIcon className="h-6 w-6" />
          </div>
          <h2 className="text-base font-semibold text-[#182215] dark:text-white">
            No saved quiz attempts yet
          </h2>
          <p className="mx-auto max-w-md text-xs text-[#687361] dark:text-[#969180] leading-relaxed">
            Once you complete a Live AI or Demo Mode quiz, your scores, weak-topic analytics, and full answer keys are stored here in LocalStorage.
          </p>
          <button
            type="button"
            onClick={onStartNewQuiz}
            className="mt-2 inline-flex items-center rounded-xl bg-lime-600 px-4 py-2.5 text-xs font-semibold text-white"
          >
            Create Your First Quiz
          </button>
        </GlassCard>
      ) : filtered.length === 0 ? (
        <GlassCard className="p-8 text-center">
          <p className="text-sm text-[#687361] dark:text-[#969180]">
            No attempts match your current search or filter.
          </p>
        </GlassCard>
      ) : (
        <div className="space-y-3">
          {filtered.map((attempt) => (
            <GlassCard
              key={attempt.id}
              hover
              className="p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
            >
              <div className="space-y-2 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <ModeBadge mode={attempt.mode} model={attempt.model} />
                  <span className="rounded-lg bg-slate-100 dark:bg-white/5 border border-[#E0D8C3] dark:border-white/10 px-2 py-0.5 text-xs font-medium text-[#384632] dark:text-[#D4CEBC]">
                    {attempt.difficulty}
                  </span>
                  <span className="text-xs text-[#687361] dark:text-[#969180]">
                    {attempt.correctCount}/{attempt.totalQuestions} correct
                  </span>
                </div>

                <h3 className="text-base font-bold text-[#182215] dark:text-white truncate">
                  {attempt.topic}
                </h3>

                <div className="flex flex-wrap items-center gap-3 text-xs text-[#687361] dark:text-[#969180]">
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="h-3.5 w-3.5" />
                    {formatDateTime(attempt.completedAt)}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5" />
                    {formatDuration(attempt.timeTakenSeconds)}
                  </span>
                  <span className="truncate max-w-xs">
                    Source: {attempt.sourceFiles.join(", ")}
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-between md:justify-end gap-3 shrink-0">
                <div
                  className={`rounded-2xl px-3.5 py-2 text-center border ${
                    attempt.percentage >= 70
                      ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                      : attempt.percentage >= 50
                      ? "border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-400"
                      : "border-rose-500/30 bg-rose-500/10 text-rose-600 dark:text-rose-400"
                  }`}
                >
                  <p className="text-lg font-extrabold leading-none">
                    {attempt.percentage}%
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onViewAttempt(attempt)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-lime-600 px-3 py-2 text-xs font-semibold text-white hover:opacity-95"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    <span>View Results</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onRetakeQuiz(attempt)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#E0D8C3] dark:border-white/10 px-3 py-2 text-xs font-medium text-[#384632] dark:text-[#EAE4D3] hover:bg-[#EFE8D6] dark:hover:bg-white/10"
                    title="Retake this quiz"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">Retake</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteAttempt(attempt.id)}
                    className="rounded-xl border border-rose-500/20 p-2 text-rose-500 hover:bg-rose-500/10"
                    aria-label="Delete attempt"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </GlassCard>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={confirmClearOpen}
        title="Clear All Quiz History?"
        description="This will permanently delete all saved quiz attempts and score analytics from your browser's LocalStorage."
        confirmLabel="Delete All"
        tone="danger"
        onConfirm={() => {
          onClearAll();
          setConfirmClearOpen(false);
        }}
        onCancel={() => setConfirmClearOpen(false)}
      />
    </div>
  );
}
