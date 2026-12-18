import type { DetectedUnit, Difficulty, QuizAttempt } from "../types/quiz";

const UNIT_PATTERN =
  /^(?:#{1,3}\s+(.+)|((?:UNIT|Unit|MODULE|Module|CHAPTER|Chapter|SECTION|Section)\s+[\dIVX]+(?:\s*[:.\-–]\s*.*)?))$/m;

export function detectUnitsFromText(text: string): DetectedUnit[] {
  if (!text.trim()) return [];
  const lines = text.replace(/\r\n/g, "\n").split("\n");
  const boundaries: Array<{ title: string; lineIndex: number }> = [];

  lines.forEach((line, idx) => {
    const trimmed = line.trim();
    if (!trimmed) return;
    if (trimmed.startsWith("--- [Source:")) return;

    const match = trimmed.match(UNIT_PATTERN);
    if (match) {
      const title = (match[1] || match[2] || trimmed).trim().slice(0, 90);
      if (title.length >= 3) {
        boundaries.push({ title, lineIndex: idx });
      }
    }
  });

  if (boundaries.length === 0) return [];

  const units: DetectedUnit[] = [];
  for (let i = 0; i < boundaries.length; i += 1) {
    const start = boundaries[i].lineIndex;
    const end = i + 1 < boundaries.length ? boundaries[i + 1].lineIndex : lines.length;
    const segment = lines.slice(start, end).join("\n").trim();
    const bodyOnly = lines
      .slice(start + 1, end)
      .join("\n")
      .trim();
    // Skip document-title headers that have no body before the first real unit/section
    if (i === 0 && boundaries.length > 1 && bodyOnly.length < 30) {
      continue;
    }
    units.push({
      id: `unit-${units.length + 1}`,
      title: boundaries[i].title,
      charCount: segment.length,
      preview: segment.slice(0, 160).replace(/\s+/g, " "),
    });
  }

  return units;
}

export function extractUnitSectionText(text: string, unitTitle: string): string {
  if (!unitTitle || unitTitle === "ALL") return text;
  const lines = text.replace(/\r\n/g, "\n").split("\n");
  const startIdx = lines.findIndex((l) => l.includes(unitTitle));
  if (startIdx === -1) return text;

  let endIdx = lines.length;
  for (let i = startIdx + 1; i < lines.length; i += 1) {
    const trimmed = lines[i].trim();
    if (UNIT_PATTERN.test(trimmed)) {
      endIdx = i;
      break;
    }
  }
  return lines.slice(startIdx, endIdx).join("\n").trim();
}

export function computeAdaptiveDifficulty(attempts: QuizAttempt[]): {
  recommended: Difficulty;
  reason: string;
} {
  if (attempts.length === 0) {
    return {
      recommended: "Medium",
      reason: "Start with Medium difficulty to establish your baseline score.",
    };
  }

  const recent = attempts.slice(0, 3);
  const avg =
    recent.reduce((sum, item) => sum + item.percentage, 0) / recent.length;

  if (avg >= 82) {
    return {
      recommended: "Hard",
      reason: `Your recent average is ${avg.toFixed(0)}%. Step up to Hard questions for deeper mastery.`,
    };
  }
  if (avg < 55) {
    return {
      recommended: "Easy",
      reason: `Your recent average is ${avg.toFixed(0)}%. Reinforce core fundamentals on Easy first.`,
    };
  }
  return {
    recommended: "Medium",
    reason: `Your recent average is ${avg.toFixed(0)}%. Medium difficulty keeps an optimal challenge curve.`,
  };
}

export function computeStudyStreakDays(attempts: QuizAttempt[]): number {
  if (attempts.length === 0) return 0;
  const uniqueDays = Array.from(
    new Set(
      attempts.map((a) => {
        const d = new Date(a.completedAt);
        return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
      })
    )
  ).sort((a, b) => (a < b ? 1 : -1));

  const today = new Date();
  const todayKey = `${today.getFullYear()}-${today.getMonth() + 1}-${today.getDate()}`;
  const yesterday = new Date(today.getTime() - 86400000);
  const yesterdayKey = `${yesterday.getFullYear()}-${yesterday.getMonth() + 1}-${yesterday.getDate()}`;

  if (uniqueDays[0] !== todayKey && uniqueDays[0] !== yesterdayKey) {
    return 0;
  }

  let streak = 1;
  let cursor = new Date(uniqueDays[0]);

  for (let i = 1; i < uniqueDays.length; i += 1) {
    const prev = new Date(cursor.getTime() - 86400000);
    const prevKey = `${prev.getFullYear()}-${prev.getMonth() + 1}-${prev.getDate()}`;
    if (uniqueDays[i] === prevKey) {
      streak += 1;
      cursor = prev;
    } else {
      break;
    }
  }

  return streak;
}
