import { motion } from "framer-motion";
import {
  ArrowRight,
  Trophy,
  Target,
  Flame,
  BookOpenCheck,
  FileText,
  Clock,
  TrendingUp,
} from "lucide-react";
import type {
  AppPage,
  QuizAttempt,
  RecentDocRecord,
  UploadedDoc,
} from "../types/quiz";
import { GlassCard } from "../components/ui/Primitives";
import { DropzoneUploader } from "../components/quiz/DropzoneUploader";
import { computeAdaptiveDifficulty, computeStudyStreakDays } from "../utils/syllabusParser";
import { formatBytes, formatDateTime, formatDuration } from "../utils/formatters";

interface DashboardPageProps {
  attempts: QuizAttempt[];
  recentDocs: RecentDocRecord[];
  docs: UploadedDoc[];
  isExtracting: boolean;
  onQuickUpload: (files: File[]) => void;
  onRemoveDoc: (id: string) => void;
  onReplaceDoc: (id: string, file: File) => void;
  onNavigate: (page: AppPage) => void;
  onViewAttempt: (attempt: QuizAttempt) => void;
  onLoadRecentDoc: (doc: RecentDocRecord) => void;
}

export function DashboardPage({
  attempts,
  recentDocs,
  docs,
  isExtracting,
  onQuickUpload,
  onRemoveDoc,
  onReplaceDoc,
  onNavigate,
  onViewAttempt,
  onLoadRecentDoc,
}: DashboardPageProps) {
  const totalQuizzes = attempts.length;
  const averageScore =
    totalQuizzes > 0
      ? Math.round(
          (attempts.reduce((sum, a) => sum + a.percentage, 0) / totalQuizzes) * 10
        ) / 10
      : null;
  const totalQuestionsAnswered = attempts.reduce(
    (sum, a) => sum + (a.totalQuestions - a.unansweredCount),
    0
  );
  const streakDays = computeStudyStreakDays(attempts);
  const adaptive = computeAdaptiveDifficulty(attempts);

  const stats = [
    {
      label: "Quizzes Completed",
      value: String(totalQuizzes),
      sub: totalQuizzes === 0 ? "No attempts yet" : "Saved in this browser",
      icon: BookOpenCheck,
      accent: "bg-lime-600",
    },
    {
      label: "Average Score",
      value: averageScore !== null ? `${averageScore}%` : "—",
      sub:
        averageScore !== null
          ? `Suggested level: ${adaptive.recommended}`
          : "Complete a quiz to see average",
      icon: Target,
      accent: "bg-emerald-700",
    },
    {
      label: "Study Streak",
      value: streakDays > 0 ? `${streakDays}d` : "0d",
      sub: streakDays > 0 ? "Consecutive study days" : "Practice today to start",
      icon: Flame,
      accent: "bg-amber-600",
    },
    {
      label: "Questions Practiced",
      value: String(totalQuestionsAnswered),
      sub: "Across all completed quizzes",
      icon: Trophy,
      accent: "bg-[#3A4335]",
    },
  ];

  return (
    <div className="space-y-6">
      {/* Editorial Cream Header */}
      <motion.section
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-2xl border border-[#DFD7C2] dark:border-[#2C3A27] bg-[#F3EDE0] dark:bg-[#141D12] p-6 sm:p-8"
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="max-w-2xl space-y-2.5">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-lime-700/25 bg-lime-500/20 px-3 py-1 text-xs font-semibold text-lime-800 dark:text-lime-300">
              <span>Study Workspace</span>
            </span>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#182215] dark:text-[#F5F0E1] leading-tight">
              Turn your lecture notes into{" "}
              <span className="text-lime-700 dark:text-lime-400 underline decoration-lime-500/60 decoration-2 underline-offset-4">
                practice quizzes
              </span>
              .
            </h1>
            <p className="text-sm sm:text-base text-[#525E4C] dark:text-[#C4BEA9] leading-relaxed">
              Upload PDFs, Markdown, or text notes. Review extracted sections, quiz
              yourself by unit, and track which topics need another pass.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate("create")}
              className="inline-flex items-center gap-2 rounded-xl bg-lime-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-lime-700 transition-colors"
            >
              <span>New Practice Quiz</span>
              <ArrowRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate("history")}
              className="inline-flex items-center gap-2 rounded-xl border border-[#D4CBB2] dark:border-[#2C3A27] bg-[#FAF7F0] dark:bg-[#1B2518] px-4 py-2.5 text-sm font-medium text-[#263322] dark:text-[#EAE4D3] hover:bg-[#EAE2CE] dark:hover:bg-[#243020] transition-colors"
            >
              <span>Past Attempts</span>
            </button>
          </div>
        </div>
      </motion.section>

      {/* Real KPI Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {stats.map((stat, idx) => {
          const Icon = stat.icon;
          return (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.05 }}
            >
              <GlassCard hover className="p-5 h-full">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-medium text-[#687361] dark:text-[#969180]">
                      {stat.label}
                    </p>
                    <p className="mt-2 text-2xl font-bold text-[#182215] dark:text-white">
                      {stat.value}
                    </p>
                    <p className="mt-1 text-xs text-[#687361] dark:text-[#969180]">
                      {stat.sub}
                    </p>
                  </div>
                  <div
                    className={`flex h-10 w-10 items-center justify-center rounded-xl ${stat.accent} text-white shadow-sm`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                </div>
              </GlassCard>
            </motion.div>
          );
        })}
      </section>

      {/* Suggested Difficulty */}
      <GlassCard className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start sm:items-center gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-lime-500/20 text-lime-700 dark:text-lime-400">
            <TrendingUp className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-semibold text-[#182215] dark:text-white">
              Suggested Difficulty:{" "}
              <span className="text-lime-700 dark:text-lime-400">
                {adaptive.recommended}
              </span>
            </p>
            <p className="text-xs text-[#525E4C] dark:text-[#D4CEBC]">
              {adaptive.reason}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => onNavigate("create")}
          className="self-start sm:self-center shrink-0 rounded-xl border border-lime-600/30 bg-lime-500/15 px-3.5 py-1.5 text-xs font-semibold text-lime-800 dark:text-lime-300 hover:bg-lime-500/25 transition-colors"
        >
          Set Up Quiz
        </button>
      </GlassCard>

      {/* Quick Upload & Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <GlassCard className="lg:col-span-7 p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-[#182215] dark:text-white">
                Quick Document Upload
              </h2>
              <p className="text-xs text-[#687361] dark:text-[#969180]">
                Drop files here to extract text and jump straight to quiz setup
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate("create")}
              className="text-xs font-semibold text-lime-600 dark:text-lime-400 hover:underline"
            >
              Open Full Studio →
            </button>
          </div>

          <DropzoneUploader
            docs={docs}
            isExtracting={isExtracting}
            onFilesSelected={onQuickUpload}
            onRemoveDoc={onRemoveDoc}
            onReplaceDoc={onReplaceDoc}
            compact
          />
        </GlassCard>

        <div className="lg:col-span-5 space-y-6">
          {/* Recent Quiz Activity */}
          <GlassCard className="p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-[#182215] dark:text-white">
                Recent Quiz Activity
              </h2>
              {attempts.length > 0 && (
                <button
                  type="button"
                  onClick={() => onNavigate("history")}
                  className="text-xs font-semibold text-lime-600 dark:text-lime-400 hover:underline"
                >
                  All History
                </button>
              )}
            </div>

            {attempts.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[#E0D8C3] dark:border-white/10 p-6 text-center">
                <p className="text-sm font-medium text-[#384632] dark:text-[#EAE4D3]">
                  No quiz attempts yet
                </p>
                <p className="mt-1 text-xs text-[#687361] dark:text-[#969180]">
                  Upload notes or try a Demo Mode sample syllabus to record your first score.
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {attempts.slice(0, 4).map((attempt) => (
                  <button
                    key={attempt.id}
                    type="button"
                    onClick={() => onViewAttempt(attempt)}
                    className="flex w-full items-center justify-between gap-3 rounded-xl border border-[#E3DCCB] dark:border-white/10 bg-white/60 dark:bg-white/[0.03] p-3 text-left hover:border-lime-500/40 transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-[#182215] dark:text-white">
                        {attempt.topic}
                      </p>
                      <p className="mt-0.5 flex items-center gap-2 text-[11px] text-[#687361] dark:text-[#969180]">
                        <span>{attempt.difficulty}</span>
                        <span>·</span>
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          {formatDuration(attempt.timeTakenSeconds)}
                        </span>
                        <span>·</span>
                        <span>{formatDateTime(attempt.completedAt)}</span>
                      </p>
                    </div>
                    <span
                      className={`shrink-0 rounded-lg px-2.5 py-1 text-xs font-bold ${
                        attempt.percentage >= 70
                          ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                          : attempt.percentage >= 50
                          ? "bg-amber-500/15 text-amber-600 dark:text-amber-400"
                          : "bg-rose-500/15 text-rose-600 dark:text-rose-400"
                      }`}
                    >
                      {attempt.percentage}%
                    </span>
                  </button>
                ))}
              </div>
            )}
          </GlassCard>

          {/* Recently Uploaded Documents */}
          <GlassCard className="p-5 sm:p-6 space-y-4">
            <h2 className="text-base font-semibold text-[#182215] dark:text-white">
              Recently Uploaded Documents
            </h2>
            {recentDocs.length === 0 ? (
              <p className="text-xs text-[#687361] dark:text-[#969180]">
                Uploaded PDF, TXT, and Markdown files will appear here for quick reuse.
              </p>
            ) : (
              <div className="space-y-2">
                {recentDocs.slice(0, 4).map((doc) => (
                  <button
                    key={doc.id}
                    type="button"
                    onClick={() => onLoadRecentDoc(doc)}
                    className="flex w-full items-center justify-between gap-3 rounded-xl border border-[#E3DCCB] dark:border-white/10 bg-white/60 dark:bg-white/[0.03] p-3 text-left hover:border-lime-500/40 transition-colors"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <FileText className="h-4 w-4 text-lime-500 shrink-0" />
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold text-[#182215] dark:text-white">
                          {doc.name}
                        </p>
                        <p className="text-[11px] text-[#687361] dark:text-[#969180]">
                          {formatBytes(doc.size)} · {doc.charCount.toLocaleString()} chars
                        </p>
                      </div>
                    </div>
                    <span className="shrink-0 text-[11px] font-medium text-lime-600 dark:text-lime-400">
                      Reuse
                    </span>
                  </button>
                ))}
              </div>
            )}
          </GlassCard>
        </div>
      </div>
    </div>
  );
}
