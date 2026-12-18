import { motion } from "framer-motion";
import { CheckCircle2, RefreshCw } from "lucide-react";
import type { QuizQuestion } from "../../types/quiz";

const OPTION_LETTERS = ["A", "B", "C", "D"] as const;

interface QuizQuestionCardProps {
  question: QuizQuestion;
  index: number;
  total: number;
  selectedOption: number | undefined;
  onSelectOption: (optionIndex: number) => void;
  canRegenerate: boolean;
  isRegenerating: boolean;
  onRegenerate: () => void;
}

export function QuizQuestionCard({
  question,
  index,
  total,
  selectedOption,
  onSelectOption,
  canRegenerate,
  isRegenerating,
  onRegenerate,
}: QuizQuestionCardProps) {
  return (
    <motion.div
      key={question.id}
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22 }}
      className="glass-card rounded-2xl p-5 sm:p-7 space-y-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex items-center rounded-lg bg-lime-500/15 px-2.5 py-1 text-xs font-bold text-lime-600 dark:text-lime-300">
            Question {index + 1} of {total}
          </span>
          <span className="inline-flex items-center rounded-lg border border-[#E0D8C3] dark:border-white/10 bg-[#EFE8D6]/70 dark:bg-white/5 px-2.5 py-1 text-xs font-medium text-[#525E4C] dark:text-[#D4CEBC]">
            {question.topic}
          </span>
        </div>

        {canRegenerate && (
          <button
            type="button"
            disabled={isRegenerating}
            onClick={onRegenerate}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#E0D8C3] dark:border-white/10 px-3 py-1.5 text-xs font-medium text-[#525E4C] dark:text-[#D4CEBC] hover:border-lime-500/40 hover:text-lime-600 dark:hover:text-lime-300 disabled:opacity-50 transition-colors"
            title="Replace this question using Gemini AI"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${isRegenerating ? "animate-spin" : ""}`}
            />
            <span>{isRegenerating ? "Regenerating..." : "Regenerate Question"}</span>
          </button>
        )}
      </div>

      <h2 className="text-lg sm:text-xl font-semibold leading-snug text-[#182215] dark:text-white">
        {question.question}
      </h2>

      <div className="space-y-3" role="radiogroup" aria-label={`Question ${index + 1} options`}>
        {question.options.map((optionText, optIdx) => {
          const isSelected = selectedOption === optIdx;
          return (
            <button
              key={optIdx}
              type="button"
              role="radio"
              aria-checked={isSelected}
              onClick={() => onSelectOption(optIdx)}
              className={`group flex w-full items-center justify-between gap-3 rounded-xl border p-4 text-left transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-lime-500 ${
                isSelected
                  ? "border-lime-500 bg-lime-500/12 dark:bg-lime-500/15"
                  : "border-[#E0D8C3] dark:border-white/10 bg-white/60 dark:bg-white/[0.03] hover:border-lime-400/50 hover:bg-[#EFE8D6]/80 dark:hover:bg-white/[0.06]"
              }`}
            >
              <div className="flex items-start gap-3.5 min-w-0">
                <span
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-bold transition-colors ${
                    isSelected
                      ? "bg-lime-600 text-white"
                      : "bg-[#E7DEC7]/80 dark:bg-white/10 text-[#384632] dark:text-[#D4CEBC] group-hover:bg-lime-500/20"
                  }`}
                >
                  {OPTION_LETTERS[optIdx]}
                </span>
                <span className="text-sm sm:text-[15px] leading-relaxed text-[#263322] dark:text-[#F5F0E1] pt-0.5">
                  {optionText}
                </span>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <span className="hidden sm:inline text-[11px] font-mono text-[#7E8778]">
                  [{optIdx + 1}]
                </span>
                {isSelected && (
                  <CheckCircle2 className="h-5 w-5 text-lime-500 dark:text-lime-400" />
                )}
              </div>
            </button>
          );
        })}
      </div>
    </motion.div>
  );
}
