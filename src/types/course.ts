export interface Concept {
  id: string;
  title: string;
  summary: string;
  key_points: string[];
  exam_traps: string[];
}

export interface Question {
  id: string;
  concept_id: string;
  difficulty: string;
  question: string;
  hint: string;
  answer: string;
  error_explanation: string;
}

export interface Chapter {
  id: string;
  title: string;
  concepts: Concept[];
  questions: Question[];
}

export interface CourseData {
  course_title: string;
  chapters: Chapter[];
}

export type Rating = 'failed' | 'assisted' | 'mastered';

export interface QuestionProgress {
  questionId: string;
  consecutiveMastered: number;
  consecutiveFailed: number;
  attempts: number;
  failedCount: number;
  assistedCount: number;
  masteredCount: number;
  lastRating: Rating | null;
  lastReviewedAt: number | null;
}

export type ProgressMap = Record<string, QuestionProgress>;

export interface EnrichedQuestion extends Question {
  chapterId: string;
  chapterTitle: string;
  chapterIndex: number;
  conceptTitle: string;
}

export type ConceptStatus = 'critical' | 'weak' | 'assisted' | 'new' | 'progressing' | 'mastered';

export interface ConceptStats {
  concept: Concept;
  chapterId: string;
  chapterTitle: string;
  chapterIndex: number;
  questionIds: string[];
  totalQuestions: number;
  acquiredCount: number;
  inProgressCount: number;
  assistedCount: number;
  failedCount: number;
  unseenCount: number;
  totalFailuresHistorical: number;
  masteryScore: number; // 0..100
  weaknessRankScore: number; // lower = weaker / higher priority
  status: ConceptStatus;
}

export interface ChapterStats {
  chapter: Chapter;
  chapterIndex: number;
  totalQuestions: number;
  acquiredCount: number;
  inProgressCount: number;
  failedCount: number;
  masteryScore: number; // 0..100
  concepts: ConceptStats[];
}

export interface GlobalStats {
  totalQuestions: number;
  acquiredQuestions: number;
  remainingUnassistedQuestions: number;
  remainingValidations: number;
  inProgressQuestions: number;
  assistedQuestions: number;
  failedQuestions: number;
  unseenQuestions: number;
  globalMasteryPercent: number; // 0..100
  totalAttempts: number;
  chapterStats: ChapterStats[];
  allConceptStats: ConceptStats[];
  weakestConcepts: ConceptStats[];
}

export type TrainingFilter =
  | { type: 'weak_points' }
  | { type: 'all' }
  | { type: 'chapter'; chapterId: string }
  | { type: 'concept'; chapterId: string; conceptId: string };

export type AppView = 'synthese' | 'entrainement';
