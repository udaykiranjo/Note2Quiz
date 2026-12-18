import { AnimatePresence, motion } from "framer-motion";
import { CheckCircle2, AlertCircle, AlertTriangle, Info, X } from "lucide-react";
import { useToast } from "../../hooks/useToast";

const STYLES = {
  success: {
    icon: CheckCircle2,
    border: "border-emerald-500/35",
    bg: "bg-emerald-500/10 text-emerald-500",
  },
  error: {
    icon: AlertCircle,
    border: "border-rose-500/35",
    bg: "bg-rose-500/10 text-rose-500",
  },
  warning: {
    icon: AlertTriangle,
    border: "border-amber-500/35",
    bg: "bg-amber-500/10 text-amber-500",
  },
  info: {
    icon: Info,
    border: "border-lime-600/35",
    bg: "bg-lime-500/15 text-lime-700 dark:text-lime-400",
  },
};

export function ToastContainer() {
  const { toasts, dismissToast } = useToast();

  return (
    <div
      className="fixed top-20 right-4 z-50 flex w-full max-w-xs sm:max-w-sm flex-col gap-2.5 px-4 sm:px-0 pointer-events-none"
      aria-live="polite"
    >
      <AnimatePresence>
        {toasts.map((toast) => {
          const style = STYLES[toast.type];
          const Icon = style.icon;
          return (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, y: 16, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.96 }}
              className={`pointer-events-auto flex items-start gap-3 rounded-2xl border ${style.border} bg-[#FFFDF8]/95 dark:bg-[#141D12]/95 p-3.5 shadow-xl`}
            >
              <div className={`mt-0.5 rounded-xl p-1.5 ${style.bg}`}>
                <Icon className="h-4 w-4" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-slate-900 dark:text-white">
                  {toast.title}
                </p>
                {toast.description && (
                  <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    {toast.description}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => dismissToast(toast.id)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-white/10 hover:text-slate-700 dark:hover:text-white"
                aria-label="Dismiss notification"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
