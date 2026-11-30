import type {
  CourseData,
  EnrichedQuestion,
  GlobalStats,
  ProgressMap,
  Rating,
  TrainingFilter,
} from '../types/course';
import {
  flattenCourseQuestions,
  getQuestionProgress,
  isQuestionAcquired,
  REQUIRED_CONSECUTIVE_MASTERIES,
} from './mastery';

const DIFFICULTY_ORDER: Record<string, number> = {
  facile: 0,
  moyen: 1,
  difficile: 2,
};

function difficultyRank(diff: string): number {
  return DIFFICULTY_ORDER[diff.toLowerCase()] ?? 1;
}

export function getFilteredQuestions(
  course: CourseData,
  filter: TrainingFilter,
): EnrichedQuestion[] {
  const all = flattenCourseQuestions(course);
  if (filter.type === 'chapter') {
    return all.filter((q) => q.chapterId === filter.chapterId);
  }
  if (filter.type === 'concept') {
    return all.filter(
      (q) => q.chapterId === filter.chapterId && q.concept_id === filter.conceptId,
    );
  }
  return all;
}

/**
 * Builds the active training queue for a given filter.
 * By default includes only non-acquired questions (consecutiveMastered < 2).
 * When `includeAcquired` is true (consolidation mode), includes all matching questions.
 */
export function buildTrainingQueue(
  course: CourseData,
  progressMap: ProgressMap,
  stats: GlobalStats,
  filter: TrainingFilter,
  includeAcquired = false,
): string[] {
  const candidates = getFilteredQuestions(course, filter).filter((q) => {
    if (includeAcquired) return true;
    return !isQuestionAcquired(getQuestionProgress(progressMap, q.id));
  });

  if (candidates.length === 0) return [];

  const conceptRankMap = new Map(
    stats.allConceptStats.map((cs) => [cs.concept.id, cs.weaknessRankScore]),
  );

  if (filter.type === 'weak_points') {
    return [...candidates]
      .sort((a, b) => {
        const pa = getQuestionProgress(progressMap, a.id);
        const pb = getQuestionProgress(progressMap, b.id);

        // Priority bucket:
        // 0 = recently failed
        // 1 = assisted (needed help)
        // 2 = unseen from weak concept / general unseen
        // 3 = 1/2 mastered (needs 2nd consecutive confirmation)
        // 4 = acquired (only in consolidation mode)
        const bucket = (p: ReturnType<typeof getQuestionProgress>) => {
          if (p.lastRating === 'failed') return 0;
          if (p.lastRating === 'assisted') return 1;
          if (p.attempts === 0) return 2;
          if (p.consecutiveMastered === 1) return 3;
          return 4;
        };

        const ba = bucket(pa);
        const bb = bucket(pb);
        if (ba !== bb) return ba - bb;

        // Within same bucket, prioritize weakest concepts first
        const ca = conceptRankMap.get(a.concept_id) ?? 0;
        const cb = conceptRankMap.get(b.concept_id) ?? 0;
        if (ca !== cb) return ca - cb;

        // More historical failures first
        if (pa.failedCount !== pb.failedCount) return pb.failedCount - pa.failedCount;

        // Older review first (spaced recall)
        const ta = pa.lastReviewedAt ?? 0;
        const tb = pb.lastReviewedAt ?? 0;
        if (ta !== tb) return ta - tb;

        // Natural progression by chapter & difficulty
        if (a.chapterIndex !== b.chapterIndex) return a.chapterIndex - b.chapterIndex;
        return difficultyRank(a.difficulty) - difficultyRank(b.difficulty);
      })
      .map((q) => q.id);
  }

  // Chapter, Concept, or All mode:
  // Put failed/assisted items slightly earlier, then natural chapter & difficulty order,
  // with 1/2-validated items after unseen items so confirmation is spaced out.
  return [...candidates]
    .sort((a, b) => {
      const pa = getQuestionProgress(progressMap, a.id);
      const pb = getQuestionProgress(progressMap, b.id);

      const priority = (p: ReturnType<typeof getQuestionProgress>) => {
        if (p.lastRating === 'failed') return 0;
        if (p.lastRating === 'assisted') return 1;
        if (p.attempts === 0) return 2;
        if (p.consecutiveMastered === 1) return 3;
        return 4;
      };

      const prioA = priority(pa);
      const prioB = priority(pb);
      if (prioA !== prioB) return prioA - prioB;

      if (a.chapterIndex !== b.chapterIndex) return a.chapterIndex - b.chapterIndex;
      return difficultyRank(a.difficulty) - difficultyRank(b.difficulty);
    })
    .map((q) => q.id);
}

export interface QueueUpdateResult {
  nextQueue: string[];
  feedbackLabel: string;
  feedbackTone: 'failed' | 'assisted' | 'progress' | 'acquired';
  requeuedAtOffset: number | null;
}

/**
 * Updates the active session queue after rating the front question:
 * - 'failed' (1): reinserts VERY SOON (after 1-2 questions)
 * - 'assisted' (2): reinserts LATER in the session (roughly 55-65% down, >= 4 questions when possible)
 * - 'mastered' (3):
 *     * 1/2 consecutive: reinserts near the END of the session for spaced 2nd validation
 *     * 2/2 consecutive: ACQUIRED — removed from the session queue!
 */
export function advanceQueueAfterRating(
  currentQueue: string[],
  questionId: string,
  rating: Rating,
  newConsecutiveMastered: number,
): QueueUpdateResult {
  const rest = currentQueue.filter((id) => id !== questionId);

  if (rating === 'failed') {
    const offset = rest.length === 0 ? 0 : rest.length === 1 ? 1 : rest.length === 2 ? 1 : 2;
    const nextQueue = [...rest];
    nextQueue.splice(offset, 0, questionId);

    const feedbackLabel =
      offset === 0
        ? 'Dernière question — nouvel essai immédiat'
        : `Reprogrammée très vite (dans ${offset} question${offset > 1 ? 's' : ''})`;

    return {
      nextQueue,
      feedbackLabel,
      feedbackTone: 'failed',
      requeuedAtOffset: offset,
    };
  }

  if (rating === 'assisted') {
    const offset =
      rest.length === 0
        ? 0
        : Math.min(rest.length, Math.max(Math.min(4, rest.length), Math.ceil(rest.length * 0.58)));
    const nextQueue = [...rest];
    nextQueue.splice(offset, 0, questionId);

    const feedbackLabel =
      offset === 0
        ? 'À retenter sans aide — non comptée comme maîtrisée'
        : `Reprogrammée plus tard (+${offset} question${offset > 1 ? 's' : ''}) · non maîtrisée`;

    return {
      nextQueue,
      feedbackLabel,
      feedbackTone: 'assisted',
      requeuedAtOffset: offset,
    };
  }

  // rating === 'mastered'
  if (newConsecutiveMastered >= REQUIRED_CONSECUTIVE_MASTERIES) {
    return {
      nextQueue: rest,
      feedbackLabel: 'Question définitivement acquise (2/2 sans aide)',
      feedbackTone: 'acquired',
      requeuedAtOffset: null,
    };
  }

  // 1st consecutive unassisted mastery -> comes back near the end of the session for confirmation
  const offset =
    rest.length === 0
      ? 0
      : Math.min(rest.length, Math.max(Math.min(7, rest.length), Math.ceil(rest.length * 0.85)));
  const nextQueue = [...rest];
  nextQueue.splice(offset, 0, questionId);

  const feedbackLabel =
    offset === 0
      ? 'Validation 1/2 sans aide — confirmez une 2e fois pour acquérir'
      : `Validation 1/2 sans aide — confirmation prévue dans ${offset} question${offset > 1 ? 's' : ''}`;

  return {
    nextQueue,
    feedbackLabel,
    feedbackTone: 'progress',
    requeuedAtOffset: offset,
  };
}
