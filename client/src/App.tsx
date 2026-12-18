import { useCallback, useEffect, useState } from "react";
import type {
  AppPage,
  CoachPlan,
  CoverageInfo,
  Difficulty,
  HealthStatus,
  QuestionCountOption,
  QuizAttempt,
  QuizSession,
  RecentDocRecord,
  UploadedDoc,
  UserPreferences,
} from "./types/quiz";
import { useTheme } from "./hooks/useTheme";
import { useLocalStorage } from "./hooks/useLocalStorage";
import { ToastProvider, useToast } from "./hooks/useToast";
import { AppLayout } from "./components/layout/AppLayout";
import { ToastContainer } from "./components/layout/ToastContainer";
import { DashboardPage } from "./pages/DashboardPage";
import { CreateQuizPage } from "./pages/CreateQuizPage";
import { QuizWorkspacePage } from "./pages/QuizWorkspacePage";
import { ResultsPage } from "./pages/ResultsPage";
import { HistoryPage } from "./pages/HistoryPage";
import { SettingsPage } from "./pages/SettingsPage";
import {
  combineDocumentTexts,
  processUploadedFiles,
} from "./services/documentProcessor";
import {
  fetchHealth,
  generateQuizApi,
  regenerateQuestionApi,
} from "./services/api";
import {
  generateQuizWithClientGemini,
  getClientGeminiModel,
  isClientGeminiConfigured,
} from "./services/clientGemini";
import { isFirebaseConfigured, saveQuizResult } from "./services/firebase";
import {
  generateDemoQuiz,
  SAMPLE_CN_SYLLABUS,
  SAMPLE_HTTP_NOTES,
} from "./services/demoData";
import { gradeQuizSession } from "./utils/grading";
import { extractUnitSectionText } from "./utils/syllabusParser";
import { createId } from "./utils/formatters";

const DEFAULT_PREFS: UserPreferences = {
  theme: "light",
  defaultQuestionCount: 5,
  defaultDifficulty: "Medium",
};

function AppContent() {
  const { theme, setTheme, toggleTheme } = useTheme();
  const { pushToast } = useToast();

  const [preferences, setPreferences] = useLocalStorage<UserPreferences>(
    "note2quiz_prefs",
    DEFAULT_PREFS
  );
  const [attempts, setAttempts] = useLocalStorage<QuizAttempt[]>(
    "note2quiz_history",
    []
  );
  const [recentDocs, setRecentDocs] = useLocalStorage<RecentDocRecord[]>(
    "note2quiz_recent_docs",
    []
  );

  const [activePage, setActivePage] = useState<AppPage>("dashboard");
  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [demoModeForced, setDemoModeForced] = useState(false);

  // Document & creation state
  const [docs, setDocs] = useState<UploadedDoc[]>([]);
  const [combinedText, setCombinedText] = useState("");
  const [isExtracting, setIsExtracting] = useState(false);
  const [questionCount, setQuestionCount] = useState<QuestionCountOption>(
    preferences.defaultQuestionCount
  );
  const [difficulty, setDifficulty] = useState<Difficulty>(
    preferences.defaultDifficulty
  );
  const [focusTopic, setFocusTopic] = useState("");
  const [selectedUnit, setSelectedUnit] = useState("ALL");
  const [isGenerating, setIsGenerating] = useState(false);
  const [generationError, setGenerationError] = useState<string | null>(null);

  // Active quiz & result state
  const [activeSession, setActiveSession] = useState<QuizSession | null>(null);
  const [userAnswers, setUserAnswers] = useState<Record<number, number>>({});
  const [regeneratingIndex, setRegeneratingIndex] = useState<number | null>(null);
  const [latestAttempt, setLatestAttempt] = useState<QuizAttempt | null>(
    attempts[0] ?? null
  );

  useEffect(() => {
    fetchHealth(false)
      .then((res) => setHealth(res))
      .catch(() => {
        const clientAi = isClientGeminiConfigured();
        setHealth({
          status: clientAi ? "client-spa" : "offline",
          aiConfigured: clientAi,
          model: clientAi ? getClientGeminiModel() : "offline",
          mode: clientAi ? "live" : "demo-only",
          message: clientAi
            ? "Using VITE_GEMINI_API_KEY in standalone SPA mode."
            : "Backend server unreachable. Sample Mode works offline.",
        });
      });
  }, []);

  const isLiveMode =
    !demoModeForced && (Boolean(health?.aiConfigured) || isClientGeminiConfigured());

  const saveDocsToRecents = useCallback(
    (newDocs: UploadedDoc[]) => {
      const valid = newDocs.filter((d) => d.status !== "error" && d.text.trim().length > 0);
      if (valid.length === 0) return;

      setRecentDocs((prev) => {
        const records: RecentDocRecord[] = valid.map((d) => ({
          id: d.id,
          name: d.name,
          size: d.size,
          fileType: d.fileType,
          pageCount: d.pageCount,
          charCount: d.charCount,
          uploadedAt: d.uploadedAt,
          previewSnippet: d.text.slice(0, 140),
          cachedText: d.text.length <= 60000 ? d.text : undefined,
        }));
        const merged = [...records, ...prev];
        const deduped: RecentDocRecord[] = [];
        const seen = new Set<string>();
        for (const r of merged) {
          if (!seen.has(r.name)) {
            seen.add(r.name);
            deduped.push(r);
          }
          if (deduped.length >= 6) break;
        }
        return deduped;
      });
    },
    [setRecentDocs]
  );

  const handleFilesSelected = useCallback(
    async (files: File[], jumpToCreate = false) => {
      setIsExtracting(true);
      setGenerationError(null);
      try {
        const processed = await processUploadedFiles(files, docs);
        const nextDocs = [...docs, ...processed];
        setDocs(nextDocs);
        setCombinedText(combineDocumentTexts(nextDocs));
        saveDocsToRecents(processed);

        const errorCount = processed.filter((d) => d.status === "error").length;
        const warnCount = processed.filter((d) => d.status === "warning").length;
        const okCount = processed.filter((d) => d.status === "success").length;

        if (okCount > 0) {
          pushToast({
            type: "success",
            title: `Extracted ${okCount} ${okCount === 1 ? "file" : "files"}`,
            description: "Review or edit your study text before generating.",
          });
        }
        if (warnCount > 0) {
          pushToast({
            type: "warning",
            title: "Document warning",
            description:
              processed.find((d) => d.status === "warning")?.error ||
              "Some files had little or no extractable text.",
          });
        }
        if (errorCount > 0) {
          pushToast({
            type: "error",
            title: `${errorCount} ${errorCount === 1 ? "file" : "files"} failed`,
            description:
              processed.find((d) => d.status === "error")?.error ||
              "Check file format or size limits.",
          });
        }

        if (jumpToCreate) {
          setActivePage("create");
        }
      } finally {
        setIsExtracting(false);
      }
    },
    [docs, pushToast, saveDocsToRecents]
  );

  const handleRemoveDoc = useCallback(
    (id: string) => {
      const nextDocs = docs.filter((d) => d.id !== id);
      setDocs(nextDocs);
      setCombinedText(combineDocumentTexts(nextDocs));
    },
    [docs]
  );

  const handleReplaceDoc = useCallback(
    async (id: string, file: File) => {
      setIsExtracting(true);
      try {
        const others = docs.filter((d) => d.id !== id);
        const processed = await processUploadedFiles([file], others);
        const nextDocs = docs.map((d) => (d.id === id ? processed[0] : d));
        setDocs(nextDocs);
        setCombinedText(combineDocumentTexts(nextDocs));
        saveDocsToRecents(processed);
      } finally {
        setIsExtracting(false);
      }
    },
    [docs, saveDocsToRecents]
  );

  const handleClearAllDocs = useCallback(() => {
    setDocs([]);
    setCombinedText("");
    setSelectedUnit("ALL");
    setFocusTopic("");
    setGenerationError(null);
  }, []);

  const handleLoadSampleHttp = useCallback(() => {
    const sampleDoc: UploadedDoc = {
      id: createId("sample"),
      name: "http-fundamentals-sample.md",
      size: SAMPLE_HTTP_NOTES.length,
      fileType: "md",
      pageCount: 2,
      charCount: SAMPLE_HTTP_NOTES.length,
      status: "success",
      text: SAMPLE_HTTP_NOTES,
      uploadedAt: new Date().toISOString(),
    };
    setDocs([sampleDoc]);
    setCombinedText(SAMPLE_HTTP_NOTES);
    setSelectedUnit("ALL");
    setFocusTopic("HTTP Fundamentals");
    setGenerationError(null);
    pushToast({
      type: "info",
      title: "Loaded HTTP Fundamentals Sample",
      description: "Ready for Live AI or Demo Mode quiz generation.",
    });
  }, [pushToast]);

  const handleLoadSampleSyllabus = useCallback(() => {
    const sampleDoc: UploadedDoc = {
      id: createId("sample"),
      name: "computer-networks-5-unit-syllabus.md",
      size: SAMPLE_CN_SYLLABUS.length,
      fileType: "md",
      pageCount: 5,
      charCount: SAMPLE_CN_SYLLABUS.length,
      status: "success",
      text: SAMPLE_CN_SYLLABUS,
      uploadedAt: new Date().toISOString(),
    };
    setDocs([sampleDoc]);
    setCombinedText(SAMPLE_CN_SYLLABUS);
    setSelectedUnit("ALL");
    setFocusTopic("Computer Networks & Cybersecurity");
    setGenerationError(null);
    pushToast({
      type: "info",
      title: "Loaded 5-Unit Computer Networks Syllabus",
      description: "Try generating across all units or pick a specific unit.",
    });
  }, [pushToast]);

  const handleLoadRecentDoc = useCallback(
    (rec: RecentDocRecord) => {
      if (!rec.cachedText) {
        pushToast({
          type: "warning",
          title: "File too large for LocalStorage cache",
          description: `Please re-upload ${rec.name} to use its full text.`,
        });
        setActivePage("create");
        return;
      }
      const restored: UploadedDoc = {
        id: createId("doc"),
        name: rec.name,
        size: rec.size,
        fileType: rec.fileType,
        pageCount: rec.pageCount,
        charCount: rec.charCount,
        status: "success",
        text: rec.cachedText,
        uploadedAt: rec.uploadedAt,
      };
      setDocs([restored]);
      setCombinedText(rec.cachedText);
      setActivePage("create");
      pushToast({
        type: "success",
        title: `Loaded ${rec.name}`,
      });
    },
    [pushToast]
  );

  const handleGenerateQuiz = useCallback(
    async (forceDemo = false) => {
      if (combinedText.trim().length < 50) {
        pushToast({
          type: "warning",
          title: "Insufficient study content",
          description: "Upload notes or load a sample syllabus first (min 50 chars).",
        });
        return;
      }

      setIsGenerating(true);
      setGenerationError(null);

      const useDemo = forceDemo || !isLiveMode;
      const sourceFiles =
        docs.filter((d) => d.status !== "error").map((d) => d.name);
      const effectiveNotes =
        selectedUnit !== "ALL"
          ? extractUnitSectionText(combinedText, selectedUnit)
          : combinedText;

      try {
        if (useDemo) {
          const demoSession = generateDemoQuiz({
            notes: effectiveNotes,
            count: questionCount,
            difficulty,
            focusTopic,
            selectedUnit: selectedUnit === "ALL" ? "" : selectedUnit,
            sourceFiles,
          });
          setActiveSession(demoSession);
          setUserAnswers({});
          setActivePage("workspace");
          pushToast({
            type: "info",
            title: "Demo Quiz Ready",
            description: `Loaded ${demoSession.questions.length} clearly labelled sample questions.`,
          });
          return;
        }

        const apiRes = health?.aiConfigured
          ? await generateQuizApi({
              notes: effectiveNotes,
              count: questionCount,
              difficulty,
              focusTopic,
              selectedUnit: selectedUnit === "ALL" ? "" : selectedUnit,
            })
          : await generateQuizWithClientGemini({
              notes: effectiveNotes,
              count: questionCount,
              difficulty,
              focusTopic,
              selectedUnit: selectedUnit === "ALL" ? "" : selectedUnit,
            });

        const liveSession: QuizSession = {
          id: createId("quiz"),
          title: apiRes.topic,
          topic: apiRes.topic,
          sourceFiles: sourceFiles.length > 0 ? sourceFiles : ["Pasted Study Notes"],
          difficulty,
          mode: "live",
          model: apiRes.model,
          createdAt: new Date().toISOString(),
          questions: apiRes.questions,
          notesContext: effectiveNotes,
          coverage:
            "coverage" in apiRes ? (apiRes.coverage as CoverageInfo) : undefined,
        };

        setActiveSession(liveSession);
        setUserAnswers({});
        setActivePage("workspace");
        pushToast({
          type: "success",
          title: "Gemini AI Quiz Generated",
          description: `Validated ${liveSession.questions.length} questions from your notes.`,
        });
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "Failed to generate quiz.";
        setGenerationError(message);
        pushToast({
          type: "error",
          title: "Quiz generation failed",
          description: message,
        });
      } finally {
        setIsGenerating(false);
      }
    },
    [
      combinedText,
      difficulty,
      docs,
      focusTopic,
      health?.aiConfigured,
      isLiveMode,
      pushToast,
      questionCount,
      selectedUnit,
    ]
  );

  const handleSelectAnswer = useCallback(
    (questionIndex: number, optionIndex: number) => {
      setUserAnswers((prev) => ({ ...prev, [questionIndex]: optionIndex }));
    },
    []
  );

  const handleRegenerateQuestion = useCallback(
    async (questionIndex: number) => {
      if (!activeSession || activeSession.mode !== "live" || !activeSession.notesContext) {
        return;
      }
      setRegeneratingIndex(questionIndex);
      try {
        const target = activeSession.questions[questionIndex];
        const replacement = await regenerateQuestionApi({
          notes: activeSession.notesContext,
          difficulty: activeSession.difficulty,
          focusTopic: activeSession.topic,
          targetTopic: target?.topic,
          existingQuestions: activeSession.questions.map((q) => q.question),
        });

        setActiveSession((prev) => {
          if (!prev) return prev;
          const nextQuestions = [...prev.questions];
          nextQuestions[questionIndex] = replacement;
          return { ...prev, questions: nextQuestions };
        });

        setUserAnswers((prev) => {
          const copy = { ...prev };
          delete copy[questionIndex];
          return copy;
        });

        pushToast({
          type: "success",
          title: `Question ${questionIndex + 1} regenerated`,
        });
      } catch (err) {
        pushToast({
          type: "error",
          title: "Regeneration failed",
          description: err instanceof Error ? err.message : "Try again in a moment.",
        });
      } finally {
        setRegeneratingIndex(null);
      }
    },
    [activeSession, pushToast]
  );

  const handleSubmitQuiz = useCallback(
    (elapsedSeconds: number) => {
      if (!activeSession) return;
      const attempt = gradeQuizSession(activeSession, userAnswers, elapsedSeconds);
      setAttempts((prev) => [attempt, ...prev]);
      setLatestAttempt(attempt);
      setActiveSession(null);
      setActivePage("results");
      pushToast({
        type: "success",
        title: `Quiz Graded: ${attempt.percentage}%`,
        description: `${attempt.correctCount} of ${attempt.totalQuestions} correct.`,
      });

      if (isFirebaseConfigured()) {
        saveQuizResult(attempt).then((res) => {
          if (res.saved) {
            pushToast({
              type: "info",
              title: "Saved to Cloud Firestore",
              description: "Attempt synced to quiz_history collection.",
            });
          }
        });
      }
    },
    [activeSession, pushToast, setAttempts, userAnswers]
  );

  const handleRetakeQuiz = useCallback((attempt: QuizAttempt) => {
    const retakeSession: QuizSession = {
      id: createId("retake"),
      title: attempt.title,
      topic: attempt.topic,
      sourceFiles: attempt.sourceFiles,
      difficulty: attempt.difficulty,
      mode: attempt.mode,
      model: attempt.model,
      createdAt: new Date().toISOString(),
      questions: attempt.questions,
    };
    setActiveSession(retakeSession);
    setUserAnswers({});
    setActivePage("workspace");
  }, []);

  const handleSaveCoachPlan = useCallback(
    (attemptId: string, plan: CoachPlan) => {
      setAttempts((prev) =>
        prev.map((a) => (a.id === attemptId ? { ...a, coachPlan: plan } : a))
      );
      setLatestAttempt((prev) =>
        prev && prev.id === attemptId ? { ...prev, coachPlan: plan } : prev
      );
    },
    [setAttempts]
  );

  const handleUpdatePreferences = useCallback(
    (next: Partial<UserPreferences>) => {
      setPreferences((prev) => ({ ...prev, ...next }));
      if (next.defaultQuestionCount) setQuestionCount(next.defaultQuestionCount);
      if (next.defaultDifficulty) setDifficulty(next.defaultDifficulty);
      if (next.theme) setTheme(next.theme);
    },
    [setPreferences, setTheme]
  );

  return (
    <AppLayout
      activePage={activePage}
      onNavigate={setActivePage}
      hasActiveQuiz={Boolean(activeSession)}
      hasLatestResult={Boolean(latestAttempt)}
      theme={theme}
      onToggleTheme={toggleTheme}
      health={health}
      demoModeForced={demoModeForced}
      onToggleDemoMode={() => {
        setDemoModeForced((prev) => {
          const next = !prev;
          pushToast({
            type: "info",
            title: next
              ? "Switched to Demo Mode"
              : health?.aiConfigured
              ? "Switched to Live Gemini AI"
              : "Live AI key not configured — Demo Mode stays active",
          });
          return next;
        });
      }}
    >
      {activePage === "dashboard" && (
        <DashboardPage
          attempts={attempts}
          recentDocs={recentDocs}
          docs={docs}
          isExtracting={isExtracting}
          onQuickUpload={(files) => handleFilesSelected(files, true)}
          onRemoveDoc={handleRemoveDoc}
          onReplaceDoc={handleReplaceDoc}
          onNavigate={setActivePage}
          onViewAttempt={(attempt) => {
            setLatestAttempt(attempt);
            setActivePage("results");
          }}
          onLoadRecentDoc={handleLoadRecentDoc}
        />
      )}

      {activePage === "create" && (
        <CreateQuizPage
          docs={docs}
          combinedText={combinedText}
          onChangeCombinedText={setCombinedText}
          isExtracting={isExtracting}
          onFilesSelected={(files) => handleFilesSelected(files, false)}
          onRemoveDoc={handleRemoveDoc}
          onReplaceDoc={handleReplaceDoc}
          onClearAllDocs={handleClearAllDocs}
          onLoadSampleHttp={handleLoadSampleHttp}
          onLoadSampleSyllabus={handleLoadSampleSyllabus}
          questionCount={questionCount}
          onChangeQuestionCount={setQuestionCount}
          difficulty={difficulty}
          onChangeDifficulty={setDifficulty}
          focusTopic={focusTopic}
          onChangeFocusTopic={setFocusTopic}
          selectedUnit={selectedUnit}
          onChangeSelectedUnit={setSelectedUnit}
          isLiveMode={isLiveMode}
          health={health}
          isGenerating={isGenerating}
          generationError={generationError}
          onGenerateQuiz={handleGenerateQuiz}
          attempts={attempts}
        />
      )}

      {activePage === "workspace" && activeSession && (
        <QuizWorkspacePage
          session={activeSession}
          userAnswers={userAnswers}
          onSelectAnswer={handleSelectAnswer}
          onRegenerateQuestion={handleRegenerateQuestion}
          regeneratingIndex={regeneratingIndex}
          onSubmitQuiz={handleSubmitQuiz}
        />
      )}

      {activePage === "results" && latestAttempt && (
        <ResultsPage
          attempt={latestAttempt}
          isLiveAvailable={Boolean(health?.aiConfigured) && !demoModeForced}
          onSaveCoachPlan={handleSaveCoachPlan}
          onRetakeQuiz={handleRetakeQuiz}
          onCreateAnother={() => setActivePage("create")}
        />
      )}

      {activePage === "history" && (
        <HistoryPage
          attempts={attempts}
          onViewAttempt={(attempt) => {
            setLatestAttempt(attempt);
            setActivePage("results");
          }}
          onRetakeQuiz={handleRetakeQuiz}
          onDeleteAttempt={(id) => {
            setAttempts((prev) => prev.filter((a) => a.id !== id));
            if (latestAttempt?.id === id) setLatestAttempt(null);
            pushToast({ type: "info", title: "Quiz attempt deleted" });
          }}
          onClearAll={() => {
            setAttempts([]);
            setLatestAttempt(null);
            pushToast({ type: "info", title: "Quiz history cleared" });
          }}
          onStartNewQuiz={() => setActivePage("create")}
        />
      )}

      {activePage === "settings" && (
        <SettingsPage
          theme={theme}
          onToggleTheme={toggleTheme}
          preferences={preferences}
          onUpdatePreferences={handleUpdatePreferences}
          health={health}
          onHealthUpdate={setHealth}
        />
      )}

      <ToastContainer />
    </AppLayout>
  );
}

export default function App() {
  return (
    <ToastProvider>
      <AppContent />
    </ToastProvider>
  );
}
