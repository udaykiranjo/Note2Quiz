import { extractTextFromPdf } from "./pdfExtractor";
import type { UploadedDoc } from "../types/quiz";
import { createId } from "../utils/formatters";

const MAX_FILE_SIZE_BYTES = 15 * 1024 * 1024; // 15 MB per file
const MAX_TOTAL_SIZE_BYTES = 30 * 1024 * 1024; // 30 MB batch limit

function detectFileType(name: string): UploadedDoc["fileType"] {
  const lower = name.toLowerCase();
  if (lower.endsWith(".pdf")) return "pdf";
  if (lower.endsWith(".txt")) return "txt";
  if (lower.endsWith(".md") || lower.endsWith(".markdown")) return "md";
  return "unknown";
}

export async function processUploadedFiles(
  files: File[],
  existingDocs: UploadedDoc[] = []
): Promise<UploadedDoc[]> {
  const results: UploadedDoc[] = [];
  let runningBytes = existingDocs.reduce((acc, d) => acc + d.size, 0);

  for (const file of files) {
    const fileType = detectFileType(file.name);
    const id = createId("doc");
    const uploadedAt = new Date().toISOString();

    if (fileType === "unknown") {
      results.push({
        id,
        name: file.name,
        size: file.size,
        fileType,
        pageCount: 0,
        charCount: 0,
        status: "error",
        error: "Unsupported file type. Please upload PDF, TXT, or Markdown (.md) files.",
        text: "",
        uploadedAt,
      });
      continue;
    }

    if (file.size === 0) {
      results.push({
        id,
        name: file.name,
        size: 0,
        fileType,
        pageCount: 0,
        charCount: 0,
        status: "error",
        error: "File is empty (0 bytes).",
        text: "",
        uploadedAt,
      });
      continue;
    }

    if (file.size > MAX_FILE_SIZE_BYTES) {
      results.push({
        id,
        name: file.name,
        size: file.size,
        fileType,
        pageCount: 0,
        charCount: 0,
        status: "error",
        error: "File exceeds the 15 MB per-file limit.",
        text: "",
        uploadedAt,
      });
      continue;
    }

    if (runningBytes + file.size > MAX_TOTAL_SIZE_BYTES) {
      results.push({
        id,
        name: file.name,
        size: file.size,
        fileType,
        pageCount: 0,
        charCount: 0,
        status: "error",
        error: "Adding this file exceeds the 30 MB total upload limit.",
        text: "",
        uploadedAt,
      });
      continue;
    }

    runningBytes += file.size;

    try {
      if (fileType === "pdf") {
        const extracted = await extractTextFromPdf(file);
        if (extracted.isScannedOrEmpty) {
          results.push({
            id,
            name: file.name,
            size: file.size,
            fileType,
            pageCount: extracted.pageCount,
            charCount: extracted.text.length,
            status: "warning",
            error:
              "Scanned or image-only PDF detected — OCR is not supported in this version. Please upload a text-based PDF, TXT, or Markdown file.",
            text: extracted.text,
            uploadedAt,
          });
        } else {
          results.push({
            id,
            name: file.name,
            size: file.size,
            fileType,
            pageCount: extracted.pageCount,
            charCount: extracted.text.length,
            status: "success",
            text: extracted.text,
            uploadedAt,
          });
        }
      } else {
        const text = (await file.text()).replace(/\r\n/g, "\n").trim();
        if (text.length < 10) {
          results.push({
            id,
            name: file.name,
            size: file.size,
            fileType,
            pageCount: 1,
            charCount: text.length,
            status: "warning",
            error: "File contains very little readable text.",
            text,
            uploadedAt,
          });
        } else {
          const approxPages = Math.max(1, Math.ceil(text.split("\n").length / 45));
          results.push({
            id,
            name: file.name,
            size: file.size,
            fileType,
            pageCount: approxPages,
            charCount: text.length,
            status: "success",
            text,
            uploadedAt,
          });
        }
      }
    } catch (err) {
      results.push({
        id,
        name: file.name,
        size: file.size,
        fileType,
        pageCount: 0,
        charCount: 0,
        status: "error",
        error:
          err instanceof Error
            ? `Extraction failed: ${err.message}`
            : "Failed to read file contents.",
        text: "",
        uploadedAt,
      });
    }
  }

  return results;
}

export function combineDocumentTexts(docs: UploadedDoc[]): string {
  const usable = docs.filter((d) => d.text.trim().length > 0 && d.status !== "error");
  if (usable.length === 0) return "";
  return usable
    .map((doc) => `--- [Source: ${doc.name}] ---\n${doc.text.trim()}`)
    .join("\n\n");
}
