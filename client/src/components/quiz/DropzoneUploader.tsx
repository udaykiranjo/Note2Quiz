import { useRef, useState, type ChangeEvent, type DragEvent } from "react";
import {
  UploadCloud,
  FileText,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Trash2,
  RefreshCw,
} from "lucide-react";
import type { UploadedDoc } from "../../types/quiz";
import { formatBytes } from "../../utils/formatters";

interface DropzoneUploaderProps {
  docs: UploadedDoc[];
  isExtracting: boolean;
  onFilesSelected: (files: File[]) => void;
  onRemoveDoc: (id: string) => void;
  onReplaceDoc: (id: string, file: File) => void;
  compact?: boolean;
}

export function DropzoneUploader({
  docs,
  isExtracting,
  onFilesSelected,
  onRemoveDoc,
  onReplaceDoc,
  compact = false,
}: DropzoneUploaderProps) {
  const [isDragging, setIsDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const replaceInputRef = useRef<HTMLInputElement | null>(null);
  const [replacingId, setReplacingId] = useState<string | null>(null);

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      onFilesSelected(Array.from(e.dataTransfer.files));
    }
  };

  const handleInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      onFilesSelected(Array.from(e.target.files));
      e.target.value = "";
    }
  };

  const handleReplaceClick = (id: string) => {
    setReplacingId(id);
    replaceInputRef.current?.click();
  };

  const handleReplaceChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && replacingId) {
      onReplaceDoc(replacingId, file);
    }
    setReplacingId(null);
    e.target.value = "";
  };

  return (
    <div className="space-y-4">
      <div
        role="button"
        tabIndex={0}
        onClick={() => inputRef.current?.click()}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            inputRef.current?.click();
          }
        }}
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        className={`group relative flex flex-col items-center justify-center rounded-2xl border-2 border-dashed text-center transition-all cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-lime-500 ${
          compact ? "p-6" : "p-8 sm:p-10"
        } ${
          isDragging
            ? "border-lime-500 bg-lime-500/10 scale-[1.01]"
            : "border-[#D4CBB2] dark:border-white/15 bg-[#EFE8D6]/60 dark:bg-white/[0.03] hover:border-lime-400 hover:bg-lime-500/5"
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          multiple
          accept=".pdf,.txt,.md,.markdown"
          onChange={handleInputChange}
          className="hidden"
          aria-label="Upload PDF, TXT, or Markdown study files"
        />
        <input
          ref={replaceInputRef}
          type="file"
          accept=".pdf,.txt,.md,.markdown"
          onChange={handleReplaceChange}
          className="hidden"
        />

        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-lime-500/15 text-lime-600 dark:text-lime-400 border border-lime-500/25 group-hover:scale-105 transition-transform">
          <UploadCloud className="h-6 w-6" />
        </div>
        <p className="mt-3 text-sm font-semibold text-[#182215] dark:text-white">
          {isExtracting
            ? "Extracting text from documents..."
            : "Drop your lecture notes or syllabus here"}
        </p>
        <p className="mt-1 text-xs text-[#687361] dark:text-[#969180]">
          Supports multiple <span className="font-medium text-[#384632] dark:text-[#EAE4D3]">PDF, TXT, and Markdown (.md)</span> files · Max 15 MB per file
        </p>
      </div>

      {docs.length > 0 && (
        <div className="space-y-2.5">
          {docs.map((doc) => (
            <div
              key={doc.id}
              className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border p-3.5 ${
                doc.status === "error"
                  ? "border-rose-500/35 bg-rose-500/5"
                  : doc.status === "warning"
                  ? "border-amber-500/35 bg-amber-500/5"
                  : "border-[#E0D8C3] dark:border-white/10 bg-white/70 dark:bg-white/[0.03]"
              }`}
            >
              <div className="flex items-start gap-3 min-w-0">
                <div
                  className={`mt-0.5 rounded-lg p-2 ${
                    doc.status === "error"
                      ? "bg-rose-500/15 text-rose-500"
                      : doc.status === "warning"
                      ? "bg-amber-500/15 text-amber-500"
                      : "bg-lime-500/15 text-lime-500"
                  }`}
                >
                  <FileText className="h-4 w-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="truncate text-sm font-medium text-[#182215] dark:text-white max-w-[260px] sm:max-w-xs">
                      {doc.name}
                    </p>
                    {doc.status === "success" && (
                      <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
                    )}
                    {doc.status === "warning" && (
                      <AlertTriangle className="h-4 w-4 text-amber-500 shrink-0" />
                    )}
                    {doc.status === "error" && (
                      <XCircle className="h-4 w-4 text-rose-500 shrink-0" />
                    )}
                  </div>
                  <p className="mt-0.5 text-xs text-[#687361] dark:text-[#969180]">
                    {formatBytes(doc.size)} · {doc.pageCount}{" "}
                    {doc.pageCount === 1 ? "page" : "pages"} ·{" "}
                    {doc.charCount.toLocaleString()} chars
                  </p>
                  {doc.error && (
                    <p
                      className={`mt-1 text-xs font-medium ${
                        doc.status === "error"
                          ? "text-rose-600 dark:text-rose-400"
                          : "text-amber-700 dark:text-amber-300"
                      }`}
                    >
                      {doc.error}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
                <button
                  type="button"
                  onClick={() => handleReplaceClick(doc.id)}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#E0D8C3] dark:border-white/10 px-2.5 py-1.5 text-xs font-medium text-[#384632] dark:text-[#EAE4D3] hover:bg-[#EFE8D6] dark:hover:bg-white/10"
                  title="Replace file"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  <span>Replace</span>
                </button>
                <button
                  type="button"
                  onClick={() => onRemoveDoc(doc.id)}
                  className="inline-flex items-center gap-1 rounded-lg border border-rose-500/20 bg-rose-500/5 px-2.5 py-1.5 text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-500/15"
                  title="Remove file"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Remove</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
