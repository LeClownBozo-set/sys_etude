import { AlertTriangle, FileUp, Loader2, RefreshCw } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { ChapterSidebar } from './components/ChapterSidebar';
import { EntrainementView } from './components/EntrainementView';
import { Header } from './components/Header';
import { ImportJsonModal } from './components/ImportJsonModal';
import { ResetModal } from './components/ResetModal';
import { ShortcutsModal } from './components/ShortcutsModal';
import { SyntheseView } from './components/SyntheseView';
import { WeakPointsDashboard } from './components/WeakPointsDashboard';
import {
  applyQuestionRating,
  computeGlobalStats,
  flattenCourseQuestions,
  getQuestionProgress,
  isQuestionAcquired,
} from './engine/mastery';
import {
  advanceQueueAfterRating,
  buildTrainingQueue,
  type QueueUpdateResult,
} from './engine/queue';
import {
  clearCourseProgress,
  clearStoredCustomCourse,
  loadCourseProgress,
  loadStoredCustomCourse,
  saveCourseProgress,
  saveStoredCustomCourse,
} from './engine/storage';
import { validateCourseData } from './engine/validation';
import type {
  AppView,
  CourseData,
  ProgressMap,
  Rating,
  TrainingFilter,
} from './types/course';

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

export function App() {
  const [course, setCourse] = useState<CourseData | null>(null);
  const [customFileName, setCustomFileName] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [progressMap, setProgressMap] = useState<ProgressMap>({});
  const [activeView, setActiveView] = useState<AppView>('synthese');
  const [selectedChapterId, setSelectedChapterId] = useState<string>('');
  const [highlightedConceptId, setHighlightedConceptId] = useState<string | null>(null);

  // Training session state
  const [trainingFilter, setTrainingFilter] = useState<TrainingFilter>({
    type: 'weak_points',
  });
  const [queue, setQueue] = useState<string[]>([]);
  const [consolidationMode, setConsolidationMode] = useState(false);
  const [sessionAnswered, setSessionAnswered] = useState(0);
  const [sessionAcquired, setSessionAcquired] = useState(0);
  const [lastFeedback, setLastFeedback] = useState<QueueUpdateResult | null>(null);

  // Modals
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [shortcutsModalOpen, setShortcutsModalOpen] = useState(false);
  const [resetModalOpen, setResetModalOpen] = useState(false);

  const anyModalOpen = importModalOpen || shortcutsModalOpen || resetModalOpen;

  const activateCourse = useCallback(
    (nextCourse: CourseData, fileName: string | null) => {
      const loadedProgress = loadCourseProgress(nextCourse);
      const nextStats = computeGlobalStats(nextCourse, loadedProgress);
      const defaultFilter: TrainingFilter = { type: 'weak_points' };
      const initialQueue = buildTrainingQueue(
        nextCourse,
        loadedProgress,
        nextStats,
        defaultFilter,
        false,
      );

      setCourse(nextCourse);
      setCustomFileName(fileName);
      setProgressMap(loadedProgress);
      setSelectedChapterId(nextCourse.chapters[0]?.id ?? '');
      setTrainingFilter(defaultFilter);
      setQueue(initialQueue);
      setConsolidationMode(false);
      setSessionAnswered(0);
      setSessionAcquired(0);
      setLastFeedback(null);
      setLoadError(null);
      setLoading(false);
    },
    [],
  );

  const fetchDefaultCourse = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const res = await fetch('./data.json', { cache: 'no-store' });
      if (!res.ok) {
        throw new Error(`Impossible de charger ./data.json (HTTP ${res.status}).`);
      }
      const raw: unknown = await res.json();
      const validated = validateCourseData(raw);
      if (!validated.ok) {
        throw new Error(validated.error);
      }
      activateCourse(validated.data, null);
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Erreur inattendue lors du chargement de ./data.json.';
      setLoadError(msg);
      setLoading(false);
    }
  }, [activateCourse]);

  // Initial load: restore previously imported custom JSON or fetch ./data.json
  useEffect(() => {
    const storedCustom = loadStoredCustomCourse();
    if (storedCustom) {
      activateCourse(storedCustom.data, storedCustom.fileName);
    } else {
      void fetchDefaultCourse();
    }
  }, [activateCourse, fetchDefaultCourse]);

  // Keep browser document title synced with course
  useEffect(() => {
    if (course) {
      document.title = `${course.course_title} — Rappel Actif`;
    }
  }, [course]);

  // Global keyboard shortcuts (Escape, ?, S, E)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (importModalOpen) setImportModalOpen(false);
        if (shortcutsModalOpen) setShortcutsModalOpen(false);
        if (resetModalOpen) setResetModalOpen(false);
        return;
      }

      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (isTypingTarget(e.target)) return;

      if (e.key === '?') {
        e.preventDefault();
        setShortcutsModalOpen((prev) => !prev);
        return;
      }

      if (anyModalOpen) return;

      const lower = e.key.toLowerCase();
      if (lower === 's') {
        e.preventDefault();
        setActiveView('synthese');
      } else if (lower === 'e') {
        e.preventDefault();
        setActiveView('entrainement');
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [anyModalOpen, importModalOpen, shortcutsModalOpen, resetModalOpen]);

  const stats = useMemo(
    () => (course ? computeGlobalStats(course, progressMap) : null),
    [course, progressMap],
  );

  const questionById = useMemo(() => {
    if (!course) return new Map();
    return new Map(flattenCourseQuestions(course).map((q) => [q.id, q]));
  }, [course]);

  const applyFilterAndRebuildQueue = useCallback(
    (nextFilter: TrainingFilter, includeAcquired = false) => {
      if (!course || !stats) return;
      const nextQueue = buildTrainingQueue(
        course,
        progressMap,
        stats,
        nextFilter,
        includeAcquired,
      );
      setTrainingFilter(nextFilter);
      setQueue(nextQueue);
      setConsolidationMode(includeAcquired);
      setLastFeedback(null);
    },
    [course, progressMap, stats],
  );

  const handleRateQuestion = useCallback(
    (questionId: string, rating: Rating) => {
      if (!course) return;
      const prevProgress = getQuestionProgress(progressMap, questionId);
      const wasAcquired = isQuestionAcquired(prevProgress);

      const nextProgressMap = applyQuestionRating(progressMap, questionId, rating);
      const updatedProgress = getQuestionProgress(nextProgressMap, questionId);
      const nowAcquired = isQuestionAcquired(updatedProgress);

      setProgressMap(nextProgressMap);
      saveCourseProgress(course, nextProgressMap);

      const queueUpdate = advanceQueueAfterRating(
        queue,
        questionId,
        rating,
        updatedProgress.consecutiveMastered,
      );

      setQueue(queueUpdate.nextQueue);
      setLastFeedback(queueUpdate);
      setSessionAnswered((prev) => prev + 1);
      if (!wasAcquired && nowAcquired) {
        setSessionAcquired((prev) => prev + 1);
      }
    },
    [course, progressMap, queue],
  );

  const handleImportSuccess = useCallback(
    (importedData: CourseData, fileName: string) => {
      saveStoredCustomCourse({
        fileName,
        importedAt: Date.now(),
        data: importedData,
      });
      activateCourse(importedData, fileName);
      setActiveView('synthese');
    },
    [activateCourse],
  );

  const handleRevertDefault = useCallback(() => {
    clearStoredCustomCourse();
    void fetchDefaultCourse();
  }, [fetchDefaultCourse]);

  const handleConfirmReset = useCallback(() => {
    if (!course) return;
    clearCourseProgress(course);
    const emptyProgress: ProgressMap = {};
    const freshStats = computeGlobalStats(course, emptyProgress);
    const freshQueue = buildTrainingQueue(
      course,
      emptyProgress,
      freshStats,
      trainingFilter,
      false,
    );
    setProgressMap(emptyProgress);
    setQueue(freshQueue);
    setConsolidationMode(false);
    setSessionAnswered(0);
    setSessionAcquired(0);
    setLastFeedback(null);
  }, [course, trainingFilter]);

  const handleFocusConceptInSynthesis = useCallback(
    (chapterId: string, conceptId: string) => {
      setSelectedChapterId(chapterId);
      setActiveView('synthese');
      setHighlightedConceptId(conceptId);
      window.setTimeout(() => {
        setHighlightedConceptId((current) => (current === conceptId ? null : current));
      }, 2400);
    },
    [],
  );

  const handleStartWeakPointsTraining = useCallback(() => {
    applyFilterAndRebuildQueue({ type: 'weak_points' }, false);
    setActiveView('entrainement');
  }, [applyFilterAndRebuildQueue]);

  const handleTrainChapter = useCallback(
    (chapterId: string) => {
      applyFilterAndRebuildQueue({ type: 'chapter', chapterId }, false);
      setActiveView('entrainement');
    },
    [applyFilterAndRebuildQueue],
  );

  const handleTrainConcept = useCallback(
    (chapterId: string, conceptId: string) => {
      applyFilterAndRebuildQueue({ type: 'concept', chapterId, conceptId }, false);
      setActiveView('entrainement');
    },
    [applyFilterAndRebuildQueue],
  );

  const handleSelectSynthesisChapter = useCallback((chapterId: string) => {
    setSelectedChapterId(chapterId);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  // Loading state
  if (loading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#09090B] px-4 text-zinc-300">
        <Loader2 className="mb-3 h-6 w-6 animate-spin text-[#818CF8]" />
        <p className="text-sm font-medium">Chargement du cours...</p>
      </div>
    );
  }

  // Error state (with fallback JSON import)
  if (loadError || !course || !stats) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#09090B] px-4">
        <div className="surface-card max-w-md rounded-2xl p-6 text-center">
          <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-xl border border-rose-500/30 bg-rose-500/12 text-rose-400">
            <AlertTriangle className="h-5 w-5" />
          </div>
          <h1 className="text-base font-semibold text-white">
            Impossible de charger ./data.json
          </h1>
          <p className="mt-2 text-xs leading-relaxed text-zinc-400">
            {loadError ?? 'Le fichier de cours est introuvable ou invalide.'}
          </p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => void fetchDefaultCourse()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.1] bg-white/[0.04] px-3.5 py-2 text-xs font-medium text-zinc-200 transition hover:bg-white/[0.08]"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Réessayer</span>
            </button>
            <button
              type="button"
              onClick={() => setImportModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#5E6AD2] px-3.5 py-2 text-xs font-medium text-white transition hover:bg-[#6E7BF2]"
            >
              <FileUp className="h-3.5 w-3.5" />
              <span>Importer un JSON</span>
            </button>
          </div>
        </div>

        <ImportJsonModal
          open={importModalOpen}
          customFileName={customFileName}
          onClose={() => setImportModalOpen(false)}
          onImportSuccess={handleImportSuccess}
          onRevertDefault={handleRevertDefault}
        />
      </div>
    );
  }

  const selectedChapterStats =
    stats.chapterStats.find((c) => c.chapter.id === selectedChapterId) ??
    stats.chapterStats[0];

  return (
    <div className="flex min-h-screen flex-col bg-[#09090B] text-[#F4F4F6]">
      <Header
        courseTitle={course.course_title}
        customFileName={customFileName}
        activeView={activeView}
        remainingUnassisted={stats.remainingUnassistedQuestions}
        onChangeView={setActiveView}
        onOpenImport={() => setImportModalOpen(true)}
        onRevertDefaultCourse={handleRevertDefault}
        onOpenShortcuts={() => setShortcutsModalOpen(true)}
        onOpenReset={() => setResetModalOpen(true)}
      />

      {/* Responsive Weak-Points Dashboard (Top bandeau on < xl, Right sidebar on >= xl) */}
      <div className="mx-auto flex w-full max-w-[1600px] flex-1 flex-col lg:flex-row">
        {/* Left Navigation Rail (Desktop >= lg) */}
        <ChapterSidebar
          activeView={activeView}
          chapters={stats.chapterStats}
          selectedChapterId={selectedChapterStats.chapter.id}
          trainingFilter={trainingFilter}
          failedTotal={stats.failedQuestions}
          remainingTotal={stats.remainingUnassistedQuestions}
          onSelectSynthesisChapter={handleSelectSynthesisChapter}
          onSelectTrainingFilter={(f) => applyFilterAndRebuildQueue(f, false)}
        />

        {/* Center Main Content + Compact Mobile Dashboard */}
        <div className="flex min-w-0 flex-1 flex-col">
          {/* On screens < xl, render the compact bandeau at top of main column */}
          <div className="xl:hidden">
            <WeakPointsDashboard
              stats={stats}
              isWeakPointsActive={
                activeView === 'entrainement' && trainingFilter.type === 'weak_points'
              }
              onStartWeakPointsTraining={handleStartWeakPointsTraining}
              onFocusConceptInSynthesis={handleFocusConceptInSynthesis}
              onDrillConcept={handleTrainConcept}
            />
          </div>

          <main className="flex flex-1 flex-col">
            {activeView === 'synthese' ? (
              <SyntheseView
                chapters={stats.chapterStats}
                selectedChapter={selectedChapterStats}
                progressMap={progressMap}
                highlightedConceptId={highlightedConceptId}
                onSelectChapter={handleSelectSynthesisChapter}
                onTrainChapter={handleTrainChapter}
                onTrainConcept={handleTrainConcept}
              />
            ) : (
              <EntrainementView
                chapters={stats.chapterStats}
                filter={trainingFilter}
                queue={queue}
                questionById={questionById}
                progressMap={progressMap}
                consolidationMode={consolidationMode}
                sessionAnswered={sessionAnswered}
                sessionAcquired={sessionAcquired}
                lastFeedback={lastFeedback}
                modalOpen={anyModalOpen}
                totalRemainingCourse={stats.remainingUnassistedQuestions}
                onChangeFilter={(f) => applyFilterAndRebuildQueue(f, false)}
                onRateQuestion={handleRateQuestion}
                onStartConsolidation={() =>
                  applyFilterAndRebuildQueue(trainingFilter, true)
                }
                onOpenConceptInSynthesis={handleFocusConceptInSynthesis}
                onGoToSynthesis={() => setActiveView('synthese')}
              />
            )}
          </main>
        </div>

        {/* Desktop Right Sidebar Dashboard (>= xl) */}
        <div className="hidden xl:flex">
          <WeakPointsDashboard
            stats={stats}
            isWeakPointsActive={
              activeView === 'entrainement' && trainingFilter.type === 'weak_points'
            }
            onStartWeakPointsTraining={handleStartWeakPointsTraining}
            onFocusConceptInSynthesis={handleFocusConceptInSynthesis}
            onDrillConcept={handleTrainConcept}
          />
        </div>
      </div>

      {/* Modals */}
      <ImportJsonModal
        open={importModalOpen}
        customFileName={customFileName}
        onClose={() => setImportModalOpen(false)}
        onImportSuccess={handleImportSuccess}
        onRevertDefault={handleRevertDefault}
      />

      <ShortcutsModal
        open={shortcutsModalOpen}
        onClose={() => setShortcutsModalOpen(false)}
      />

      <ResetModal
        open={resetModalOpen}
        courseTitle={course.course_title}
        onClose={() => setResetModalOpen(false)}
        onConfirmReset={handleConfirmReset}
      />
    </div>
  );
}

export default App;
