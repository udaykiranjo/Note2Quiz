import { useState } from "react";
import {
  Sun,
  Moon,
  ShieldCheck,
  Server,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  Info,
} from "lucide-react";
import type {
  Difficulty,
  HealthStatus,
  QuestionCountOption,
  UserPreferences,
} from "../types/quiz";
import { GlassCard } from "../components/ui/Primitives";
import { fetchHealth } from "../services/api";
import { isClientGeminiConfigured } from "../services/clientGemini";
import { isFirebaseConfigured } from "../services/firebase";
import { useToast } from "../hooks/useToast";

interface SettingsPageProps {
  theme: "dark" | "light";
  onToggleTheme: () => void;
  preferences: UserPreferences;
  onUpdatePreferences: (next: Partial<UserPreferences>) => void;
  health: HealthStatus | null;
  onHealthUpdate: (next: HealthStatus) => void;
}

export function SettingsPage({
  theme,
  onToggleTheme,
  preferences,
  onUpdatePreferences,
  health,
  onHealthUpdate,
}: SettingsPageProps) {
  const { pushToast } = useToast();
  const [isVerifying, setIsVerifying] = useState(false);

  const handleVerifyAi = async () => {
    setIsVerifying(true);
    try {
      const result = await fetchHealth(true);
      onHealthUpdate(result);
      pushToast({
        type: result.verified ? "success" : "warning",
        title: result.verified ? "Gemini API Connected" : "Gemini Not Verified",
        description: result.message,
      });
    } catch (err) {
      pushToast({
        type: "error",
        title: "Backend Unreachable",
        description:
          err instanceof Error
            ? err.message
            : "Could not reach backend health endpoint.",
      });
    } finally {
      setIsVerifying(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#182215] dark:text-white">
          Settings
        </h1>
        <p className="mt-1 text-sm text-[#687361] dark:text-[#969180]">
          Customize appearance, default quiz settings, and inspect backend AI configuration.
        </p>
      </div>

      {/* Appearance & Quiz Defaults */}
      <GlassCard className="p-6 space-y-5">
        <h2 className="text-base font-semibold text-[#182215] dark:text-white">
          Appearance & Preferences
        </h2>

        <div className="flex items-center justify-between gap-4 border-b border-[#E0D8C3] dark:border-white/10 pb-4">
          <div>
            <p className="text-sm font-medium text-[#182215] dark:text-white">
              Interface Theme
            </p>
            <p className="text-xs text-[#687361] dark:text-[#969180]">
              Switch between deep navy dark mode and clean academic light mode.
            </p>
          </div>
          <button
            type="button"
            onClick={onToggleTheme}
            className="inline-flex items-center gap-2 rounded-xl border border-[#E0D8C3] dark:border-white/10 bg-[#EFE8D6]/80 dark:bg-white/5 px-4 py-2 text-xs font-semibold text-[#263322] dark:text-white hover:border-lime-500/40"
          >
            {theme === "dark" ? (
              <>
                <Moon className="h-4 w-4 text-lime-400" />
                <span>Dark Mode</span>
              </>
            ) : (
              <>
                <Sun className="h-4 w-4 text-amber-500" />
                <span>Light Mode</span>
              </>
            )}
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label
              htmlFor="default-count"
              className="block text-xs font-semibold uppercase tracking-wider text-[#687361] dark:text-[#969180]"
            >
              Default Question Count
            </label>
            <select
              id="default-count"
              value={preferences.defaultQuestionCount}
              onChange={(e) =>
                onUpdatePreferences({
                  defaultQuestionCount: Number(e.target.value) as QuestionCountOption,
                })
              }
              className="w-full rounded-xl border border-[#E0D8C3] dark:border-white/10 bg-[#FFFDF8] dark:bg-[#10170E] px-3.5 py-2.5 text-sm text-[#182215] dark:text-white"
            >
              {[3, 5, 8, 10, 15, 20].map((c) => (
                <option key={c} value={c}>
                  {c} Questions
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="default-difficulty"
              className="block text-xs font-semibold uppercase tracking-wider text-[#687361] dark:text-[#969180]"
            >
              Default Difficulty
            </label>
            <select
              id="default-difficulty"
              value={preferences.defaultDifficulty}
              onChange={(e) =>
                onUpdatePreferences({
                  defaultDifficulty: e.target.value as Difficulty,
                })
              }
              className="w-full rounded-xl border border-[#E0D8C3] dark:border-white/10 bg-[#FFFDF8] dark:bg-[#10170E] px-3.5 py-2.5 text-sm text-[#182215] dark:text-white"
            >
              {(["Easy", "Medium", "Hard"] as Difficulty[]).map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>
        </div>
      </GlassCard>

      {/* AI Configuration Status */}
      <GlassCard className="p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Server className="h-5 w-5 text-lime-500" />
            <div>
              <h2 className="text-base font-semibold text-[#182215] dark:text-white">
                AI Configuration Status
              </h2>
              <p className="text-xs text-[#687361] dark:text-[#969180]">
                Checked securely via the Express backend (/api/health).
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={isVerifying}
            onClick={handleVerifyAi}
            className="inline-flex items-center gap-1.5 rounded-xl border border-lime-500/30 bg-lime-500/10 px-3.5 py-2 text-xs font-semibold text-lime-700 dark:text-lime-300 hover:bg-lime-500/20 disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isVerifying ? "animate-spin" : ""}`} />
            <span>{isVerifying ? "Verifying..." : "Test Gemini Connection"}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="rounded-xl border border-[#E0D8C3] dark:border-white/10 bg-[#EFE8D6]/70 dark:bg-white/[0.03] p-3.5">
            <p className="text-[11px] uppercase tracking-wider text-[#687361] dark:text-[#969180]">
              Backend Key Status
            </p>
            <p className="mt-1 flex items-center gap-1.5 text-sm font-semibold text-[#182215] dark:text-white">
              {health?.aiConfigured ? (
                <>
                  <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                  <span>Configured</span>
                </>
              ) : (
                <>
                  <AlertTriangle className="h-4 w-4 text-amber-500" />
                  <span>Missing (Demo Ready)</span>
                </>
              )}
            </p>
          </div>

          <div className="rounded-xl border border-[#E0D8C3] dark:border-white/10 bg-[#EFE8D6]/70 dark:bg-white/[0.03] p-3.5">
            <p className="text-[11px] uppercase tracking-wider text-[#687361] dark:text-[#969180]">
              Configured Model
            </p>
            <p className="mt-1 text-sm font-mono font-semibold text-[#182215] dark:text-white truncate">
              {health?.model || "Server unreachable"}
            </p>
          </div>

          <div className="rounded-xl border border-[#E0D8C3] dark:border-white/10 bg-[#EFE8D6]/70 dark:bg-white/[0.03] p-3.5">
            <p className="text-[11px] uppercase tracking-wider text-[#687361] dark:text-[#969180]">
              Live Verification
            </p>
            <p className="mt-1 text-sm font-semibold text-[#182215] dark:text-white">
              {health?.verified === true
                ? "Verified OK"
                : health?.verified === false
                ? "Failed / Unverified"
                : "Not tested yet"}
            </p>
          </div>
        </div>

        {health?.message && (
          <p className="text-xs text-[#525E4C] dark:text-[#D4CEBC]">{health.message}</p>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-[#E0D8C3] dark:border-white/10">
          <div className="rounded-xl border border-[#E0D8C3] dark:border-white/10 bg-[#EFE8D6]/50 dark:bg-white/[0.02] p-3">
            <p className="text-[11px] uppercase tracking-wider text-[#687361] dark:text-[#969180]">
              Client SPA Gemini (VITE_GEMINI_API_KEY)
            </p>
            <p className="mt-1 text-xs font-semibold text-[#182215] dark:text-white">
              {isClientGeminiConfigured()
                ? "Configured (Firebase Hosting SPA ready)"
                : "Not set (uses Express backend or Sample Mode)"}
            </p>
          </div>
          <div className="rounded-xl border border-[#E0D8C3] dark:border-white/10 bg-[#EFE8D6]/50 dark:bg-white/[0.02] p-3">
            <p className="text-[11px] uppercase tracking-wider text-[#687361] dark:text-[#969180]">
              Firebase Cloud Firestore (quiz_history)
            </p>
            <p className="mt-1 text-xs font-semibold text-[#182215] dark:text-white">
              {isFirebaseConfigured()
                ? "Connected (auto-saving completed quizzes)"
                : "Not configured (LocalStorage history active)"}
            </p>
          </div>
        </div>
      </GlassCard>

      {/* Security & App Info */}
      <GlassCard className="p-6 space-y-3">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-5 w-5 text-emerald-500" />
          <h2 className="text-base font-semibold text-[#182215] dark:text-white">
            Security & Application Architecture
          </h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-[#525E4C] dark:text-[#D4CEBC] leading-relaxed">
          <div className="rounded-xl border border-[#E0D8C3] dark:border-white/10 p-3.5 space-y-1">
            <p className="font-semibold text-[#182215] dark:text-white flex items-center gap-1.5">
              <Info className="h-3.5 w-3.5 text-lime-500" />
              Backend-Only API Key
            </p>
            <p>
              GEMINI_API_KEY lives exclusively inside server/.env and is never bundled into Vite client JavaScript or exposed in browser requests.
            </p>
          </div>
          <div className="rounded-xl border border-[#E0D8C3] dark:border-white/10 p-3.5 space-y-1">
            <p className="font-semibold text-[#182215] dark:text-white flex items-center gap-1.5">
              <Info className="h-3.5 w-3.5 text-lime-500" />
              Zod Validation & Deterministic Grading
            </p>
            <p>
              All Gemini JSON responses are schema-validated with Zod, deduplicated, and graded deterministically using verified answer keys.
            </p>
          </div>
        </div>
      </GlassCard>
    </div>
  );
}
