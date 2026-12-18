import { useState, type ReactNode } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  LayoutDashboard,
  FilePlus2,
  ClipboardCheck,
  BarChart3,
  History,
  Settings,
  Menu,
  X,
  Sun,
  Moon,
  Sparkles,
  FlaskConical,
  GraduationCap,
} from "lucide-react";
import type { AppPage, HealthStatus } from "../../types/quiz";

interface AppLayoutProps {
  activePage: AppPage;
  onNavigate: (page: AppPage) => void;
  hasActiveQuiz: boolean;
  hasLatestResult: boolean;
  theme: "dark" | "light";
  onToggleTheme: () => void;
  health: HealthStatus | null;
  demoModeForced: boolean;
  onToggleDemoMode: () => void;
  children: ReactNode;
}

export function AppLayout({
  activePage,
  onNavigate,
  hasActiveQuiz,
  hasLatestResult,
  theme,
  onToggleTheme,
  health,
  demoModeForced,
  onToggleDemoMode,
  children,
}: AppLayoutProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems: Array<{
    id: AppPage;
    label: string;
    icon: typeof LayoutDashboard;
    disabled?: boolean;
    badge?: string;
  }> = [
    { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
    { id: "create", label: "Create Quiz", icon: FilePlus2 },
    {
      id: "workspace",
      label: "Quiz Workspace",
      icon: ClipboardCheck,
      disabled: !hasActiveQuiz,
      badge: hasActiveQuiz ? "Live" : undefined,
    },
    {
      id: "results",
      label: "Results",
      icon: BarChart3,
      disabled: !hasLatestResult,
    },
    { id: "history", label: "Quiz History", icon: History },
    { id: "settings", label: "Settings", icon: Settings },
  ];

  const isLiveMode = Boolean(health?.aiConfigured) && !demoModeForced;

  const handleSelectPage = (page: AppPage) => {
    onNavigate(page);
    setMobileMenuOpen(false);
  };

  const SidebarContent = (
    <div className="flex h-full flex-col justify-between p-4">
      <div>
        {/* Brand */}
        <button
          type="button"
          onClick={() => handleSelectPage("dashboard")}
          className="flex w-full items-center gap-3 rounded-xl px-2 py-2 text-left hover:bg-[#EFE8D6] dark:hover:bg-white/5 transition-colors"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-lime-600 text-white">
            <GraduationCap className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-bold tracking-tight text-[#182215] dark:text-white">
              Note2Quiz
            </p>
            <p className="text-[11px] text-[#687361] dark:text-[#969180]">
              Notes & Practice Quizzes
            </p>
          </div>
        </button>

        {/* Navigation Links */}
        <nav className="mt-6 space-y-1" aria-label="Primary Navigation">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activePage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                disabled={item.disabled}
                onClick={() => !item.disabled && handleSelectPage(item.id)}
                className={`relative flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-lime-500 ${
                  item.disabled
                    ? "cursor-not-allowed opacity-40 text-[#7E8778] dark:text-[#A5A08E]"
                    : active
                    ? "text-white"
                    : "text-[#525E4C] dark:text-[#D4CEBC] hover:bg-[#E7DEC7]/60 dark:hover:bg-white/5 hover:text-[#182215] dark:hover:text-white"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="sidebar-active-pill"
                    className="absolute inset-0 rounded-xl bg-lime-600"
                    transition={{ type: "spring", stiffness: 360, damping: 30 }}
                  />
                )}
                <span className="relative z-10 flex items-center gap-3">
                  <Icon className="h-4 w-4" />
                  <span>{item.label}</span>
                </span>
                {item.badge && (
                  <span
                    className={`relative z-10 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                      active
                        ? "bg-white/20 text-white"
                        : "bg-lime-500/15 text-lime-600 dark:text-lime-300"
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Mode & Theme Footer */}
      <div className="space-y-3 border-t border-[#E0D8C3] dark:border-white/10 pt-4">
        <div className="rounded-xl border border-[#E0D8C3] dark:border-white/10 bg-[#EFE8D6]/80 dark:bg-white/5 p-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#687361] dark:text-[#969180]">
              Quiz Mode
            </span>
            <span
              className={`h-2 w-2 rounded-full ${
                isLiveMode ? "bg-lime-500" : "bg-amber-500"
              }`}
            />
          </div>
          <p className="mt-1 flex items-center gap-1.5 text-xs font-semibold text-[#263322] dark:text-[#F5F0E1]">
            {isLiveMode ? (
              <>
                <Sparkles className="h-3.5 w-3.5 text-lime-600" />
                <span>Live Generator</span>
              </>
            ) : (
              <>
                <FlaskConical className="h-3.5 w-3.5 text-amber-600" />
                <span>Sample Mode</span>
              </>
            )}
          </p>
          {health?.aiConfigured ? (
            <button
              type="button"
              onClick={onToggleDemoMode}
              className="mt-2 w-full rounded-lg border border-[#E0D8C3] dark:border-white/10 bg-white/80 dark:bg-white/5 px-2.5 py-1.5 text-[11px] font-medium text-[#384632] dark:text-[#EAE4D3] hover:border-lime-500/50 transition-colors"
            >
              {demoModeForced ? "Switch to Live Gemini AI" : "Switch to Demo Mode"}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => handleSelectPage("settings")}
              className="mt-2 w-full rounded-lg border border-[#E0D8C3] dark:border-white/10 bg-white/80 dark:bg-white/5 px-2.5 py-1.5 text-[11px] font-medium text-[#525E4C] dark:text-[#D4CEBC] hover:border-lime-500/50 transition-colors"
            >
              Configure API Key in Settings
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={onToggleTheme}
          className="flex w-full items-center justify-between rounded-xl border border-[#E0D8C3] dark:border-white/10 px-3 py-2 text-xs font-medium text-[#384632] dark:text-[#EAE4D3] hover:bg-[#EFE8D6] dark:hover:bg-white/5 transition-colors"
          aria-label="Toggle dark or light theme"
        >
          <span className="flex items-center gap-2">
            {theme === "dark" ? (
              <Moon className="h-4 w-4 text-lime-400" />
            ) : (
              <Sun className="h-4 w-4 text-amber-500" />
            )}
            <span>{theme === "dark" ? "Dark Mode" : "Light Mode"}</span>
          </span>
          <span className="rounded-md bg-[#E7DEC7]/80 dark:bg-white/10 px-1.5 py-0.5 text-[10px]">
            Switch
          </span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#FAF7F0] dark:bg-[#0C110B] text-[#182215] dark:text-[#F5F0E1] transition-colors">
      <div className="relative flex min-h-screen">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 border-r border-[#DFD7C2] dark:border-[#2C3A27] bg-[#F4EFE2] dark:bg-[#10170E] z-30">
          {SidebarContent}
        </aside>

        {/* Mobile Drawer */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <div className="fixed inset-0 z-50 lg:hidden">
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setMobileMenuOpen(false)}
                className="fixed inset-0 bg-black/60 backdrop-blur-sm"
              />
              <motion.aside
                initial={{ x: "-100%" }}
                animate={{ x: 0 }}
                exit={{ x: "-100%" }}
                transition={{ type: "spring", damping: 28, stiffness: 300 }}
                className="relative z-10 h-full w-72 bg-[#FAF7F0] dark:bg-[#10170E] border-r border-[#E0D8C3] dark:border-white/10 shadow-2xl"
              >
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  className="absolute right-3 top-4 rounded-lg p-1.5 text-[#7E8778] hover:bg-[#EFE8D6] dark:hover:bg-white/10"
                  aria-label="Close navigation menu"
                >
                  <X className="h-5 w-5" />
                </button>
                {SidebarContent}
              </motion.aside>
            </div>
          )}
        </AnimatePresence>

        {/* Main Content */}
        <div className="flex flex-1 flex-col lg:pl-64 min-w-0">
          {/* Top Bar */}
          <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-[#DFD7C2] dark:border-[#2C3A27] bg-[#FAF7F0] dark:bg-[#0C110B] px-4 sm:px-6">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                className="rounded-xl border border-[#E0D8C3] dark:border-white/10 p-2 text-[#525E4C] dark:text-[#D4CEBC] lg:hidden"
                aria-label="Open navigation menu"
              >
                <Menu className="h-5 w-5" />
              </button>
              <div className="hidden sm:flex items-center gap-2 text-xs text-[#687361] dark:text-[#969180]">
                <span className="font-semibold text-[#263322] dark:text-[#EAE4D3]">
                  Note2Quiz AI
                </span>
                <span>/</span>
                <span className="capitalize">{activePage}</span>
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              <span
                className={`hidden sm:inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium ${
                  isLiveMode
                    ? "border-lime-500/30 bg-lime-500/10 text-lime-700 dark:text-lime-300"
                    : "border-amber-500/35 bg-amber-500/10 text-amber-700 dark:text-amber-300"
                }`}
              >
                {isLiveMode ? (
                  <>
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>Powered by Gemini AI</span>
                  </>
                ) : (
                  <>
                    <FlaskConical className="h-3.5 w-3.5" />
                    <span>Demo Mode — Sample Questions</span>
                  </>
                )}
              </span>

              <button
                type="button"
                onClick={onToggleTheme}
                className="rounded-xl border border-[#E0D8C3] dark:border-white/10 p-2 text-[#525E4C] dark:text-[#D4CEBC] hover:bg-[#EFE8D6] dark:hover:bg-white/10 transition-colors"
                aria-label="Toggle color theme"
              >
                {theme === "dark" ? (
                  <Sun className="h-4 w-4 text-amber-400" />
                ) : (
                  <Moon className="h-4 w-4 text-lime-600" />
                )}
              </button>
            </div>
          </header>

          <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8 max-w-7xl w-full mx-auto">
            {children}
          </main>
        </div>
      </div>
    </div>
  );
}
