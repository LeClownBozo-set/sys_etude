import { CheckCircle2, Flame, Layers } from 'lucide-react';
import type { AppView, ChapterStats, TrainingFilter } from '../types/course';

interface ChapterSidebarProps {
  activeView: AppView;
  chapters: ChapterStats[];
  selectedChapterId: string;
  trainingFilter: TrainingFilter;
  failedTotal: number;
  remainingTotal: number;
  onSelectSynthesisChapter: (chapterId: string) => void;
  onSelectTrainingFilter: (filter: TrainingFilter) => void;
}

export function ChapterSidebar({
  activeView,
  chapters,
  selectedChapterId,
  trainingFilter,
  failedTotal,
  remainingTotal,
  onSelectSynthesisChapter,
  onSelectTrainingFilter,
}: ChapterSidebarProps) {
  return (
    <aside className="hidden w-[256px] shrink-0 border-r border-white/[0.07] bg-[#0C0D11]/70 lg:flex lg:flex-col">
      <div className="sticky top-14 flex h-[calc(100vh-3.5rem)] flex-col overflow-y-auto px-3 py-4">
        {activeView === 'entrainement' && (
          <div className="mb-5">
            <div className="mb-2 px-2 text-[11px] font-medium tracking-wider text-zinc-500 uppercase">
              Modes de révision
            </div>
            <div className="space-y-1">
              <button
                type="button"
                onClick={() => onSelectTrainingFilter({ type: 'weak_points' })}
                className={`group flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs font-medium transition ${
                  trainingFilter.type === 'weak_points'
                    ? 'border border-amber-500/30 bg-amber-500/12 text-amber-200'
                    : 'border border-transparent text-zinc-300 hover:bg-white/[0.045] hover:text-white'
                }`}
              >
                <span className="flex items-center gap-2">
                  <Flame
                    className={`h-3.5 w-3.5 ${
                      trainingFilter.type === 'weak_points'
                        ? 'text-amber-400'
                        : 'text-amber-400/75'
                    }`}
                  />
                  <span>Points faibles</span>
                </span>
                {failedTotal > 0 ? (
                  <span className="rounded-full bg-rose-500/20 px-1.5 py-0.5 font-mono text-[10px] text-rose-300 tabular-nums">
                    {failedTotal}
                  </span>
                ) : (
                  <span className="font-mono text-[10px] text-zinc-500 tabular-nums">
                    {remainingTotal}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => onSelectTrainingFilter({ type: 'all' })}
                className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs font-medium transition ${
                  trainingFilter.type === 'all'
                    ? 'border border-[#6E7BF2]/35 bg-[#6E7BF2]/15 text-indigo-200'
                    : 'border border-transparent text-zinc-400 hover:bg-white/[0.045] hover:text-zinc-200'
                }`}
              >
                <span className="flex items-center gap-2">
                  <Layers className="h-3.5 w-3.5" />
                  <span>Tous les chapitres</span>
                </span>
                <span className="font-mono text-[10px] text-zinc-500 tabular-nums">
                  {remainingTotal}
                </span>
              </button>
            </div>
          </div>
        )}

        <div className="mb-2 flex items-center justify-between px-2">
          <span className="text-[11px] font-medium tracking-wider text-zinc-500 uppercase">
            Chapitres ({chapters.length})
          </span>
        </div>

        <nav aria-label="Chapitres" className="space-y-1">
          {chapters.map((cs) => {
            const isActive =
              activeView === 'synthese'
                ? selectedChapterId === cs.chapter.id
                : (trainingFilter.type === 'chapter' &&
                    trainingFilter.chapterId === cs.chapter.id) ||
                  (trainingFilter.type === 'concept' &&
                    trainingFilter.chapterId === cs.chapter.id);

            const isComplete = cs.totalQuestions > 0 && cs.acquiredCount === cs.totalQuestions;

            return (
              <button
                key={cs.chapter.id}
                type="button"
                onClick={() => {
                  if (activeView === 'synthese') {
                    onSelectSynthesisChapter(cs.chapter.id);
                  } else {
                    onSelectTrainingFilter({ type: 'chapter', chapterId: cs.chapter.id });
                  }
                }}
                className={`group flex w-full flex-col gap-1.5 rounded-lg border px-2.5 py-2.5 text-left transition ${
                  isActive
                    ? 'border-white/[0.12] bg-white/[0.07] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]'
                    : 'border-transparent text-zinc-400 hover:bg-white/[0.035] hover:text-zinc-200'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 font-mono text-[10px] tracking-wide text-zinc-500 uppercase">
                    <span>Ch. {cs.chapterIndex + 1}</span>
                    {cs.failedCount > 0 && (
                      <span
                        className="h-1.5 w-1.5 rounded-full bg-rose-400"
                        title={`${cs.failedCount} question(s) ratée(s)`}
                      />
                    )}
                  </span>
                  <span
                    className={`flex items-center gap-1 font-mono text-[11px] font-medium tabular-nums ${
                      isComplete
                        ? 'text-emerald-400'
                        : cs.failedCount > 0
                          ? 'text-rose-300'
                          : cs.masteryScore > 0
                            ? 'text-indigo-300'
                            : 'text-zinc-500'
                    }`}
                  >
                    {isComplete && <CheckCircle2 className="h-3 w-3" />}
                    {cs.masteryScore}%
                  </span>
                </div>

                <span className="line-clamp-2 text-xs leading-snug font-medium">
                  {cs.chapter.title}
                </span>

                {/* Mini mastery bar */}
                <div className="h-1 w-full overflow-hidden rounded-full bg-white/[0.06]">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      isComplete
                        ? 'bg-emerald-400'
                        : cs.failedCount > 0
                          ? 'bg-rose-400'
                          : 'bg-[#6E7BF2]'
                    }`}
                    style={{ width: `${cs.masteryScore}%` }}
                  />
                </div>
              </button>
            );
          })}
        </nav>
      </div>
    </aside>
  );
}
