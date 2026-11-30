import { AlertTriangle, RotateCcw, X } from 'lucide-react';

interface ResetModalProps {
  open: boolean;
  courseTitle: string;
  onClose: () => void;
  onConfirmReset: () => void;
}

export function ResetModal({
  open,
  courseTitle,
  onClose,
  onConfirmReset,
}: ResetModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="reset-modal-title"
    >
      <div
        className="surface-card animate-fade-up w-full max-w-md rounded-2xl p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-rose-500/30 bg-rose-500/12 text-rose-400">
              <AlertTriangle className="h-4 w-4" />
            </div>
            <div>
              <h2 id="reset-modal-title" className="text-sm font-semibold text-white">
                Réinitialiser la progression ?
              </h2>
              <p className="text-xs text-zinc-400">{courseTitle}</p>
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

        <p className="mt-4 text-xs leading-relaxed text-zinc-300">
          Toutes vos validations sans aide, scores de concepts et historiques de cette matière seront remis à zéro dans <code className="font-mono text-zinc-200">localStorage</code>. Cette action est irréversible.
        </p>

        <div className="mt-6 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-white/[0.1] bg-white/[0.04] px-3.5 py-2 text-xs font-medium text-zinc-300 transition hover:bg-white/[0.08]"
          >
            Annuler
          </button>
          <button
            type="button"
            onClick={() => {
              onConfirmReset();
              onClose();
            }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-3.5 py-2 text-xs font-medium text-white transition hover:bg-rose-500"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Tout réinitialiser</span>
          </button>
        </div>
      </div>
    </div>
  );
}
