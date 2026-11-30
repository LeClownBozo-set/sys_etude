import { Keyboard, X } from 'lucide-react';

interface ShortcutsModalProps {
  open: boolean;
  onClose: () => void;
}

const SHORTCUT_GROUPS = [
  {
    title: 'Vue Entraînement (Rappel actif)',
    items: [
      { keys: ['H'], label: "Révéler l'indice (marque automatiquement l'essai « avec aide »)" },
      { keys: ['Espace'], label: 'Afficher la correction et les erreurs fréquentes' },
      { keys: ['1'], label: 'Noter : Raté (revient très vite, baisse le score)' },
      { keys: ['2'], label: 'Noter : Réussi avec aide (revient plus tard, non maîtrisée)' },
      { keys: ['3'], label: 'Noter : Maîtrisé sans aide (2× consécutives pour acquérir)' },
    ],
  },
  {
    title: 'Navigation globale',
    items: [
      { keys: ['S'], label: 'Basculer vers la Vue Synthèse' },
      { keys: ['E'], label: 'Basculer vers la Vue Entraînement' },
      { keys: ['?'], label: 'Afficher / masquer cette fenêtre de raccourcis' },
      { keys: ['Échap'], label: 'Fermer une fenêtre modale' },
    ],
  },
];

export function ShortcutsModal({ open, onClose }: ShortcutsModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="shortcuts-modal-title"
    >
      <div
        className="surface-card animate-fade-up w-full max-w-md rounded-2xl p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3 border-b border-white/[0.07] pb-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/[0.1] bg-white/[0.05] text-zinc-200">
              <Keyboard className="h-4 w-4" />
            </div>
            <div>
              <h2 id="shortcuts-modal-title" className="text-sm font-semibold text-white">
                Raccourcis clavier
              </h2>
              <p className="text-[11px] text-zinc-400">
                Compatible AZERTY (touches 1, 2, 3 sans Maj) et pavé numérique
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

        <div className="mt-4 space-y-5">
          {SHORTCUT_GROUPS.map((group) => (
            <div key={group.title}>
              <h3 className="mb-2 text-[11px] font-semibold tracking-wider text-zinc-500 uppercase">
                {group.title}
              </h3>
              <div className="space-y-2">
                {group.items.map((item) => (
                  <div
                    key={item.label}
                    className="flex items-center justify-between gap-4 rounded-lg bg-white/[0.025] px-3 py-2"
                  >
                    <span className="text-xs text-zinc-300">{item.label}</span>
                    <div className="flex shrink-0 items-center gap-1">
                      {item.keys.map((k) => (
                        <kbd key={k} className="kbd-key">
                          {k}
                        </kbd>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
