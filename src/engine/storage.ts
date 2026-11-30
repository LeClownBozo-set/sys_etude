import type { CourseData, ProgressMap } from '../types/course';
import { validateCourseData } from './validation';

const PROGRESS_KEY_PREFIX = 'sys_etude_progress_v1::';
const CUSTOM_COURSE_KEY = 'sys_etude_custom_course_v1';

export interface StoredCustomCourse {
  fileName: string;
  importedAt: number;
  data: CourseData;
}

/**
 * Generates a deterministic storage key for any course so importing another JSON
 * keeps separate progress per subject without overwriting existing progress.
 */
export function getCourseStorageKey(course: CourseData): string {
  const signature = `${course.course_title}::${course.chapters.map((c) => c.id).join(',')}`;
  let hash = 5381;
  for (let i = 0; i < signature.length; i++) {
    hash = ((hash << 5) + hash + signature.charCodeAt(i)) >>> 0;
  }
  const slug = course.course_title
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '')
    .slice(0, 40);

  return `${PROGRESS_KEY_PREFIX}${slug}_${hash.toString(36)}`;
}

export function loadCourseProgress(course: CourseData): ProgressMap {
  try {
    const key = getCourseStorageKey(course);
    const raw = window.localStorage.getItem(key);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return {};
    }
    return parsed as ProgressMap;
  } catch {
    return {};
  }
}

export function saveCourseProgress(course: CourseData, progress: ProgressMap): void {
  try {
    const key = getCourseStorageKey(course);
    window.localStorage.setItem(key, JSON.stringify(progress));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function clearCourseProgress(course: CourseData): void {
  try {
    const key = getCourseStorageKey(course);
    window.localStorage.removeItem(key);
  } catch {
    // Ignore
  }
}

export function loadStoredCustomCourse(): StoredCustomCourse | null {
  try {
    const raw = window.localStorage.getItem(CUSTOM_COURSE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredCustomCourse>;
    if (!parsed || !parsed.data) return null;
    const validation = validateCourseData(parsed.data);
    if (!validation.ok) return null;
    return {
      fileName: typeof parsed.fileName === 'string' ? parsed.fileName : 'cours_importe.json',
      importedAt: typeof parsed.importedAt === 'number' ? parsed.importedAt : Date.now(),
      data: validation.data,
    };
  } catch {
    return null;
  }
}

export function saveStoredCustomCourse(custom: StoredCustomCourse): void {
  try {
    window.localStorage.setItem(CUSTOM_COURSE_KEY, JSON.stringify(custom));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function clearStoredCustomCourse(): void {
  try {
    window.localStorage.removeItem(CUSTOM_COURSE_KEY);
  } catch {
    // Ignore
  }
}
