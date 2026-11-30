import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  CircleDot,
  Play,
  Search,
  Sparkles,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { getQuestionProgress, isQuestionAcquired } from '../engine/mastery';
import type { ChapterStats, ConceptStats, ProgressMap } from '../types/course';
import { RichText } from './RichText';

interface SyntheseViewProps {
  chapters: ChapterStats[];
  selectedChapter: ChapterStats;
  progressMap: ProgressMap;
  highlightedConceptId: string | null;
  onSelectChapter: (chapterId: string) => void;
  onTrainChapter: (chapterId: string) => void;
  onTrainConcept: (chapterId: string, conceptId: string) => void;
}

function getStatusBadge(cs: ConceptStats) {
  switch (cs.status) {
    case 'mastered':
      return {
        label: 'Maîtrisé',
        classes: 'border-emerald-500/30 bg-emerald-500/12 text-emerald-300',
        bar: 'bg-emerald-400',
      };
    case 'critical':
      return {
        label: 'À retravailler',
        classes: 'border-rose-500/30 bg-rose-500/12 text-rose-300',
        bar: 'bg-rose-400',
      };
    case 'assisted':
      return {
        label: 'Avec aide',
        classes: 'border-amber-500/30 bg-amber-500/12 text-amber-300',
        bar: 'bg-amber-400',
      };
    case 'progressing':
      return {
        label: 'En progression',
        classes: 'border-[#6E7BF2]/35 bg-[#6E7BF2]/15 text-indigo-200',
        bar: 'bg-[#6E7BF2]',
      };
    case 'weak':
      return {
        label: 'Fragile',
        classes: 'border-amber-500/25 bg-amber-500/10 text-amber-200',
        bar: 'bg-amber-400',
      };
    default:
      return {
        label: 'Non testé',
        classes: 'border-white/[0.1] bg-white/[0.04] text-zinc-400',
        bar: 'bg-zinc-600',
      };
  }
}

export function SyntheseView({
  chapters,
  selectedChapter,
  progressMap,
  highlightedConceptId,
  onSelectChapter,
  onTrainChapter,
  onTrainConcept,
}: SyntheseViewProps) {
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    if (!highlightedConceptId) return;
    const el = document.getElementById(`concept-${highlightedConceptId}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [highlightedConceptId, selectedChapter.chapter.id]);

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const visibleConcepts = normalizedQuery
    ? selectedChapter.concepts.filter((cs) => {
        const haystack = [
          cs.concept.title,
          cs.concept.summary,
          ...cs.concept.key_points,
          ...cs.concept.exam_traps,
        ]
          .join(' ')
          .toLowerCase();
        return haystack.includes(normalizedQuery);
      })
    : selectedChapter.concepts;

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-6 sm:px-6 lg:py-8">
      {/* Mobile / Tablet Chapter Selector Pills (< lg) */}
      <div className="mb-5 flex gap-1.5 overflow-x-auto pb-1 lg:hidden">
        {chapters.map((cs) => {
          const active = cs.chapter.id === selectedChapter.chapter.id;
          return (
            <button
              key={cs.chapter.id}
              type="button"
              onClick={() => onSelectChapter(cs.chapter.id)}
              className={`flex shrink-0 items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                active
                  ? 'border-[#6E7BF2]/40 bg-[#6E7BF2]/18 text-white'
                  : 'border-white/[0.08] bg-[#13141B] text-zinc-400 hover:text-zinc-200'
              }`}
            >
              <span className="font-mono text-[10px]">Ch.{cs.chapterIndex + 1}</span>
              <span className="font-mono text-[10px] opacity-80">{cs.masteryScore}%</span>
            </button>
          );
        })}
      </div>

      {/* Chapter Hero Header */}
      <header className="mb-6 border-b border-white/[0.08] pb-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="inline-flex items-center gap-1.5 rounded-md border border-white/[0.08] bg-white/[0.04] px-2 py-0.5 font-mono text-[11px] font-medium text-indigo-300">
            Chapitre {selectedChapter.chapterIndex + 1} / {chapters.length}
          </span>

          <div className="flex items-center gap-2">
            <span className="font-mono text-xs text-zinc-400 tabular-nums">
              {selectedChapter.acquiredCount}/{selectedChapter.totalQuestions} questions acquises
            </span>
            <button
              type="button"
              onClick={() => onTrainChapter(selectedChapter.chapter.id)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#5E6AD2] px-3 py-1.5 text-xs font-medium text-white shadow-[0_1px_12px_rgba(94,106,210,0.4),inset_0_1px_0_rgba(255,255,255,0.2)] transition hover:bg-[#6E7BF2]"
            >
              <Play className="h-3 w-3 fill-current" />
              <span>S'entraîner sur ce chapitre</span>
            </button>
          </div>
        </div>

        <h2 className="mt-3 text-xl font-semibold tracking-tight text-white sm:text-2xl">
          {selectedChapter.chapter.title}
        </h2>

        {/* Chapter Mastery Bar + Search */}
        <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-1 items-center gap-3">
            <div className="h-1.5 max-w-[220px] flex-1 overflow-hidden rounded-full bg-white/[0.07]">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  selectedChapter.masteryScore === 100
                    ? 'bg-emerald-400'
                    : selectedChapter.failedCount > 0
                      ? 'bg-rose-400'
                      : 'bg-[#6E7BF2]'
                }`}
                style={{ width: `${selectedChapter.masteryScore}%` }}
              />
            </div>
            <span className="font-mono text-xs font-medium text-zinc-300 tabular-nums">
              {selectedChapter.masteryScore}% maîtrisé
            </span>
          </div>

          <div className="relative w-full sm:w-56">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filtrer ce chapitre..."
              className="w-full rounded-lg border border-white/[0.08] bg-[#121319] py-1.5 pr-3 pl-8 text-xs text-zinc-200 placeholder:text-zinc-500 transition focus:border-[#6E7BF2]/50 focus:outline-none"
            />
          </div>
        </div>
      </header>

      {/* Concept Cards */}
      {visibleConcepts.length === 0 ? (
        <div className="rounded-xl border border-white/[0.07] bg-[#121319] p-8 text-center">
          <p className="text-sm text-zinc-400">
            Aucun concept ne correspond à « {searchQuery} » dans ce chapitre.
          </p>
          <button
            type="button"
            onClick={() => setSearchQuery('')}
            className="mt-3 text-xs font-medium text-indigo-400 hover:text-indigo-300"
          >
            Effacer le filtre
          </button>
        </div>
      ) : (
        <div className="space-y-5">
          {visibleConcepts.map((cs, idx) => {
            const badge = getStatusBadge(cs);
            const isHighlighted = highlightedConceptId === cs.concept.id;

            return (
              <article
                key={cs.concept.id}
                id={`concept-${cs.concept.id}`}
                className={`surface-card animate-fade-up rounded-2xl p-5 transition-all sm:p-6 ${
                  isHighlighted
                    ? 'animate-pulse-ring border-[#6E7BF2]/55 ring-1 ring-[#6E7BF2]/40'
                    : 'hover:border-white/[0.13]'
                }`}
              >
                {/* Concept Top Row */}
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="mb-1.5 flex items-center gap-2">
                      <span className="font-mono text-[11px] text-zinc-500">
                        {selectedChapter.chapterIndex + 1}.{idx + 1}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium ${badge.classes}`}
                      >
                        {cs.status === 'mastered' && <CheckCircle2 className="h-3 w-3" />}
                        {badge.label}
                      </span>
                    </div>
                    <h3 className="text-base font-semibold tracking-tight text-zinc-100 sm:text-[17px]">
                      {cs.concept.title}
                    </h3>
                  </div>

                  {/* Mastery Score & Linked Question Dots */}
                  <div className="flex shrink-0 flex-col items-end gap-1.5">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-sm font-semibold text-white tabular-nums">
                        {cs.masteryScore}%
                      </span>
                    </div>
                    <div
                      className="flex items-center gap-1"
                      title="État des questions liées à ce concept"
                    >
                      {cs.questionIds.map((qId, qi) => {
                        const qp = getQuestionProgress(progressMap, qId);
                        let dotClass = 'bg-zinc-700';
                        let label = `Question ${qi + 1} : non testée`;
                        if (isQuestionAcquired(qp)) {
                          dotClass = 'bg-emerald-400';
                          label = `Question ${qi + 1} : acquise (2/2)`;
                        } else if (qp.consecutiveMastered === 1) {
                          dotClass = 'bg-[#6E7BF2]';
                          label = `Question ${qi + 1} : 1/2 sans aide`;
                        } else if (qp.lastRating === 'failed') {
                          dotClass = 'bg-rose-400';
                          label = `Question ${qi + 1} : ratée`;
                        } else if (qp.lastRating === 'assisted') {
                          dotClass = 'bg-amber-400';
                          label = `Question ${qi + 1} : réussie avec aide`;
                        }
                        return (
                          <span
                            key={qId}
                            title={label}
                            className={`h-2 w-4 rounded-full transition-colors ${dotClass}`}
                          />
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Summary */}
                {cs.concept.summary && (
                  <div className="mt-4 text-[14.5px] leading-relaxed text-zinc-300">
                    <RichText content={cs.concept.summary} />
                  </div>
                )}

                {/* Key Points */}
                {cs.concept.key_points.length > 0 && (
                  <div className="mt-5 rounded-xl border border-white/[0.06] bg-[#0D0E13]/85 p-4">
                    <div className="mb-2.5 flex items-center gap-1.5 text-[11px] font-semibold tracking-wider text-indigo-300 uppercase">
                      <Sparkles className="h-3.5 w-3.5" />
                      <span>Points clés</span>
                    </div>
                    <ul className="space-y-2">
                      {cs.concept.key_points.map((point, pi) => (
                        <li
                          key={pi}
                          className="flex items-start gap-2.5 text-[14px] leading-relaxed text-zinc-200"
                        >
                          <CircleDot className="mt-1.5 h-3 w-3 shrink-0 text-[#6E7BF2]" />
                          <div className="min-w-0 flex-1">
                            <RichText content={point} />
                          </div>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Exam Traps Alert Box */}
                {cs.concept.exam_traps.length > 0 && (
                  <div className="mt-4 rounded-xl border border-amber-500/25 bg-amber-500/[0.06] p-4">
                    <div className="mb-2 flex items-center gap-2 text-[11px] font-semibold tracking-wider text-amber-300 uppercase">
                      <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-400" />
                      <span>Pièges d'examen</span>
                    </div>
                    <ul className="space-y-2">
                      {cs.concept.exam_traps.map((trap, ti) => (
                        <li
                          key={ti}
                          className="flex items-start gap-2 text-[13.5px] leading-relaxed text-amber-100/90"
                        >
                          <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-400/80" />
                          <div className="min-w-0 flex-1">
                            <RichText content={trap} />
                          </div>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Concept Card Footer */}
                {cs.totalQuestions > 0 && (
                  <div className="mt-5 flex items-center justify-between border-t border-white/[0.06] pt-3.5">
                    <span className="font-mono text-[11px] text-zinc-500 tabular-nums">
                      {cs.acquiredCount}/{cs.totalQuestions} question
                      {cs.totalQuestions > 1 ? 's' : ''} acquise
                      {cs.acquiredCount > 1 ? 's' : ''} sans aide
                      {cs.inProgressCount > 0 ? ` · ${cs.inProgressCount} en cours (1/2)` : ''}
                    </span>

                    <button
                      type="button"
                      onClick={() => onTrainConcept(cs.chapterId, cs.concept.id)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.08] bg-white/[0.03] px-2.5 py-1 text-xs font-medium text-zinc-300 transition hover:border-[#6E7BF2]/40 hover:bg-[#6E7BF2]/15 hover:text-white"
                    >
                      <span>S'entraîner sur ce concept</span>
                      <ArrowRight className="h-3 w-3" />
                    </button>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
