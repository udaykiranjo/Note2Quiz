import type { ReactNode } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Sparkles, FlaskConical, X, AlertTriangle } from "lucide-react";
import type { QuizMode } from "../../types/quiz";

export function GlassCard({
  children,
  className = "",
  hover = false,
}: {
  children: ReactNode;
  className?: string;
  hover?: boolean;
}) {
  return (
    <div
      className={`glass-card rounded-2xl ${
        hover ? "glass-card-hover" : ""
      } ${className}`}
    >
      {children}
    </div>
  );
}

export function AnimatedProgressBar({
  value,
  max = 100,
  className = "",
  barClassName = "bg-lime-600 dark:bg-lime-500",
}: {
  value: number;
  max?: number;
  className?: string;
  barClassName?: string;
}) {
  const pct = max > 0 ? Math.min(100, Math.max(0, (value / max) * 100)) : 0;
  return (
    <div
      className={`h-2.5 w-full overflow-hidden rounded-full bg-[#E7DEC7]/80 dark:bg-white/10 ${className}`}
      role="progressbar"
      aria-valuenow={Math.round(pct)}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <motion.div
        className={`h-full rounded-full ${barClassName}`}
        initial={{ width: 0 }}
        animate={{ width: `${pct}%` }}
        transition={{ duration: 0.45, ease: "easeOut" }}
      />
    </div>
  );
}

export interface TabOption<T extends string> {
  id: T;
  label: string;
  badge?: string | number;
}

export function AnimatedTabs<T extends string>({
  tabs,
  activeTab,
  onChange,
  layoutId = "tabs-pill",
}: {
  tabs: TabOption<T>[];
  activeTab: T;
  onChange: (id: T) => void;
  layoutId?: string;
}) {
  return (
    <div className="inline-flex flex-wrap items-center gap-1 rounded-xl bg-[#E7DEC7]/70 dark:bg-white/5 p-1 border border-[#E0D8C3] dark:border-white/10">
      {tabs.map((tab) => {
        const active = tab.id === activeTab;
        return (
          <button
            key={tab.id}
            type="button"
            onClick={() => onChange(tab.id)}
            className={`relative px-3.5 py-1.5 text-sm font-medium rounded-lg transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-lime-500 ${
              active
                ? "text-white"
                : "text-[#525E4C] dark:text-[#D4CEBC] hover:text-[#182215] dark:hover:text-white"
            }`}
          >
            {active && (
              <motion.span
                layoutId={layoutId}
                className="absolute inset-0 rounded-lg bg-lime-600 shadow-sm"
                transition={{ type: "spring", stiffness: 380, damping: 32 }}
              />
            )}
            <span className="relative z-10 flex items-center gap-1.5">
              <span>{tab.label}</span>
              {tab.badge !== undefined && (
                <span
                  className={`text-[11px] px-1.5 py-0.5 rounded-full ${
                    active
                      ? "bg-white/20 text-white"
                      : "bg-slate-300/70 dark:bg-white/10 text-[#384632] dark:text-[#D4CEBC]"
                  }`}
                >
                  {tab.badge}
                </span>
              )}
            </span>
          </button>
        );
      })}
    </div>
  );
}

export function ModeBadge({
  mode,
  model,
}: {
  mode: QuizMode;
  model?: string;
}) {
  if (mode === "live") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-lime-700/25 bg-lime-500/15 px-3 py-1 text-xs font-medium text-lime-800 dark:text-lime-300">
        <Sparkles className="h-3.5 w-3.5" />
        <span>Live Mode{model ? ` · ${model}` : ""}</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-600/30 bg-amber-500/15 px-3 py-1 text-xs font-medium text-amber-800 dark:text-amber-300">
      <FlaskConical className="h-3.5 w-3.5" />
      <span>Sample Mode</span>
    </span>
  );
}

export function QuizSkeletonLoader({ message }: { message?: string }) {
  return (
    <GlassCard className="p-6 space-y-5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="h-9 w-9 rounded-xl bg-lime-500/20 animate-pulse" />
          <div className="space-y-2">
            <div className="h-4 w-48 rounded bg-slate-200 dark:bg-white/10 animate-pulse" />
            <div className="h-3 w-32 rounded bg-slate-200 dark:bg-white/10 animate-pulse" />
          </div>
        </div>
        <span className="text-xs font-medium text-lime-600 dark:text-lime-300 animate-pulse">
          {message || "Generating structured MCQs..."}
        </span>
      </div>
      <div className="space-y-3">
        {[0, 1, 2, 3].map((row) => (
          <div
            key={row}
            className="h-12 w-full rounded-xl bg-[#E7DEC7]/70 dark:bg-white/5 animate-pulse"
          />
        ))}
      </div>
    </GlassCard>
  );
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  tone = "primary",
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: "primary" | "danger";
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onCancel}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            className="relative z-10 w-full max-w-md rounded-2xl bg-[#FFFDF8] dark:bg-[#141D12] border border-[#E0D8C3] dark:border-white/15 p-6 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div
                  className={`flex h-10 w-10 items-center justify-center rounded-xl ${
                    tone === "danger"
                      ? "bg-rose-500/15 text-rose-500"
                      : "bg-lime-500/15 text-lime-500"
                  }`}
                >
                  <AlertTriangle className="h-5 w-5" />
                </div>
                <h3 className="text-base font-semibold text-[#182215] dark:text-white">
                  {title}
                </h3>
              </div>
              <button
                type="button"
                onClick={onCancel}
                className="rounded-lg p-1 text-[#7E8778] hover:bg-[#EFE8D6] dark:hover:bg-white/10 hover:text-[#384632] dark:hover:text-white"
                aria-label="Close dialog"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-[#525E4C] dark:text-[#D4CEBC]">
              {description}
            </p>
            <div className="mt-6 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={onCancel}
                className="rounded-xl border border-[#E0D8C3] dark:border-white/10 px-4 py-2 text-sm font-medium text-[#384632] dark:text-[#EAE4D3] hover:bg-[#EFE8D6] dark:hover:bg-white/5"
              >
                {cancelLabel}
              </button>
              <button
                type="button"
                onClick={onConfirm}
                className={`rounded-xl px-4 py-2 text-sm font-semibold text-white shadow-sm ${
                  tone === "danger"
                    ? "bg-rose-600 hover:bg-rose-500"
                    : "bg-lime-600 hover:bg-lime-700"
                }`}
              >
                {confirmLabel}
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
