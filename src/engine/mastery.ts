import type {
  ChapterStats,
  ConceptStats,
  ConceptStatus,
  CourseData,
  EnrichedQuestion,
  GlobalStats,
  ProgressMap,
  QuestionProgress,
  Rating,
} from '../types/course';

export const REQUIRED_CONSECUTIVE_MASTERIES = 2;

export function createInitialProgress(questionId: string): QuestionProgress {
  return {
    questionId,
    consecutiveMastered: 0,
    consecutiveFailed: 0,
    attempts: 0,
    failedCount: 0,
    assistedCount: 0,
    masteredCount: 0,
    lastRating: null,
    lastReviewedAt: null,
  };
}

export function getQuestionProgress(
  progressMap: ProgressMap,
  questionId: string,
): QuestionProgress {
  return progressMap[questionId] ?? createInitialProgress(questionId);
}

export function isQuestionAcquired(progress: QuestionProgress): boolean {
  return progress.consecutiveMastered >= REQUIRED_CONSECUTIVE_MASTERIES;
}

export function applyQuestionRating(
  progressMap: ProgressMap,
  questionId: string,
  rating: Rating,
  now = Date.now(),
): ProgressMap {
  const prev = getQuestionProgress(progressMap, questionId);

  let next: QuestionProgress;
  if (rating === 'mastered') {
    next = {
      ...prev,
      consecutiveMastered: prev.consecutiveMastered + 1,
      consecutiveFailed: 0,
      attempts: prev.attempts + 1,
      masteredCount: prev.masteredCount + 1,
      lastRating: 'mastered',
      lastReviewedAt: now,
    };
  } else if (rating === 'assisted') {
    next = {
      ...prev,
      consecutiveMastered: 0,
      consecutiveFailed: 0,
      attempts: prev.attempts + 1,
      assistedCount: prev.assistedCount + 1,
      lastRating: 'assisted',
      lastReviewedAt: now,
    };
  } else {
    // 'failed'
    next = {
      ...prev,
      consecutiveMastered: 0,
      consecutiveFailed: prev.consecutiveFailed + 1,
      attempts: prev.attempts + 1,
      failedCount: prev.failedCount + 1,
      lastRating: 'failed',
      lastReviewedAt: now,
    };
  }

  return {
    ...progressMap,
    [questionId]: next,
  };
}

/**
 * Mastery contribution of a single question:
 * - 2+ consecutive unassisted masteries -> 100 pts (Acquired)
 * - 1 consecutive unassisted mastery -> 50 pts (In progress 1/2)
 * - Assisted -> 0 pts (Explicitly does NOT count as mastered)
 * - Unseen -> 0 pts
 * - Active failure -> negative penalty (-15, -25, -35) that lowers the concept's score
 */
export function getQuestionRawPoints(progress: QuestionProgress): number {
  if (progress.consecutiveMastered >= REQUIRED_CONSECUTIVE_MASTERIES) {
    return 100;
  }
  if (progress.consecutiveMastered === 1) {
    return 50;
  }
  if (progress.lastRating === 'failed') {
    const streak = Math.max(1, progress.consecutiveFailed);
    return -Math.min(35, 15 + (streak - 1) * 10);
  }
  return 0;
}

export function flattenCourseQuestions(course: CourseData): EnrichedQuestion[] {
  const result: EnrichedQuestion[] = [];
  course.chapters.forEach((chapter, chapterIndex) => {
    const conceptTitleMap = new Map(chapter.concepts.map((c) => [c.id, c.title]));
    chapter.questions.forEach((q) => {
      result.push({
        ...q,
        chapterId: chapter.id,
        chapterTitle: chapter.title,
        chapterIndex,
        conceptTitle: conceptTitleMap.get(q.concept_id) ?? 'Concept',
      });
    });
  });
  return result;
}

function deriveConceptStatus(
  masteryScore: number,
  totalQuestions: number,
  acquiredCount: number,
  failedCount: number,
  assistedCount: number,
  unseenCount: number,
): ConceptStatus {
  if (totalQuestions > 0 && acquiredCount === totalQuestions) return 'mastered';
  if (failedCount > 0) return 'critical';
  if (totalQuestions > 0 && unseenCount === totalQuestions) return 'new';
  if (assistedCount > 0 && masteryScore < 40) return 'assisted';
  if (masteryScore < 50) return 'weak';
  return 'progressing';
}

export function computeGlobalStats(
  course: CourseData,
  progressMap: ProgressMap,
): GlobalStats {
  let totalQuestions = 0;
  let acquiredQuestions = 0;
  let remainingValidations = 0;
  let inProgressQuestions = 0;
  let assistedQuestions = 0;
  let failedQuestions = 0;
  let unseenQuestions = 0;
  let totalAttempts = 0;
  let globalRawPoints = 0;

  const chapterStats: ChapterStats[] = [];
  const allConceptStats: ConceptStats[] = [];

  course.chapters.forEach((chapter, chapterIndex) => {
    const questionsByConcept = new Map<string, string[]>();
    chapter.concepts.forEach((c) => questionsByConcept.set(c.id, []));

    let chapTotal = 0;
    let chapAcquired = 0;
    let chapInProgress = 0;
    let chapFailed = 0;
    let chapRawPoints = 0;

    chapter.questions.forEach((q) => {
      const list = questionsByConcept.get(q.concept_id);
      if (list) {
        list.push(q.id);
      }

      const p = getQuestionProgress(progressMap, q.id);
      const pts = getQuestionRawPoints(p);

      chapTotal += 1;
      chapRawPoints += pts;
      totalQuestions += 1;
      globalRawPoints += pts;
      totalAttempts += p.attempts;

      const cappedMasteries = Math.min(REQUIRED_CONSECUTIVE_MASTERIES, p.consecutiveMastered);
      remainingValidations += REQUIRED_CONSECUTIVE_MASTERIES - cappedMasteries;

      if (isQuestionAcquired(p)) {
        chapAcquired += 1;
        acquiredQuestions += 1;
      } else if (p.consecutiveMastered === 1) {
        chapInProgress += 1;
        inProgressQuestions += 1;
      } else if (p.lastRating === 'failed') {
        chapFailed += 1;
        failedQuestions += 1;
      } else if (p.lastRating === 'assisted') {
        assistedQuestions += 1;
      } else {
        unseenQuestions += 1;
      }
    });

    const conceptStatsList: ConceptStats[] = chapter.concepts.map((concept) => {
      const qIds = questionsByConcept.get(concept.id) ?? [];
      let cAcquired = 0;
      let cInProgress = 0;
      let cAssisted = 0;
      let cFailed = 0;
      let cUnseen = 0;
      let cTotalFailuresHistorical = 0;
      let cRawPoints = 0;

      qIds.forEach((qId) => {
        const p = getQuestionProgress(progressMap, qId);
        cRawPoints += getQuestionRawPoints(p);
        cTotalFailuresHistorical += p.failedCount;

        if (isQuestionAcquired(p)) {
          cAcquired += 1;
        } else if (p.consecutiveMastered === 1) {
          cInProgress += 1;
        } else if (p.lastRating === 'failed') {
          cFailed += 1;
        } else if (p.lastRating === 'assisted') {
          cAssisted += 1;
        } else {
          cUnseen += 1;
        }
      });

      const count = qIds.length;
      const rawAverage = count > 0 ? cRawPoints / count : 0;
      const masteryScore = count > 0 ? Math.max(0, Math.min(100, Math.round(rawAverage))) : 0;

      // Lower weaknessRankScore = higher priority to review:
      // Active failures dominate first, then assisted-only concepts, then lower mastery scores,
      // with historical failure counts breaking ties so historically fragile concepts stay visible.
      const weaknessRankScore =
        rawAverage - cFailed * 25 - cAssisted * 6 - Math.min(10, cTotalFailuresHistorical * 1.5);

      const status = deriveConceptStatus(
        masteryScore,
        count,
        cAcquired,
        cFailed,
        cAssisted,
        cUnseen,
      );

      const stat: ConceptStats = {
        concept,
        chapterId: chapter.id,
        chapterTitle: chapter.title,
        chapterIndex,
        questionIds: qIds,
        totalQuestions: count,
        acquiredCount: cAcquired,
        inProgressCount: cInProgress,
        assistedCount: cAssisted,
        failedCount: cFailed,
        unseenCount: cUnseen,
        totalFailuresHistorical: cTotalFailuresHistorical,
        masteryScore,
        weaknessRankScore,
        status,
      };
      allConceptStats.push(stat);
      return stat;
    });

    const chapMasteryScore =
      chapTotal > 0 ? Math.max(0, Math.min(100, Math.round(chapRawPoints / chapTotal))) : 0;

    chapterStats.push({
      chapter,
      chapterIndex,
      totalQuestions: chapTotal,
      acquiredCount: chapAcquired,
      inProgressCount: chapInProgress,
      failedCount: chapFailed,
      masteryScore: chapMasteryScore,
      concepts: conceptStatsList,
    });
  });

  const globalMasteryPercent =
    totalQuestions > 0
      ? Math.max(0, Math.min(100, Math.round(globalRawPoints / totalQuestions)))
      : 0;

  // Priority list of weakest concepts (exclude already 100% mastered concepts)
  const weakestConcepts = [...allConceptStats]
    .filter((cs) => cs.totalQuestions > 0 && cs.acquiredCount < cs.totalQuestions)
    .sort((a, b) => {
      if (a.weaknessRankScore !== b.weaknessRankScore) {
        return a.weaknessRankScore - b.weaknessRankScore;
      }
      if (a.masteryScore !== b.masteryScore) {
        return a.masteryScore - b.masteryScore;
      }
      return a.chapterIndex - b.chapterIndex;
    });

  return {
    totalQuestions,
    acquiredQuestions,
    remainingUnassistedQuestions: totalQuestions - acquiredQuestions,
    remainingValidations,
    inProgressQuestions,
    assistedQuestions,
    failedQuestions,
    unseenQuestions,
    globalMasteryPercent,
    totalAttempts,
    chapterStats,
    allConceptStats,
    weakestConcepts,
  };
}
