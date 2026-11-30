import { AlertCircle, CheckCircle2, FileJson, FileUp, Undo2, X } from 'lucide-react';
import { useRef, useState } from 'react';
import { validateCourseData } from '../engine/validation';
import type { CourseData } from '../types/course';

interface ImportJsonModalProps {
  open: boolean;
  customFileName: string | null;
  onClose: () => void;
  onImportSuccess: (data: CourseData, fileName: string) => void;
  onRevertDefault: () => void;
}

export function ImportJsonModal({
  open,
  customFileName,
  onClose,
  onImportSuccess,
  onRevertDefault,
}: ImportJsonModalProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const processFile = async (file: File) => {
    setError(null);
    if (!file.name.toLowerCase().endsWith('.json') && file.type !== 'application/json') {
      setError('Veuillez sélectionner un fichier au format .json.');
      return;
    }

    try {
      const text = await file.text();
      const parsed: unknown = JSON.parse(text);
      const result = validateCourseData(parsed);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      onImportSuccess(result.data, file.name);
      onClose();
    } catch {
      setError('Impossible de lire ce JSON : vérifiez que la syntaxe JSON est valide.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="import-modal-title"
    >
      <div
        className="surface-card animate-fade-up w-full max-w-lg rounded-2xl p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#6E7BF2]/30 bg-[#6E7BF2]/15 text-[#818CF8]">
              <FileJson className="h-4 w-4" />
            </div>
            <div>
              <h2 id="import-modal-title" className="text-sm font-semibold text-white">
                Importer une autre matière (JSON)
              </h2>
              <p className="text-xs text-zinc-400">
                La progression de chaque matière est sauvegardée séparément en local.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-zinc-400 transition hover:bg-white/[0.07] hover:text-white"
            aria-label="Fermer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Dropzone */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragging(false);
            const file = e.dataTransfer.files?.[0];
            if (file) void processFile(file);
          }}
          onClick={() => inputRef.current?.click()}
          className={`mt-5 flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed px-6 py-9 text-center transition ${
            isDragging
              ? 'border-[#6E7BF2] bg-[#6E7BF2]/12'
              : 'border-white/[0.14] bg-[#0D0E13] hover:border-[#6E7BF2]/50 hover:bg-[#12131B]'
          }`}
        >
          <FileUp className="mb-3 h-7 w-7 text-[#818CF8]" />
          <p className="text-sm font-medium text-zinc-200">
            Déposez un fichier <code className="font-mono text-indigo-300">.json</code> ici
          </p>
          <p className="mt-1 text-xs text-zinc-500">
            ou cliquez pour parcourir vos fichiers
          </p>
          <input
            ref={inputRef}
            type="file"
            accept=".json,application/json"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) void processFile(file);
              e.target.value = '';
            }}
          />
        </div>

        {error && (
          <div className="mt-4 flex items-start gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-200">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
            <span>{error}</span>
          </div>
        )}

        {/* Format note */}
        <div className="mt-4 rounded-xl border border-white/[0.06] bg-[#0C0D12] p-3 text-[11px] text-zinc-400">
          <div className="mb-1 flex items-center gap-1.5 font-medium text-zinc-300">
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
            <span>Structure attendue (identique à ./data.json)</span>
          </div>
          <code className="block font-mono text-[10.5px] leading-relaxed text-zinc-500">
            {'{ "course_title": "...", "chapters": [{ "id", "title", "concepts": [...], "questions": [...] }] }'}
          </code>
        </div>

        {/* Footer actions */}
        <div className="mt-5 flex items-center justify-between gap-2">
          {customFileName ? (
            <button
              type="button"
              onClick={() => {
                onRevertDefault();
                onClose();
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.1] bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-zinc-200 transition hover:bg-white/[0.08]"
            >
              <Undo2 className="h-3.5 w-3.5" />
              <span>Revenir à ./data.json</span>
            </button>
          ) : (
            <span className="text-[11px] text-zinc-500">
              Source active : <code className="font-mono text-zinc-400">./data.json</code>
            </span>
          )}

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-white/[0.08] px-3 py-1.5 text-xs font-medium text-zinc-400 transition hover:bg-white/[0.05] hover:text-zinc-200"
          >
            Fermer
          </button>
        </div>
      </div>
    </div>
  );
}
