import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Flame,
  Play,
  Target,
} from 'lucide-react';
import { useState } from 'react';
import type { ConceptStats, GlobalStats } from '../types/course';

interface WeakPointsDashboardProps {
  stats: GlobalStats;
  isWeakPointsActive: boolean;
  onStartWeakPointsTraining: () => void;
  onFocusConceptInSynthesis: (chapterId: string, conceptId: string) => void;
  onDrillConcept: (chapterId: string, conceptId: string) => void;
}

function ConceptPriorityRow({
  cs,
  index,
  onFocusConceptInSynthesis,
  onDrillConcept,
}: {
  cs: ConceptStats;
  index: number;
  onFocusConceptInSynthesis: (chapterId: string, conceptId: string) => void;
  onDrillConcept: (chapterId: string, conceptId: string) => void;
}) {
  const hasFailures = cs.failedCount > 0;
  const hasAssisted = cs.assistedCount > 0;

  return (
    <div className="group rounded-lg border border-white/[0.06] bg-[#13141B]/90 p-2.5 transition hover:border-white/[0.14] hover:bg-[#181922]">
      <div className="flex items-start justify-between gap-2">
        <button
          type="button"
          onClick={() => onFocusConceptInSynthesis(cs.chapterId, cs.concept.id)}
          className="min-w-0 flex-1 text-left"
          title="Ouvrir ce concept dans la Vue Synthèse"
        >
          <div className="mb-1 flex items-center gap-1.5">
            <span className="font-mono text-[10px] text-zinc-500 tabular-nums">
              #{index + 1}
            </span>
            <span className="rounded bg-white/[0.05] px-1.5 py-0.5 font-mono text-[10px] text-zinc-400">
              Ch.{cs.chapterIndex + 1}
            </span>
            {hasFailures && (
              <span className="inline-flex items-center gap-0.5 rounded bg-rose-500/15 px-1.5 py-0.5 text-[10px] font-medium text-rose-300">
                <AlertTriangle className="h-2.5 w-2.5" />
                {cs.failedCount} ratée{cs.failedCount > 1 ? 's' : ''}
              </span>
            )}
            {!hasFailures && hasAssisted && (
              <span className="rounded bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-medium text-amber-300">
                Avec aide
              </span>
            )}
          </div>
          <p className="line-clamp-2 text-xs leading-snug font-medium text-zinc-200 transition group-hover:text-white">
            {cs.concept.title}
          </p>
        </button>

        <div className="flex shrink-0 flex-col items-end gap-1.5">
          <span
            className={`font-mono text-xs font-semibold tabular-nums ${
              hasFailures
                ? 'text-rose-400'
                : cs.masteryScore === 0
                  ? 'text-zinc-400'
                  : cs.masteryScore < 50
                    ? 'text-amber-300'
                    : 'text-indigo-300'
            }`}
          >
            {cs.masteryScore}%
          </span>
          <button
            type="button"
            onClick={() => onDrillConcept(cs.chapterId, cs.concept.id)}
            title="S'entraîner sur ce concept"
            className="flex h-6 w-6 items-center justify-center rounded-md border border-white/[0.08] bg-white/[0.04] text-zinc-400 transition hover:border-[#6E7BF2]/50 hover:bg-[#6E7BF2]/20 hover:text-indigo-200"
          >
            <Play className="h-3 w-3 fill-current" />
          </button>
        </div>
      </div>

      {/* Progress bar + question count */}
      <div className="mt-2 flex items-center gap-2">
        <div className="h-1 flex-1 overflow-hidden rounded-full bg-white/[0.06]">
          <div
            className={`h-full rounded-full transition-all duration-300 ${
              hasFailures
                ? 'bg-rose-400'
                : hasAssisted
                  ? 'bg-amber-400'
                  : 'bg-[#6E7BF2]'
            }`}
            style={{ width: `${Math.max(cs.masteryScore, hasFailures ? 6 : 0)}%` }}
          />
        </div>
        <span className="font-mono text-[10px] text-zinc-500 tabular-nums">
          {cs.acquiredCount}/{cs.totalQuestions}
        </span>
      </div>
    </div>
  );
}

export function WeakPointsDashboard({
  stats,
  isWeakPointsActive,
  onStartWeakPointsTraining,
  onFocusConceptInSynthesis,
  onDrillConcept,
}: WeakPointsDashboardProps) {
  const [mobileExpanded, setMobileExpanded] = useState(false);

  const acquiredPct =
    stats.totalQuestions > 0 ? (stats.acquiredQuestions / stats.totalQuestions) * 100 : 0;
  const inProgressPct =
    stats.totalQuestions > 0 ? (stats.inProgressQuestions / stats.totalQuestions) * 100 : 0;
  const failedPct =
    stats.totalQuestions > 0 ? (stats.failedQuestions / stats.totalQuestions) * 100 : 0;

  const topWeakConcepts = stats.weakestConcepts.slice(0, 6);

  // SVG Ring params
  const radius = 26;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (stats.globalMasteryPercent / 100) * circumference;

  return (
    <>
      {/* Mobile / Compact Top Bandeau (< xl) */}
      <section
        aria-label="Dashboard points faibles"
        className="border-b border-white/[0.07] bg-[#0D0E13] px-4 py-3 xl:hidden"
      >
        <div className="mx-auto max-w-4xl">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-4">
              <div>
                <div className="text-[10px] font-medium tracking-wider text-zinc-500 uppercase">
                  Maîtrise globale
                </div>
                <div className="flex items-baseline gap-2">
                  <span className="font-mono text-lg font-semibold text-white tabular-nums">
                    {stats.globalMasteryPercent}%
                  </span>
                  <span className="text-xs text-zinc-400">
                    <strong className="font-mono text-zinc-200 tabular-nums">
                      {stats.remainingUnassistedQuestions}
                    </strong>{' '}
                    restante{stats.remainingUnassistedQuestions > 1 ? 's' : ''} sans aide
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {stats.remainingUnassistedQuestions > 0 && (
                <button
                  type="button"
                  onClick={onStartWeakPointsTraining}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-amber-500/30 bg-amber-500/12 px-2.5 py-1.5 text-xs font-medium text-amber-200 transition hover:bg-amber-500/20"
                >
                  <Flame className="h-3.5 w-3.5 text-amber-400" />
                  <span>Révision ciblée</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setMobileExpanded((prev) => !prev)}
                className="inline-flex items-center gap-1 rounded-lg border border-white/[0.09] bg-white/[0.04] px-2.5 py-1.5 text-xs text-zinc-300 transition hover:bg-white/[0.08]"
              >
                <span>Points faibles ({topWeakConcepts.length})</span>
                {mobileExpanded ? (
                  <ChevronUp className="h-3.5 w-3.5" />
                ) : (
                  <ChevronDown className="h-3.5 w-3.5" />
                )}
              </button>
            </div>
          </div>

          {/* Compact progress bar */}
          <div className="mt-2.5 flex h-1.5 w-full overflow-hidden rounded-full bg-white/[0.06]">
            <div
              className="h-full bg-emerald-400 transition-all duration-300"
              style={{ width: `${acquiredPct}%` }}
            />
            <div
              className="h-full bg-[#6E7BF2] transition-all duration-300"
              style={{ width: `${inProgressPct}%` }}
            />
            <div
              className="h-full bg-rose-400/90 transition-all duration-300"
              style={{ width: `${failedPct}%` }}
            />
          </div>

          {mobileExpanded && (
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              {topWeakConcepts.length === 0 ? (
                <div className="col-span-full flex items-center gap-2 rounded-lg border border-emerald-500/25 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-300">
                  <CheckCircle2 className="h-4 w-4" />
                  Tous les concepts de ce cours sont définitivement acquis !
                </div>
              ) : (
                topWeakConcepts.map((cs, idx) => (
                  <ConceptPriorityRow
                    key={cs.concept.id}
                    cs={cs}
                    index={idx}
                    onFocusConceptInSynthesis={onFocusConceptInSynthesis}
                    onDrillConcept={onDrillConcept}
                  />
                ))
              )}
            </div>
          )}
        </div>
      </section>

      {/* Desktop Right Sidebar (>= xl) */}
      <aside
        aria-label="Dashboard Points Faibles"
        className="hidden w-[316px] shrink-0 border-l border-white/[0.07] bg-[#0C0D11]/70 xl:flex xl:flex-col"
      >
        <div className="sticky top-14 flex h-[calc(100vh-3.5rem)] flex-col overflow-y-auto px-4 py-4">
          <div className="mb-3 flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-[11px] font-semibold tracking-wider text-zinc-400 uppercase">
              <Target className="h-3.5 w-3.5 text-[#818CF8]" />
              Dashboard · Points Faibles
            </span>
          </div>

          {/* Mastery Overview Card */}
          <div className="surface-card rounded-xl p-4">
            <div className="flex items-center gap-4">
              {/* Circular SVG Gauge */}
              <div className="relative flex h-16 w-16 shrink-0 items-center justify-center">
                <svg className="h-16 w-16 -rotate-90" viewBox="0 0 64 64">
                  <circle
                    cx="32"
                    cy="32"
                    r={radius}
                    fill="none"
                    stroke="rgba(255,255,255,0.07)"
                    strokeWidth="5"
                  />
                  <circle
                    cx="32"
                    cy="32"
                    r={radius}
                    fill="none"
                    stroke={
                      stats.globalMasteryPercent === 100
                        ? '#34D399'
                        : stats.failedQuestions > 0 && stats.globalMasteryPercent < 25
                          ? '#FB7185'
                          : '#6E7BF2'
                    }
                    strokeWidth="5"
                    strokeLinecap="round"
                    strokeDasharray={circumference}
                    strokeDashoffset={dashOffset}
                    className="transition-all duration-500 ease-out"
                  />
                </svg>
                <span className="font-mono text-sm font-bold text-white tabular-nums">
                  {stats.globalMasteryPercent}%
                </span>
              </div>

              <div className="min-w-0 flex-1">
                <div className="text-[11px] font-medium text-zinc-400">
                  Maîtrise globale
                </div>
                <div className="mt-1 flex items-baseline gap-1.5">
                  <span className="font-mono text-2xl font-bold tracking-tight text-white tabular-nums">
                    {stats.remainingUnassistedQuestions}
                  </span>
                  <span className="text-xs text-zinc-400">
                    restante{stats.remainingUnassistedQuestions > 1 ? 's' : ''}
                  </span>
                </div>
                <div className="text-[11px] text-zinc-500">
                  à valider sans aide (2×)
                </div>
              </div>
            </div>

            {/* Segmented Bar */}
            <div className="mt-4 flex h-1.5 w-full overflow-hidden rounded-full bg-white/[0.06]">
              <div
                className="h-full bg-emerald-400 transition-all duration-300"
                style={{ width: `${acquiredPct}%` }}
                title={`Acquises : ${stats.acquiredQuestions}`}
              />
              <div
                className="h-full bg-[#6E7BF2] transition-all duration-300"
                style={{ width: `${inProgressPct}%` }}
                title={`En cours (1/2) : ${stats.inProgressQuestions}`}
              />
              <div
                className="h-full bg-rose-400/90 transition-all duration-300"
                style={{ width: `${failedPct}%` }}
                title={`Ratées : ${stats.failedQuestions}`}
              />
            </div>

            {/* Mini Breakdown Stats */}
            <div className="mt-3 grid grid-cols-3 gap-1.5 text-center">
              <div className="rounded-md bg-white/[0.03] px-1.5 py-1.5">
                <div className="font-mono text-xs font-semibold text-emerald-400 tabular-nums">
                  {stats.acquiredQuestions}
                </div>
                <div className="text-[10px] text-zinc-500">Acquises</div>
              </div>
              <div className="rounded-md bg-white/[0.03] px-1.5 py-1.5">
                <div className="font-mono text-xs font-semibold text-indigo-300 tabular-nums">
                  {stats.inProgressQuestions}
                </div>
                <div className="text-[10px] text-zinc-500">En cours 1/2</div>
              </div>
              <div className="rounded-md bg-white/[0.03] px-1.5 py-1.5">
                <div className="font-mono text-xs font-semibold text-rose-400 tabular-nums">
                  {stats.failedQuestions}
                </div>
                <div className="text-[10px] text-zinc-500">Ratées</div>
              </div>
            </div>

            {/* Smart Weak Points Training CTA */}
            {stats.remainingUnassistedQuestions > 0 && (
              <button
                type="button"
                onClick={onStartWeakPointsTraining}
                className={`mt-3.5 flex w-full items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-medium transition ${
                  isWeakPointsActive
                    ? 'border border-amber-500/35 bg-amber-500/15 text-amber-200'
                    : 'bg-[#5E6AD2] text-white shadow-[0_1px_12px_rgba(94,106,210,0.4),inset_0_1px_0_rgba(255,255,255,0.2)] hover:bg-[#6E7BF2]'
                }`}
              >
                <Flame className="h-3.5 w-3.5" />
                <span>
                  {isWeakPointsActive
                    ? 'Mode Points faibles actif'
                    : 'Révision ciblée · Points faibles'}
                </span>
                {!isWeakPointsActive && <ArrowUpRight className="h-3.5 w-3.5 opacity-80" />}
              </button>
            )}
          </div>

          {/* Priority Weak Concepts List */}
          <div className="mt-5 flex-1">
            <div className="mb-2.5 flex items-center justify-between">
              <h2 className="text-[11px] font-semibold tracking-wider text-zinc-400 uppercase">
                À retravailler en priorité
              </h2>
              <span className="font-mono text-[10px] text-zinc-500 tabular-nums">
                {stats.weakestConcepts.length} restant{stats.weakestConcepts.length > 1 ? 's' : ''}
              </span>
            </div>

            {topWeakConcepts.length === 0 ? (
              <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/10 p-4 text-center">
                <CheckCircle2 className="mx-auto mb-2 h-6 w-6 text-emerald-400" />
                <p className="text-xs font-medium text-emerald-200">
                  Maîtrise complète atteinte !
                </p>
                <p className="mt-1 text-[11px] text-emerald-300/75">
                  Toutes les questions ont été validées 2 fois sans aide.
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                {topWeakConcepts.map((cs, idx) => (
                  <ConceptPriorityRow
                    key={cs.concept.id}
                    cs={cs}
                    index={idx}
                    onFocusConceptInSynthesis={onFocusConceptInSynthesis}
                    onDrillConcept={onDrillConcept}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      </aside>
    </>
  );
}
