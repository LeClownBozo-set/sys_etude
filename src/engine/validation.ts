import type { Chapter, Concept, CourseData, Question } from '../types/course';

export interface ValidationResult {
  ok: true;
  data: CourseData;
}

export interface ValidationError {
  ok: false;
  error: string;
}

function asString(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback;
}

function asStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is string => typeof item === 'string');
}

export function validateCourseData(raw: unknown): ValidationResult | ValidationError {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return {
      ok: false,
      error: 'Le fichier JSON doit contenir un objet racine valide.',
    };
  }

  const root = raw as Record<string, unknown>;
  const courseTitle = asString(root.course_title).trim();
  if (!courseTitle) {
    return {
      ok: false,
      error: 'Le champ obligatoire "course_title" est manquant ou vide.',
    };
  }

  if (!Array.isArray(root.chapters) || root.chapters.length === 0) {
    return {
      ok: false,
      error: 'Le champ "chapters" doit être une liste non vide de chapitres.',
    };
  }

  const seenQuestionIds = new Set<string>();
  const chapters: Chapter[] = [];

  for (let ci = 0; ci < root.chapters.length; ci++) {
    const rawChap = root.chapters[ci];
    if (!rawChap || typeof rawChap !== 'object' || Array.isArray(rawChap)) {
      return {
        ok: false,
        error: `Le chapitre #${ci + 1} est invalide.`,
      };
    }

    const chapObj = rawChap as Record<string, unknown>;
    const chapId = asString(chapObj.id).trim() || `chap_${ci + 1}`;
    const chapTitle = asString(chapObj.title).trim() || `Chapitre ${ci + 1}`;

    if (!Array.isArray(chapObj.concepts)) {
      return {
        ok: false,
        error: `Le chapitre "${chapTitle}" doit contenir une liste "concepts".`,
      };
    }

    const concepts: Concept[] = [];
    for (let coi = 0; coi < chapObj.concepts.length; coi++) {
      const rawConcept = chapObj.concepts[coi];
      if (!rawConcept || typeof rawConcept !== 'object' || Array.isArray(rawConcept)) {
        return {
          ok: false,
          error: `Concept #${coi + 1} invalide dans "${chapTitle}".`,
        };
      }
      const cObj = rawConcept as Record<string, unknown>;
      const conceptId = asString(cObj.id).trim() || `${chapId}_c_${coi + 1}`;
      const conceptTitle = asString(cObj.title).trim();
      if (!conceptTitle) {
        return {
          ok: false,
          error: `Un concept du chapitre "${chapTitle}" n'a pas de titre ("title").`,
        };
      }
      concepts.push({
        id: conceptId,
        title: conceptTitle,
        summary: asString(cObj.summary),
        key_points: asStringArray(cObj.key_points),
        exam_traps: asStringArray(cObj.exam_traps),
      });
    }

    const rawQuestions = Array.isArray(chapObj.questions) ? chapObj.questions : [];
    const questions: Question[] = [];
    for (let qi = 0; qi < rawQuestions.length; qi++) {
      const rawQ = rawQuestions[qi];
      if (!rawQ || typeof rawQ !== 'object' || Array.isArray(rawQ)) {
        return {
          ok: false,
          error: `Question #${qi + 1} invalide dans "${chapTitle}".`,
        };
      }
      const qObj = rawQ as Record<string, unknown>;
      let qId = asString(qObj.id).trim() || `${chapId}_q_${qi + 1}`;
      if (seenQuestionIds.has(qId)) {
        qId = `${chapId}_${qId}_${qi + 1}`;
      }
      seenQuestionIds.add(qId);

      const questionText = asString(qObj.question).trim();
      const answerText = asString(qObj.answer).trim();
      if (!questionText || !answerText) {
        return {
          ok: false,
          error: `La question "${qId}" dans "${chapTitle}" doit posséder "question" et "answer".`,
        };
      }

      questions.push({
        id: qId,
        concept_id: asString(qObj.concept_id).trim() || (concepts[0]?.id ?? ''),
        difficulty: asString(qObj.difficulty, 'moyen').trim().toLowerCase(),
        question: questionText,
        hint: asString(qObj.hint),
        answer: answerText,
        error_explanation: asString(qObj.error_explanation),
      });
    }

    chapters.push({
      id: chapId,
      title: chapTitle,
      concepts,
      questions,
    });
  }

  return {
    ok: true,
    data: {
      course_title: courseTitle,
      chapters,
    },
  };
}
