import {
  BookOpen,
  FileUp,
  Keyboard,
  RotateCcw,
  Sparkles,
  Undo2,
  Zap,
} from 'lucide-react';
import type { AppView } from '../types/course';

interface HeaderProps {
  courseTitle: string;
  customFileName: string | null;
  activeView: AppView;
  remainingUnassisted: number;
  onChangeView: (view: AppView) => void;
  onOpenImport: () => void;
  onRevertDefaultCourse: () => void;
  onOpenShortcuts: () => void;
  onOpenReset: () => void;
}

export function Header({
  courseTitle,
  customFileName,
  activeView,
  remainingUnassisted,
  onChangeView,
  onOpenImport,
  onRevertDefaultCourse,
  onOpenShortcuts,
  onOpenReset,
}: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 h-14 border-b border-white/[0.07] bg-[#09090B]/88 backdrop-blur-md">
      <div className="mx-auto flex h-full max-w-[1600px] items-center justify-between gap-3 px-4 lg:px-6">
        {/* Brand & Active Course */}
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#6E7BF2]/35 bg-[#6E7BF2]/15 text-[#818CF8] shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]">
            <Sparkles className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="truncate text-sm font-semibold tracking-tight text-zinc-100">
                {courseTitle}
              </h1>
              {customFileName && (
                <span className="hidden items-center gap-1 rounded-full border border-[#6E7BF2]/30 bg-[#6E7BF2]/12 px-2 py-0.5 text-[11px] font-medium text-[#A5B4FC] sm:inline-flex">
                  <span className="max-w-[130px] truncate">{customFileName}</span>
                  <button
                    type="button"
                    onClick={onRevertDefaultCourse}
                    title="Revenir au fichier ./data.json par défaut"
                    className="ml-0.5 rounded p-0.5 text-[#A5B4FC]/80 transition hover:bg-white/10 hover:text-white"
                  >
                    <Undo2 className="h-3 w-3" />
                  </button>
                </span>
              )}
            </div>
            <p className="hidden text-[11px] text-zinc-500 sm:block">
              Rappel actif · Sauvegarde locale automatique
            </p>
          </div>
        </div>

        {/* Center View Switcher */}
        <nav
          aria-label="Vues principales"
          className="flex shrink-0 items-center rounded-lg border border-white/[0.08] bg-[#121319] p-0.5"
        >
          <button
            type="button"
            onClick={() => onChangeView('synthese')}
            className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-all ${
              activeView === 'synthese'
                ? 'bg-white/[0.1] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]'
                : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            <BookOpen className="h-3.5 w-3.5" />
            <span>Synthèse</span>
          </button>
          <button
            type="button"
            onClick={() => onChangeView('entrainement')}
            className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-all ${
              activeView === 'entrainement'
                ? 'bg-[#5E6AD2] text-white shadow-[0_1px_12px_rgba(94,106,210,0.45),inset_0_1px_0_rgba(255,255,255,0.2)]'
                : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            <Zap className="h-3.5 w-3.5" />
            <span>Entraînement</span>
            {remainingUnassisted > 0 && (
              <span
                className={`ml-0.5 rounded-full px-1.5 py-0.2 font-mono text-[10px] tabular-nums ${
                  activeView === 'entrainement'
                    ? 'bg-white/20 text-white'
                    : 'bg-white/[0.07] text-zinc-300'
                }`}
              >
                {remainingUnassisted}
              </span>
            )}
          </button>
        </nav>

        {/* Right Actions */}
        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={onOpenImport}
            className="flex items-center gap-1.5 rounded-lg border border-white/[0.09] bg-[#14151C] px-2.5 py-1.5 text-xs font-medium text-zinc-200 transition hover:border-white/[0.18] hover:bg-[#1C1E27]"
            title="Importer un autre fichier JSON de cours"
          >
            <FileUp className="h-3.5 w-3.5 text-[#818CF8]" />
            <span className="hidden md:inline">Importer JSON</span>
          </button>

          <button
            type="button"
            onClick={onOpenShortcuts}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/[0.07] bg-transparent text-zinc-400 transition hover:border-white/[0.15] hover:bg-white/[0.05] hover:text-zinc-200"
            title="Raccourcis clavier (?)"
            aria-label="Afficher les raccourcis clavier"
          >
            <Keyboard className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={onOpenReset}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/[0.07] bg-transparent text-zinc-400 transition hover:border-rose-500/30 hover:bg-rose-500/10 hover:text-rose-300"
            title="Réinitialiser la progression de cette matière"
            aria-label="Réinitialiser la progression"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </header>
  );
}
