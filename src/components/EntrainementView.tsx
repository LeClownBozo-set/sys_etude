import {
  AlertCircle,
  BookOpen,
  Check,
  CheckCircle2,
  Eye,
  Flame,
  HelpCircle,
  Layers,
  Lightbulb,
  Lock,
  RefreshCw,
  Sparkles,
  Trophy,
  X,
  XCircle,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import {
  getQuestionProgress,
  isQuestionAcquired,
  REQUIRED_CONSECUTIVE_MASTERIES,
} from '../engine/mastery';
import type { QueueUpdateResult } from '../engine/queue';
import type {
  ChapterStats,
  EnrichedQuestion,
  ProgressMap,
  Rating,
  TrainingFilter,
} from '../types/course';
import { RichText } from './RichText';

interface EntrainementViewProps {
  chapters: ChapterStats[];
  filter: TrainingFilter;
  queue: string[];
  questionById: Map<string, EnrichedQuestion>;
  progressMap: ProgressMap;
  consolidationMode: boolean;
  sessionAnswered: number;
  sessionAcquired: number;
  lastFeedback: QueueUpdateResult | null;
  modalOpen: boolean;
  totalRemainingCourse: number;
  onChangeFilter: (filter: TrainingFilter) => void;
  onRateQuestion: (questionId: string, rating: Rating) => void;
  onStartConsolidation: () => void;
  onOpenConceptInSynthesis: (chapterId: string, conceptId: string) => void;
  onGoToSynthesis: () => void;
}

function getDifficultyBadge(difficulty: string) {
  const norm = difficulty.toLowerCase();
  if (norm === 'facile') {
    return {
      label: 'Facile',
      classes: 'border-emerald-500/25 bg-emerald-500/10 text-emerald-300',
    };
  }
  if (norm === 'difficile') {
    return {
      label: 'Difficile',
      classes: 'border-rose-500/25 bg-rose-500/10 text-rose-300',
    };
  }
  return {
    label: difficulty ? difficulty.charAt(0).toUpperCase() + difficulty.slice(1) : 'Moyen',
    classes: 'border-amber-500/25 bg-amber-500/10 text-amber-300',
  };
}

function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return (
    tag === 'INPUT' ||
    tag === 'TEXTAREA' ||
    tag === 'SELECT' ||
    target.isContentEditable
  );
}

export function EntrainementView({
  chapters,
  filter,
  queue,
  questionById,
  progressMap,
  consolidationMode,
  sessionAnswered,
  sessionAcquired,
  lastFeedback,
  modalOpen,
  totalRemainingCourse,
  onChangeFilter,
  onRateQuestion,
  onStartConsolidation,
  onOpenConceptInSynthesis,
  onGoToSynthesis,
}: EntrainementViewProps) {
  const currentQuestionId = queue[0] ?? null;
  const currentQuestion = currentQuestionId ? questionById.get(currentQuestionId) ?? null : null;
  const currentProgress = currentQuestion
    ? getQuestionProgress(progressMap, currentQuestion.id)
    : null;

  const [showHint, setShowHint] = useState(false);
  const [usedHint, setUsedHint] = useState(false);
  const [showAnswer, setShowAnswer] = useState(false);
  const [pulseRatingBar, setPulseRatingBar] = useState(false);
  const [blockedMasteredNotice, setBlockedMasteredNotice] = useState(false);
  // Card iteration key ensures clean state reset even when the same last question repeats immediately
  const [cardStep, setCardStep] = useState(0);

  // Reset card local UI state whenever the displayed question changes or filter resets
  useEffect(() => {
    setShowHint(false);
    setUsedHint(false);
    setShowAnswer(false);
    setPulseRatingBar(false);
    setBlockedMasteredNotice(false);
  }, [currentQuestionId, cardStep, filter]);

  const handleRevealHint = useCallback(() => {
    if (!currentQuestion || !currentQuestion.hint || showHint || showAnswer) return;
    setShowHint(true);
    setUsedHint(true);
  }, [currentQuestion, showHint, showAnswer]);

  const handleRevealAnswer = useCallback(() => {
    if (!currentQuestion) return;
    if (showAnswer) {
      setPulseRatingBar(true);
      window.setTimeout(() => setPulseRatingBar(false), 650);
      return;
    }
    setShowAnswer(true);
  }, [currentQuestion, showAnswer]);

  const handleSubmitRating = useCallback(
    (rating: Rating) => {
      if (!currentQuestion || !showAnswer) return;
      if (rating === 'mastered' && usedHint) {
        setBlockedMasteredNotice(true);
        setPulseRatingBar(true);
        window.setTimeout(() => setPulseRatingBar(false), 650);
        return;
      }
      onRateQuestion(currentQuestion.id, rating);
      setCardStep((s) => s + 1);
    },
    [currentQuestion, showAnswer, usedHint, onRateQuestion],
  );

  // Full keyboard navigation (Space, H, 1/2/3 including French AZERTY top row & Numpad)
  useEffect(() => {
    if (modalOpen || !currentQuestion) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (isTypingTarget(e.target)) return;

      if (e.code === 'Space' || e.key === ' ') {
        e.preventDefault();
        handleRevealAnswer();
        return;
      }

      if (e.key.toLowerCase() === 'h') {
        if (!showAnswer && !showHint && currentQuestion.hint) {
          e.preventDefault();
          handleRevealHint();
        }
        return;
      }

      if (!showAnswer) return;

      if (e.key === '1' || e.code === 'Digit1' || e.code === 'Numpad1') {
        e.preventDefault();
        handleSubmitRating('failed');
        return;
      }
      if (e.key === '2' || e.code === 'Digit2' || e.code === 'Numpad2') {
        e.preventDefault();
        handleSubmitRating('assisted');
        return;
      }
      if (e.key === '3' || e.code === 'Digit3' || e.code === 'Numpad3') {
        e.preventDefault();
        handleSubmitRating('mastered');
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    modalOpen,
    currentQuestion,
    showAnswer,
    showHint,
    handleRevealAnswer,
    handleRevealHint,
    handleSubmitRating,
  ]);

  // Resolve active concept title if filtered by concept
  const activeConceptInfo =
    filter.type === 'concept'
      ? chapters
          .find((c) => c.chapter.id === filter.chapterId)
          ?.concepts.find((cs) => cs.concept.id === filter.conceptId) ?? null
      : null;

  const selectedChapterValue =
    filter.type === 'chapter' || filter.type === 'concept' ? filter.chapterId : '';

  const feedbackToneClasses =
    lastFeedback?.feedbackTone === 'acquired'
      ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
      : lastFeedback?.feedbackTone === 'progress'
        ? 'border-[#6E7BF2]/35 bg-[#6E7BF2]/12 text-indigo-200'
        : lastFeedback?.feedbackTone === 'assisted'
          ? 'border-amber-500/30 bg-amber-500/10 text-amber-200'
          : 'border-rose-500/30 bg-rose-500/10 text-rose-200';

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col px-4 py-6 sm:px-6 lg:py-8">
      {/* Top Filter & Session Control Bar */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onChangeFilter({ type: 'weak_points' })}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
              filter.type === 'weak_points'
                ? 'border-amber-500/35 bg-amber-500/14 text-amber-200'
                : 'border-white/[0.08] bg-[#13141B] text-zinc-400 hover:border-white/[0.15] hover:text-zinc-200'
            }`}
          >
            <Flame className="h-3.5 w-3.5 text-amber-400" />
            <span>Points faibles</span>
          </button>

          <button
            type="button"
            onClick={() => onChangeFilter({ type: 'all' })}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
              filter.type === 'all'
                ? 'border-[#6E7BF2]/40 bg-[#6E7BF2]/16 text-indigo-200'
                : 'border-white/[0.08] bg-[#13141B] text-zinc-400 hover:border-white/[0.15] hover:text-zinc-200'
            }`}
          >
            <Layers className="h-3.5 w-3.5" />
            <span>Tous</span>
          </button>

          <select
            aria-label="Filtrer par chapitre"
            value={selectedChapterValue}
            onChange={(e) => {
              const val = e.target.value;
              if (!val) {
                onChangeFilter({ type: 'weak_points' });
              } else {
                onChangeFilter({ type: 'chapter', chapterId: val });
              }
            }}
            className={`max-w-[230px] rounded-lg border px-2.5 py-1.5 text-xs font-medium transition focus:border-[#6E7BF2]/50 focus:outline-none ${
              filter.type === 'chapter'
                ? 'border-[#6E7BF2]/40 bg-[#6E7BF2]/15 text-indigo-100'
                : 'border-white/[0.08] bg-[#13141B] text-zinc-300 hover:border-white/[0.15]'
            }`}
          >
            <option value="" className="bg-[#121319] text-zinc-300">
              Filtrer par chapitre...
            </option>
            {chapters.map((cs) => (
              <option key={cs.chapter.id} value={cs.chapter.id} className="bg-[#121319] text-zinc-100">
                Ch.{cs.chapterIndex + 1} — {cs.chapter.title} ({cs.masteryScore}%)
              </option>
            ))}
          </select>

          {activeConceptInfo && (
            <span className="inline-flex max-w-[260px] items-center gap-1.5 rounded-lg border border-[#6E7BF2]/40 bg-[#6E7BF2]/15 px-2.5 py-1.5 text-xs font-medium text-indigo-200">
              <span className="truncate">Concept : {activeConceptInfo.concept.title}</span>
              <button
                type="button"
                onClick={() =>
                  onChangeFilter({ type: 'chapter', chapterId: activeConceptInfo.chapterId })
                }
                className="rounded p-0.5 text-indigo-300 hover:bg-white/10 hover:text-white"
                title="Retirer le filtre de concept"
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          )}
        </div>

        {/* Live Queue Status */}
        <div className="flex items-center gap-2 font-mono text-[11px] text-zinc-400 tabular-nums">
          {consolidationMode && (
            <span className="rounded-full border border-emerald-500/30 bg-emerald-500/12 px-2 py-0.5 font-sans text-[10px] font-medium text-emerald-300">
              Consolidation
            </span>
          )}
          <span className="rounded-md border border-white/[0.07] bg-[#121319] px-2 py-1">
            {queue.length} dans la file
          </span>
          {sessionAnswered > 0 && (
            <span className="hidden text-zinc-500 sm:inline">
              · {sessionAnswered} essai{sessionAnswered > 1 ? 's' : ''}
            </span>
          )}
        </div>
      </div>

      {/* Transient Feedback Banner from Previous Rating */}
      {lastFeedback && (
        <div
          key={`fb-${sessionAnswered}`}
          className={`animate-fade-up mb-4 flex items-center justify-between rounded-lg border px-3 py-2 text-xs font-medium ${feedbackToneClasses}`}
        >
          <span className="flex items-center gap-2">
            {lastFeedback.feedbackTone === 'acquired' && <CheckCircle2 className="h-3.5 w-3.5" />}
            {lastFeedback.feedbackTone === 'progress' && <Sparkles className="h-3.5 w-3.5" />}
            {lastFeedback.feedbackTone === 'assisted' && <HelpCircle className="h-3.5 w-3.5" />}
            {lastFeedback.feedbackTone === 'failed' && <RefreshCw className="h-3.5 w-3.5" />}
            <span>{lastFeedback.feedbackLabel}</span>
          </span>
          {sessionAcquired > 0 && (
            <span className="font-mono text-[11px] opacity-85 tabular-nums">
              +{sessionAcquired} acquise{sessionAcquired > 1 ? 's' : ''} cette session
            </span>
          )}
        </div>
      )}

      {/* Main Question Stage or Completion State */}
      {!currentQuestion || !currentProgress ? (
        <div className="surface-card animate-fade-up flex flex-col items-center justify-center rounded-2xl px-6 py-12 text-center">
          <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-emerald-500/30 bg-emerald-500/12 text-emerald-400">
            <Trophy className="h-7 w-7" />
          </div>
          <h2 className="text-lg font-semibold tracking-tight text-white">
            {totalRemainingCourse === 0
              ? 'Cours intégralement maîtrisé !'
              : 'Toutes les questions de cette sélection sont acquises !'}
          </h2>
          <p className="mt-2 max-w-md text-sm leading-relaxed text-zinc-400">
            Chaque question de ce périmètre a été validée au moins{' '}
            <strong className="text-zinc-200">2 fois consécutives sans aide</strong>.
          </p>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
            {totalRemainingCourse > 0 && filter.type !== 'weak_points' && (
              <button
                type="button"
                onClick={() => onChangeFilter({ type: 'weak_points' })}
                className="inline-flex items-center gap-2 rounded-lg bg-[#5E6AD2] px-4 py-2 text-xs font-medium text-white shadow-[0_1px_12px_rgba(94,106,210,0.4)] transition hover:bg-[#6E7BF2]"
              >
                <Flame className="h-3.5 w-3.5" />
                <span>Réviser mes autres points faibles ({totalRemainingCourse})</span>
              </button>
            )}

            <button
              type="button"
              onClick={onStartConsolidation}
              className="inline-flex items-center gap-2 rounded-lg border border-white/[0.1] bg-white/[0.04] px-4 py-2 text-xs font-medium text-zinc-200 transition hover:border-white/[0.2] hover:bg-white/[0.08]"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Session de consolidation</span>
            </button>

            <button
              type="button"
              onClick={onGoToSynthesis}
              className="inline-flex items-center gap-2 rounded-lg border border-white/[0.08] bg-transparent px-4 py-2 text-xs font-medium text-zinc-400 transition hover:text-zinc-200"
            >
              <BookOpen className="h-3.5 w-3.5" />
              <span>Retour à la Synthèse</span>
            </button>
          </div>
        </div>
      ) : (
        <article
          key={`${currentQuestion.id}-${cardStep}`}
          className="surface-card animate-fade-up flex flex-col overflow-hidden rounded-2xl"
        >
          {/* Question Card Metadata Header */}
          <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-white/[0.07] bg-white/[0.015] px-5 py-3.5 sm:px-6">
            <div className="flex min-w-0 flex-1 items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  onOpenConceptInSynthesis(
                    currentQuestion.chapterId,
                    currentQuestion.concept_id,
                  )
                }
                title="Voir la fiche de synthèse de ce concept"
                className="group flex min-w-0 items-center gap-2 text-left"
              >
                <span className="shrink-0 rounded border border-white/[0.08] bg-white/[0.04] px-1.5 py-0.5 font-mono text-[10px] font-medium text-zinc-400">
                  Ch.{currentQuestion.chapterIndex + 1}
                </span>
                <span className="truncate text-xs font-medium text-zinc-400 transition group-hover:text-indigo-300">
                  {currentQuestion.conceptTitle}
                </span>
              </button>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              {/* Difficulty Pill */}
              {(() => {
                const diff = getDifficultyBadge(currentQuestion.difficulty);
                return (
                  <span
                    className={`rounded-full border px-2 py-0.5 text-[10px] font-medium ${diff.classes}`}
                  >
                    {diff.label}
                  </span>
                );
              })()}

              {/* Consecutive Unassisted Mastery Indicator (0/2, 1/2, 2/2) */}
              <div
                className="flex items-center gap-1.5 rounded-full border border-white/[0.08] bg-[#0E0F14] px-2.5 py-0.5"
                title="Validations « Maîtrisé sans aide » consécutives (2 requises pour acquérir)"
              >
                <div className="flex items-center gap-1">
                  {[0, 1].map((step) => {
                    const filled = currentProgress.consecutiveMastered > step;
                    return (
                      <span
                        key={step}
                        className={`h-1.5 w-3 rounded-full transition-colors ${
                          filled
                            ? isQuestionAcquired(currentProgress)
                              ? 'bg-emerald-400'
                              : 'bg-[#6E7BF2]'
                            : 'bg-zinc-700'
                        }`}
                      />
                    );
                  })}
                </div>
                <span className="font-mono text-[10px] font-medium text-zinc-300 tabular-nums">
                  {Math.min(
                    REQUIRED_CONSECUTIVE_MASTERIES,
                    currentProgress.consecutiveMastered,
                  )}
                  /{REQUIRED_CONSECUTIVE_MASTERIES}
                </span>
              </div>
            </div>
          </div>

          {/* Question Body */}
          <div className="px-5 py-6 sm:px-7 sm:py-7">
            {/* Assisted Badge when hint used */}
            {usedHint && (
              <div className="mb-4 inline-flex items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-500/12 px-2.5 py-1 text-[11px] font-medium text-amber-200">
                <Lightbulb className="h-3.5 w-3.5 text-amber-400" />
                <span>Indice révélé · Essai automatiquement marqué « avec aide »</span>
              </div>
            )}

            <div className="text-[16px] leading-relaxed font-medium text-zinc-100 sm:text-[17px]">
              <RichText content={currentQuestion.question} />
            </div>

            {/* Revealed Hint Block */}
            {showHint && currentQuestion.hint && (
              <div className="animate-fade-up mt-5 rounded-xl border border-amber-500/25 bg-amber-500/[0.07] p-4">
                <div className="mb-1.5 flex items-center gap-2 text-[11px] font-semibold tracking-wider text-amber-300 uppercase">
                  <Lightbulb className="h-3.5 w-3.5 text-amber-400" />
                  <span>Indice</span>
                </div>
                <div className="text-[14px] leading-relaxed text-amber-100/90">
                  <RichText content={currentQuestion.hint} />
                </div>
              </div>
            )}

            {/* Pre-Reveal Actions */}
            {!showAnswer && (
              <div className="mt-7 flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.06] pt-5">
                {currentQuestion.hint && !showHint ? (
                  <button
                    type="button"
                    onClick={handleRevealHint}
                    className="inline-flex items-center gap-2 rounded-lg border border-white/[0.09] bg-white/[0.03] px-3.5 py-2 text-xs font-medium text-zinc-300 transition hover:border-amber-500/35 hover:bg-amber-500/10 hover:text-amber-200"
                  >
                    <Lightbulb className="h-3.5 w-3.5 text-amber-400" />
                    <span>Besoin d'un indice</span>
                    <kbd className="kbd-key ml-1">H</kbd>
                  </button>
                ) : (
                  <div className="text-xs text-zinc-500">
                    Formulez votre réponse mentalement ou sur papier avant de vérifier.
                  </div>
                )}

                <button
                  type="button"
                  onClick={handleRevealAnswer}
                  className="inline-flex items-center gap-2.5 rounded-lg bg-[#5E6AD2] px-4 py-2.5 text-xs font-semibold text-white shadow-[0_1px_16px_rgba(94,106,210,0.45),inset_0_1px_0_rgba(255,255,255,0.2)] transition hover:bg-[#6E7BF2]"
                >
                  <Eye className="h-3.5 w-3.5" />
                  <span>Voir la correction</span>
                  <kbd className="kbd-key border-white/25 bg-black/25 text-white/90">
                    Espace
                  </kbd>
                </button>
              </div>
            )}

            {/* Revealed Correction & Error Explanation */}
            {showAnswer && (
              <div className="animate-fade-up mt-6 space-y-4 border-t border-white/[0.08] pt-6">
                {/* Answer Block */}
                <div className="rounded-xl border border-emerald-500/22 bg-emerald-500/[0.05] p-4 sm:p-5">
                  <div className="mb-2 flex items-center gap-2 text-[11px] font-semibold tracking-wider text-emerald-300 uppercase">
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                    <span>Correction attendue</span>
                  </div>
                  <div className="text-[14.5px] leading-relaxed text-zinc-100">
                    <RichText content={currentQuestion.answer} />
                  </div>
                </div>

                {/* Common Error Explanation Block */}
                {currentQuestion.error_explanation && (
                  <div className="rounded-xl border border-rose-500/22 bg-rose-500/[0.055] p-4">
                    <div className="mb-1.5 flex items-center gap-2 text-[11px] font-semibold tracking-wider text-rose-300 uppercase">
                      <AlertCircle className="h-3.5 w-3.5 text-rose-400" />
                      <span>Erreurs fréquentes à éviter</span>
                    </div>
                    <div className="text-[13.5px] leading-relaxed text-rose-100/88">
                      <RichText content={currentQuestion.error_explanation} />
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Mandatory 3-Button Self-Evaluation Bar */}
          {showAnswer && (
            <div
              className={`border-t border-white/[0.08] bg-[#0D0E13] px-5 py-4 transition sm:px-7 sm:py-5 ${
                pulseRatingBar ? 'ring-1 ring-[#6E7BF2]/60 ring-inset' : ''
              }`}
            >
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-medium text-zinc-300">
                  Auto-évaluation obligatoire pour passer à la suivante
                </span>
                {blockedMasteredNotice && (
                  <span className="text-[11px] font-medium text-amber-300">
                    Indice utilisé : évaluez avec 1 (Raté) ou 2 (Réussi avec aide)
                  </span>
                )}
              </div>

              <div className="grid gap-2.5 sm:grid-cols-3">
                {/* 1 — Raté */}
                <button
                  type="button"
                  onClick={() => handleSubmitRating('failed')}
                  className="group flex flex-col justify-between rounded-xl border border-rose-500/25 bg-rose-500/[0.07] p-3.5 text-left transition hover:border-rose-500/50 hover:bg-rose-500/[0.14] focus:outline-none focus:ring-2 focus:ring-rose-500/50"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5 text-xs font-semibold text-rose-200">
                      <XCircle className="h-4 w-4 text-rose-400" />
                      <span>Raté</span>
                    </span>
                    <kbd className="kbd-key border-rose-400/30 bg-rose-500/15 text-rose-200">
                      1
                    </kbd>
                  </div>
                  <span className="mt-1.5 text-[11px] leading-snug text-rose-200/70">
                    Revient très vite · baisse le score
                  </span>
                </button>

                {/* 2 — Réussi avec aide */}
                <button
                  type="button"
                  onClick={() => handleSubmitRating('assisted')}
                  className={`group flex flex-col justify-between rounded-xl border p-3.5 text-left transition focus:outline-none focus:ring-2 focus:ring-amber-500/50 ${
                    usedHint
                      ? 'border-amber-400/55 bg-amber-500/[0.14] shadow-[0_0_20px_-6px_rgba(245,158,11,0.35)] hover:bg-amber-500/[0.2]'
                      : 'border-amber-500/25 bg-amber-500/[0.07] hover:border-amber-500/50 hover:bg-amber-500/[0.14]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5 text-xs font-semibold text-amber-200">
                      <HelpCircle className="h-4 w-4 text-amber-400" />
                      <span>Réussi avec aide</span>
                    </span>
                    <kbd className="kbd-key border-amber-400/30 bg-amber-500/15 text-amber-200">
                      2
                    </kbd>
                  </div>
                  <span className="mt-1.5 text-[11px] leading-snug text-amber-200/70">
                    Revient plus tard · non maîtrisée
                  </span>
                </button>

                {/* 3 — Maîtrisé sans aide */}
                <button
                  type="button"
                  disabled={usedHint}
                  onClick={() => handleSubmitRating('mastered')}
                  title={
                    usedHint
                      ? 'Indisponible car un indice a été révélé sur cet essai'
                      : 'Valider cette question sans aide'
                  }
                  className={`group flex flex-col justify-between rounded-xl border p-3.5 text-left transition focus:outline-none ${
                    usedHint
                      ? 'cursor-not-allowed border-white/[0.06] bg-white/[0.02] opacity-45'
                      : 'border-emerald-500/28 bg-emerald-500/[0.08] hover:border-emerald-400/55 hover:bg-emerald-500/[0.15] focus:ring-2 focus:ring-emerald-500/50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`flex items-center gap-1.5 text-xs font-semibold ${
                        usedHint ? 'text-zinc-400' : 'text-emerald-200'
                      }`}
                    >
                      {usedHint ? (
                        <Lock className="h-3.5 w-3.5 text-zinc-500" />
                      ) : (
                        <Check className="h-4 w-4 text-emerald-400" />
                      )}
                      <span>Maîtrisé sans aide</span>
                    </span>
                    <kbd
                      className={`kbd-key ${
                        usedHint
                          ? 'opacity-50'
                          : 'border-emerald-400/30 bg-emerald-500/15 text-emerald-200'
                      }`}
                    >
                      3
                    </kbd>
                  </div>
                  <span
                    className={`mt-1.5 text-[11px] leading-snug ${
                      usedHint ? 'text-zinc-500' : 'text-emerald-200/75'
                    }`}
                  >
                    {usedHint
                      ? 'Indisponible · indice utilisé'
                      : currentProgress.consecutiveMastered + 1 >= REQUIRED_CONSECUTIVE_MASTERIES
                        ? 'Valide 2/2 · Définitivement acquise !'
                        : 'Validation 1/2 · confirmer plus tard'}
                  </span>
                </button>
              </div>
            </div>
          )}
        </article>
      )}

      {/* Subtle Keyboard Footer Bar */}
      {currentQuestion && (
        <div className="mt-4 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-[11px] text-zinc-500">
          <span className="inline-flex items-center gap-1.5">
            <kbd className="kbd-key">H</kbd> Indice
          </span>
          <span className="inline-flex items-center gap-1.5">
            <kbd className="kbd-key">Espace</kbd> Voir correction
          </span>
          <span className="inline-flex items-center gap-1.5">
            <kbd className="kbd-key">1</kbd>
            <kbd className="kbd-key">2</kbd>
            <kbd className="kbd-key">3</kbd> Noter et avancer
          </span>
        </div>
      )}
    </div>
  );
}
