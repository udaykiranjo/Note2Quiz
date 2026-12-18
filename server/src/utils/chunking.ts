export interface TextChunk {
  index: number;
  unitLabel: string;
  text: string;
  charCount: number;
}

export interface ChunkSelectionResult {
  preparedText: string;
  totalChars: number;
  totalChunks: number;
  selectedChunkCount: number;
  coverageMode: "full" | "focused-chunks" | "distributed-syllabus";
  coveredUnits: string[];
}

const HEADING_REGEX =
  /^(?:#{1,4}\s+.+|(?:unit|module|chapter|section|part)\s+[\divx]+[:.\-\s].*)$/im;

function extractUnitLabel(block: string, fallbackIndex: number): string {
  const lines = block.split(/\r?\n/);
  for (const line of lines.slice(0, 6)) {
    const trimmed = line.trim();
    if (
      /^(?:#{1,4}\s+.+|(?:unit|module|chapter|section|part)\s+[\divx]+[:.\-\s]?.*|---\s*\[.*\]\s*---)$/i.test(
        trimmed
      )
    ) {
      return trimmed.replace(/^#{1,4}\s+/, "").replace(/^---\s*\[|\]\s*---$/g, "").slice(0, 80);
    }
  }
  return `Section ${fallbackIndex + 1}`;
}

/**
 * Splits large study notes into meaningful overlapping chunks while preserving
 * section, unit, and page headings.
 */
export function chunkStudyMaterial(
  text: string,
  chunkSize = 3200,
  overlap = 350
): TextChunk[] {
  const normalized = text.replace(/\r\n/g, "\n").trim();
  if (!normalized) return [];
  if (normalized.length <= chunkSize) {
    return [
      {
        index: 0,
        unitLabel: extractUnitLabel(normalized, 0),
        text: normalized,
        charCount: normalized.length,
      },
    ];
  }

  // Split first by double newlines or explicit page/unit markers so we respect boundaries
  const paragraphs = normalized.split(/\n{2,}/);
  const chunks: TextChunk[] = [];
  let current = "";
  let currentUnit = "Section 1";

  for (const para of paragraphs) {
    const trimmedPara = para.trim();
    if (!trimmedPara) continue;

    if (HEADING_REGEX.test(trimmedPara)) {
      const detected = extractUnitLabel(trimmedPara, chunks.length);
      if (current.length > chunkSize * 0.45) {
        chunks.push({
          index: chunks.length,
          unitLabel: currentUnit,
          text: current.trim(),
          charCount: current.trim().length,
        });
        const tail = current.slice(-overlap);
        current = `${tail}\n\n${trimmedPara}`;
        currentUnit = detected;
        continue;
      }
      if (!current) {
        currentUnit = detected;
      }
    }

    if (current.length + trimmedPara.length + 2 > chunkSize && current.length > 0) {
      chunks.push({
        index: chunks.length,
        unitLabel: currentUnit,
        text: current.trim(),
        charCount: current.trim().length,
      });
      const tail = current.slice(-overlap);
      current = `${tail}\n\n${trimmedPara}`;
      currentUnit = extractUnitLabel(trimmedPara, chunks.length) || currentUnit;
    } else {
      current = current ? `${current}\n\n${trimmedPara}` : trimmedPara;
    }
  }

  if (current.trim()) {
    chunks.push({
      index: chunks.length,
      unitLabel: currentUnit,
      text: current.trim(),
      charCount: current.trim().length,
    });
  }

  return chunks;
}

/**
 * Selects chunks across the entire document without silently truncating the tail.
 * - If notes fit within maxChars, returns full notes.
 * - If focusTopic or selectedUnit is given, prioritizes matching chunks + neighbors.
 * - Otherwise, distributes selection evenly across all units/chunks.
 */
export function selectRelevantChunks(
  notes: string,
  options: { focusTopic?: string; selectedUnit?: string; maxChars?: number } = {}
): ChunkSelectionResult {
  const maxChars = options.maxChars ?? 24000;
  const trimmed = notes.trim();
  const chunks = chunkStudyMaterial(trimmed);

  if (trimmed.length <= maxChars) {
    return {
      preparedText: trimmed,
      totalChars: trimmed.length,
      totalChunks: chunks.length,
      selectedChunkCount: chunks.length,
      coverageMode: "full",
      coveredUnits: Array.from(new Set(chunks.map((c) => c.unitLabel))),
    };
  }

  const query = [options.selectedUnit, options.focusTopic]
    .filter((s): s is string => Boolean(s && s.trim()))
    .join(" ")
    .toLowerCase();

  const keywords = query
    .split(/[\s,:/\-|]+/)
    .map((w) => w.trim())
    .filter((w) => w.length >= 2);

  let chosenIndices: number[] = [];
  let coverageMode: ChunkSelectionResult["coverageMode"] = "distributed-syllabus";

  if (keywords.length > 0) {
    coverageMode = "focused-chunks";
    const scored = chunks.map((chunk) => {
      const hay = `${chunk.unitLabel} ${chunk.text}`.toLowerCase();
      let score = 0;
      for (const kw of keywords) {
        const matches = hay.split(kw).length - 1;
        score += matches;
        if (chunk.unitLabel.toLowerCase().includes(kw)) {
          score += 5;
        }
      }
      return { index: chunk.index, score };
    });

    const positive = scored.filter((s) => s.score > 0).sort((a, b) => b.score - a.score);
    const picked = new Set<number>();
    let budget = 0;

    for (const item of positive) {
      const candidate = chunks[item.index];
      if (budget + candidate.charCount > maxChars && picked.size > 0) break;
      picked.add(item.index);
      budget += candidate.charCount;
    }

    // If very few matched, supplement evenly from the rest of the syllabus
    if (picked.size < 2) {
      coverageMode = "distributed-syllabus";
    } else {
      chosenIndices = Array.from(picked).sort((a, b) => a - b);
    }
  }

  if (chosenIndices.length === 0) {
    coverageMode = "distributed-syllabus";
    const targetCount = Math.max(1, Math.floor(maxChars / 3200));
    const step = chunks.length / Math.min(chunks.length, targetCount);
    const picked = new Set<number>();
    for (let i = 0; i < chunks.length && picked.size < targetCount; i += step) {
      picked.add(Math.min(chunks.length - 1, Math.floor(i)));
    }
    // Always include the last chunk so tail units are never omitted
    picked.add(chunks.length - 1);
    chosenIndices = Array.from(picked).sort((a, b) => a - b);
  }

  const selectedChunks = chosenIndices.map((idx) => chunks[idx]);
  const preparedText = selectedChunks
    .map(
      (c) =>
        `[Chunk ${c.index + 1}/${chunks.length} — ${c.unitLabel}]\n${c.text}`
    )
    .join("\n\n---\n\n")
    .slice(0, maxChars + 1500);

  return {
    preparedText,
    totalChars: trimmed.length,
    totalChunks: chunks.length,
    selectedChunkCount: selectedChunks.length,
    coverageMode,
    coveredUnits: Array.from(new Set(selectedChunks.map((c) => c.unitLabel))),
  };
}
