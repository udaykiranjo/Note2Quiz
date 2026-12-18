import { useMemo, useState } from "react";
import {
  Sparkles,
  FlaskConical,
  BookOpen,
  Layers,
  Wand2,
  AlertCircle,
  Trash2,
  CheckCircle2,
} from "lucide-react";
import type {
  Difficulty,
  HealthStatus,
  QuestionCountOption,
  QuizAttempt,
  SummaryGuide,
  UploadedDoc,
} from "../types/quiz";
import {
  GlassCard,
  ModeBadge,
  QuizSkeletonLoader,
} from "../components/ui/Primitives";
import { DropzoneUploader } from "../components/quiz/DropzoneUploader";
import {
  computeAdaptiveDifficulty,
  detectUnitsFromText,
  extractUnitSectionText,
} from "../utils/syllabusParser";
import { summarizeNotesApi } from "../services/api";
import { useToast } from "../hooks/useToast";

const QUESTION_COUNTS: QuestionCountOption[] = [3, 5, 8, 10, 15, 20];
const DIFFICULTIES: Difficulty[] = ["Easy", "Medium", "Hard"];

interface CreateQuizPageProps {
  docs: UploadedDoc[];
  combinedText: string;
  onChangeCombinedText: (text: string) => void;
  isExtracting: boolean;
  onFilesSelected: (files: File[]) => void;
  onRemoveDoc: (id: string) => void;
  onReplaceDoc: (id: string, file: File) => void;
  onClearAllDocs: () => void;
  onLoadSampleHttp: () => void;
  onLoadSampleSyllabus: () => void;
  questionCount: QuestionCountOption;
  onChangeQuestionCount: (c: QuestionCountOption) => void;
  difficulty: Difficulty;
  onChangeDifficulty: (d: Difficulty) => void;
  focusTopic: string;
  onChangeFocusTopic: (val: string) => void;
  selectedUnit: string;
  onChangeSelectedUnit: (val: string) => void;
  isLiveMode: boolean;
  health: HealthStatus | null;
  isGenerating: boolean;
  generationError: string | null;
  onGenerateQuiz: (forceDemo?: boolean) => void;
  attempts: QuizAttempt[];
}

export function CreateQuizPage({
  docs,
  combinedText,
  onChangeCombinedText,
  isExtracting,
  onFilesSelected,
  onRemoveDoc,
  onReplaceDoc,
  onClearAllDocs,
  onLoadSampleHttp,
  onLoadSampleSyllabus,
  questionCount,
  onChangeQuestionCount,
  difficulty,
  onChangeDifficulty,
  focusTopic,
  onChangeFocusTopic,
  selectedUnit,
  onChangeSelectedUnit,
  isLiveMode,
  health,
  isGenerating,
  generationError,
  onGenerateQuiz,
  attempts,
}: CreateQuizPageProps) {
  const { pushToast } = useToast();
  const [isSummarizing, setIsSummarizing] = useState(false);
  const [summaryGuide, setSummaryGuide] = useState<SummaryGuide | null>(null);

  const detectedUnits = useMemo(
    () => detectUnitsFromText(combinedText),
    [combinedText]
  );

  const adaptive = useMemo(
    () => computeAdaptiveDifficulty(attempts),
    [attempts]
  );

  const charCount = combinedText.trim().length;
  const wordCount = combinedText.trim()
    ? combinedText.trim().split(/\s+/).length
    : 0;

  const canGenerate = charCount >= 50 && !isGenerating && !isExtracting;

  const handleAiSummarize = async () => {
    if (!isLiveMode) {
      pushToast({
        type: "info",
        title: "Live Gemini AI required for AI Summaries",
        description:
          "Configure GEMINI_API_KEY on the backend or switch from Demo Mode to generate live AI topic summaries.",
      });
      return;
    }
    if (charCount < 50) {
      pushToast({
        type: "warning",
        title: "Not enough text to summarize",
        description: "Upload notes or load a sample syllabus first.",
      });
      return;
    }

    setIsSummarizing(true);
    try {
      const targetText =
        selectedUnit && selectedUnit !== "ALL"
          ? extractUnitSectionText(combinedText, selectedUnit)
          : combinedText;
      const summary = await summarizeNotesApi({
        notes: targetText,
        focusTopic: focusTopic || (selectedUnit !== "ALL" ? selectedUnit : ""),
      });
      setSummaryGuide(summary);
      pushToast({
        type: "success",
        title: "AI Study Guide Ready",
        description: `Extracted ${summary.detectedUnits.length} unit summaries with Gemini.`,
      });
    } catch (err) {
      pushToast({
        type: "error",
        title: "Summary failed",
        description: err instanceof Error ? err.message : "Could not summarize notes.",
      });
    } finally {
      setIsSummarizing(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#182215] dark:text-white">
            Create Study Quiz
          </h1>
          <p className="mt-1 text-sm text-[#687361] dark:text-[#969180]">
            Upload PDF, TXT, or Markdown notes, review extracted text, and configure your quiz.
          </p>
        </div>
        <ModeBadge
          mode={isLiveMode ? "live" : "demo"}
          model={isLiveMode ? health?.model : undefined}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Document Upload & Editable Text */}
        <div className="lg:col-span-7 space-y-6">
          <GlassCard className="p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-semibold text-[#182215] dark:text-white">
                1. Upload Academic Materials
              </h2>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={onLoadSampleHttp}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#E0D8C3] dark:border-white/10 bg-[#EFE8D6]/80 dark:bg-white/5 px-3 py-1.5 text-xs font-medium text-[#384632] dark:text-[#EAE4D3] hover:border-lime-500/40"
                >
                  <BookOpen className="h-3.5 w-3.5 text-lime-500" />
                  <span>Sample Notes (HTTP)</span>
                </button>
                <button
                  type="button"
                  onClick={onLoadSampleSyllabus}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#E0D8C3] dark:border-white/10 bg-[#EFE8D6]/80 dark:bg-white/5 px-3 py-1.5 text-xs font-medium text-[#384632] dark:text-[#EAE4D3] hover:border-lime-500/40"
                >
                  <Layers className="h-3.5 w-3.5 text-lime-500" />
                  <span>Sample Syllabus (5 Units)</span>
                </button>
              </div>
            </div>

            <DropzoneUploader
              docs={docs}
              isExtracting={isExtracting}
              onFilesSelected={onFilesSelected}
              onRemoveDoc={onRemoveDoc}
              onReplaceDoc={onReplaceDoc}
            />
          </GlassCard>

          {/* Editable Combined Extracted Text */}
          <GlassCard className="p-5 sm:p-6 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-semibold text-[#182215] dark:text-white">
                  2. Review & Edit Extracted Content
                </h2>
                <p className="text-xs text-[#687361] dark:text-[#969180]">
                  Large documents are chunked across all units automatically—never truncated.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span className="rounded-lg bg-slate-100 dark:bg-white/5 px-2.5 py-1 text-xs font-mono text-[#525E4C] dark:text-[#D4CEBC]">
                  {charCount.toLocaleString()} chars · {wordCount.toLocaleString()} words
                </span>
                {(charCount > 0 || docs.length > 0) && (
                  <button
                    type="button"
                    onClick={() => {
                      onClearAllDocs();
                      setSummaryGuide(null);
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-rose-500/20 px-2.5 py-1 text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-500/10"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Clear</span>
                  </button>
                )}
              </div>
            </div>

            <textarea
              value={combinedText}
              onChange={(e) => onChangeCombinedText(e.target.value)}
              rows={11}
              placeholder="Extracted text from your PDF, TXT, or Markdown files appears here. You can also paste lecture notes directly (minimum 50 characters)."
              className="w-full rounded-xl border border-[#E0D8C3] dark:border-white/10 bg-[#FFFDF8] dark:bg-[#0E150C] p-3.5 text-sm leading-relaxed text-[#263322] dark:text-[#F5F0E1] placeholder:text-[#7E8778] focus:border-lime-500 focus:outline-none focus:ring-2 focus:ring-lime-500/20 font-mono"
            />

            {/* Smart Syllabus Intelligence: Detected Units & AI Summary */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="text-xs text-[#687361] dark:text-[#969180]">
                {detectedUnits.length > 0
                  ? `Detected ${detectedUnits.length} units/sections in material`
                  : "Tip: Add headings like 'Unit 1: ...' to filter quizzes by unit"}
              </div>
              <button
                type="button"
                disabled={charCount < 50 || isSummarizing}
                onClick={handleAiSummarize}
                className="inline-flex items-center gap-1.5 rounded-xl border border-lime-600/30 bg-lime-500/15 px-3 py-1.5 text-xs font-semibold text-lime-800 dark:text-lime-300 hover:bg-lime-500/25 disabled:opacity-45 transition-colors"
              >
                <Wand2 className={`h-3.5 w-3.5 ${isSummarizing ? "animate-spin" : ""}`} />
                <span>
                  {isSummarizing ? "Summarizing..." : "Topic Summary"}
                </span>
              </button>
            </div>
          </GlassCard>

          {/* Optional AI Topic Summary Output */}
          {summaryGuide && (
            <GlassCard className="p-5 sm:p-6 space-y-4 border-lime-500/30">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-lime-500" />
                  <h3 className="text-sm font-bold text-[#182215] dark:text-white">
                    AI Syllabus Intelligence & Topic Summary
                  </h3>
                </div>
                {summaryGuide.model && (
                  <span className="text-[11px] font-mono text-[#7E8778]">
                    {summaryGuide.model}
                  </span>
                )}
              </div>
              <p className="text-sm text-[#384632] dark:text-[#EAE4D3] leading-relaxed">
                {summaryGuide.overview}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {summaryGuide.detectedUnits.map((unit, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl border border-[#E0D8C3] dark:border-white/10 bg-[#EFE8D6]/60 dark:bg-white/[0.03] p-3 space-y-1.5"
                  >
                    <p className="text-xs font-bold text-lime-600 dark:text-lime-300">
                      {unit.unitTitle}
                    </p>
                    <p className="text-xs text-[#525E4C] dark:text-[#D4CEBC]">
                      {unit.summary}
                    </p>
                    <div className="flex flex-wrap gap-1 pt-1">
                      {unit.keyTopics.map((topic) => (
                        <button
                          key={topic}
                          type="button"
                          onClick={() => onChangeFocusTopic(topic)}
                          className="rounded-md bg-lime-500/10 px-2 py-0.5 text-[10px] font-medium text-lime-700 dark:text-lime-300 hover:bg-lime-500/20"
                          title="Click to set as Focus Topic"
                        >
                          {topic}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
              {summaryGuide.keyTakeaways.length > 0 && (
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#687361] dark:text-[#969180] mb-1.5">
                    High-Yield Exam Takeaways
                  </p>
                  <ul className="space-y-1">
                    {summaryGuide.keyTakeaways.map((item, i) => (
                      <li
                        key={i}
                        className="flex items-start gap-2 text-xs text-[#384632] dark:text-[#D4CEBC]"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500 shrink-0 mt-0.5" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </GlassCard>
          )}
        </div>

        {/* Right: Quiz Configuration */}
        <div className="lg:col-span-5 space-y-6">
          <GlassCard className="p-5 sm:p-6 space-y-5 sticky top-22">
            <h2 className="text-base font-semibold text-[#182215] dark:text-white">
              3. Quiz Configuration
            </h2>

            {/* Unit Selector */}
            <div className="space-y-1.5">
              <label
                htmlFor="unit-select"
                className="block text-xs font-semibold uppercase tracking-wider text-[#687361] dark:text-[#969180]"
              >
                Syllabus Unit Coverage
              </label>
              <select
                id="unit-select"
                value={selectedUnit}
                onChange={(e) => onChangeSelectedUnit(e.target.value)}
                className="w-full rounded-xl border border-[#E0D8C3] dark:border-white/10 bg-[#FFFDF8] dark:bg-[#10170E] px-3.5 py-2.5 text-sm text-[#182215] dark:text-white focus:border-lime-500 focus:outline-none"
              >
                <option value="ALL">Entire Syllabus (All Units Covered)</option>
                {detectedUnits.map((u) => (
                  <option key={u.id} value={u.title}>
                    {u.title} ({u.charCount.toLocaleString()} chars)
                  </option>
                ))}
              </select>
            </div>

            {/* Focus Topic */}
            <div className="space-y-1.5">
              <label
                htmlFor="focus-topic"
                className="block text-xs font-semibold uppercase tracking-wider text-[#687361] dark:text-[#969180]"
              >
                Focus Topic (Optional)
              </label>
              <input
                id="focus-topic"
                type="text"
                value={focusTopic}
                onChange={(e) => onChangeFocusTopic(e.target.value)}
                placeholder="e.g., TCP Congestion Control, HTTP Caching"
                className="w-full rounded-xl border border-[#E0D8C3] dark:border-white/10 bg-[#FFFDF8] dark:bg-[#10170E] px-3.5 py-2.5 text-sm text-[#182215] dark:text-white placeholder:text-[#7E8778] focus:border-lime-500 focus:outline-none"
              />
            </div>

            {/* Question Count */}
            <div className="space-y-2">
              <span className="block text-xs font-semibold uppercase tracking-wider text-[#687361] dark:text-[#969180]">
                Question Count (MCQs)
              </span>
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                {QUESTION_COUNTS.map((count) => {
                  const active = questionCount === count;
                  return (
                    <button
                      key={count}
                      type="button"
                      onClick={() => onChangeQuestionCount(count)}
                      className={`rounded-xl border py-2 text-sm font-semibold transition-all ${
                        active
                          ? "border-lime-500 bg-lime-600 text-white shadow-sm"
                          : "border-[#E0D8C3] dark:border-white/10 bg-white/70 dark:bg-white/[0.03] text-[#384632] dark:text-[#EAE4D3] hover:border-lime-400/50"
                      }`}
                    >
                      {count}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Difficulty */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#687361] dark:text-[#969180]">
                  Difficulty
                </span>
                <span className="text-[11px] text-lime-600 dark:text-lime-400 font-medium">
                  Adaptive pick: {adaptive.recommended}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {DIFFICULTIES.map((level) => {
                  const active = difficulty === level;
                  return (
                    <button
                      key={level}
                      type="button"
                      onClick={() => onChangeDifficulty(level)}
                      className={`rounded-xl border py-2.5 text-sm font-semibold transition-all ${
                        active
                          ? "border-lime-500 bg-lime-600 text-white shadow-sm"
                          : "border-[#E0D8C3] dark:border-white/10 bg-white/70 dark:bg-white/[0.03] text-[#384632] dark:text-[#EAE4D3] hover:border-lime-400/50"
                      }`}
                    >
                      {level}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Question Type Indicator */}
            <div className="rounded-xl border border-[#E0D8C3] dark:border-white/10 bg-[#EFE8D6]/70 dark:bg-white/[0.03] px-3.5 py-2.5 flex items-center justify-between text-xs">
              <span className="text-[#687361] dark:text-[#969180]">Question Format</span>
              <span className="font-semibold text-[#263322] dark:text-[#F5F0E1]">
                Multiple Choice (4 Options · Single Answer)
              </span>
            </div>

            {/* Error Alert with Demo Mode Fallback */}
            {generationError && (
              <div className="rounded-xl border border-rose-500/35 bg-rose-500/10 p-3.5 space-y-2.5">
                <div className="flex items-start gap-2.5 text-rose-700 dark:text-rose-300">
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  <p className="text-xs leading-relaxed font-medium">
                    {generationError}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onGenerateQuiz(true)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-semibold text-[#121B0F] hover:bg-amber-400 transition-colors"
                >
                  <FlaskConical className="h-3.5 w-3.5" />
                  <span>Try Demo Mode Instead</span>
                </button>
              </div>
            )}

            {/* Generate CTA */}
            <button
              type="button"
              disabled={!canGenerate}
              onClick={() => onGenerateQuiz(false)}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-lime-600 px-5 py-3.5 text-sm font-semibold text-white hover:bg-lime-700 disabled:opacity-45 disabled:cursor-not-allowed transition-all"
            >
              {isLiveMode ? (
                <Sparkles className="h-4 w-4" />
              ) : (
                <FlaskConical className="h-4 w-4" />
              )}
              <span>
                {isGenerating
                  ? isLiveMode
                    ? "Creating questions..."
                    : "Preparing sample quiz..."
                  : isLiveMode
                  ? `Create ${questionCount}-Question Quiz`
                  : `Start ${questionCount}-Question Sample Quiz`}
              </span>
            </button>

            {charCount < 50 && (
              <p className="text-center text-xs text-[#687361] dark:text-[#969180]">
                Provide at least 50 characters of study material or click a Sample button above.
              </p>
            )}
          </GlassCard>

          {isGenerating && (
            <QuizSkeletonLoader
              message={
                isLiveMode
                  ? "Calling Gemini & validating JSON schema..."
                  : "Loading curated demo sample questions..."
              }
            />
          )}
        </div>
      </div>
    </div>
  );
}
