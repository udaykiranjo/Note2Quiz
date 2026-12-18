import * as pdfjsLib from "pdfjs-dist";

// Configure PDF.js worker via Vite-compatible module URL
pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
  "pdfjs-dist/build/pdf.worker.min.mjs",
  import.meta.url
).toString();

export interface PdfExtractionResult {
  text: string;
  pageCount: number;
  isScannedOrEmpty: boolean;
}

export async function extractTextFromPdf(file: File): Promise<PdfExtractionResult> {
  const arrayBuffer = await file.arrayBuffer();
  const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer });
  const pdf = await loadingTask.promise;

  const pageCount = pdf.numPages;
  const pageTexts: string[] = [];

  for (let pageNum = 1; pageNum <= pageCount; pageNum += 1) {
    const page = await pdf.getPage(pageNum);
    const content = await page.getTextContent();

    const strings = content.items
      .map((item) => ("str" in item ? item.str : ""))
      .filter((s) => s.trim().length > 0);

    const joined = strings.join(" ").replace(/\s+/g, " ").trim();
    if (joined) {
      pageTexts.push(`[Page ${pageNum}]\n${joined}`);
    }
  }

  const combined = pageTexts.join("\n\n").trim();
  const rawCharCount = combined.replace(/\[Page \d+\]/g, "").trim().length;
  const isScannedOrEmpty =
    pageCount === 0 || rawCharCount < 30 || (pageCount >= 2 && rawCharCount / pageCount < 15);

  return {
    text: combined,
    pageCount,
    isScannedOrEmpty,
  };
}
