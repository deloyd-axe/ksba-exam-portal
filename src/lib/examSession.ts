import type {
  CourseConfig,
  CourseConfigMap,
  CourseQuiz,
  ExamSession,
  OptionKey,
  QuizQuestion,
  StudentInfo,
  SubmissionRecord,
} from '../types/exam';
import {
  isSupabaseConfigured,
  supabaseDeleteStudentCourseAttempts,
  supabaseFetchCourseConfigs,
  supabaseFetchSubmissions,
  supabaseInsertSubmission,
  supabaseUpsertCourseConfigs,
} from './supabaseRest';

export const DEFAULT_MAX_ATTEMPTS = 999;

export function isUnlimitedAttempts(maxAttempts?: number): boolean {
  return maxAttempts === undefined || maxAttempts <= 0 || maxAttempts >= 100;
}

const SESSION_PREFIX = 'ksb_exam_session_v1:';
const SUBMISSIONS_KEY = 'ksb_exam_submissions_v1';
const CONFIG_KEY = 'ksb_exam_config_v1';
const SUBMISSIONS_API_URL =
  (import.meta.env.VITE_SUBMISSIONS_API_URL as string | undefined) || '/api/submissions';
const CONFIG_API_URL =
  (import.meta.env.VITE_CONFIG_API_URL as string | undefined) || '/api/config';

function sessionKey(courseSlug: string): string {
  return `${SESSION_PREFIX}${courseSlug}`;
}

function shuffleArray<T>(items: readonly T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function getDefaultCourseConfig(course: CourseQuiz): CourseConfig {
  return {
    isOpen: true,
    durationMinutes: course.durationMinutes,
    scoreRelease: 'immediate',
    maxAttempts: DEFAULT_MAX_ATTEMPTS,
  };
}

export function readLocalCourseConfigs(): CourseConfigMap {
  try {
    const raw = window.localStorage.getItem(CONFIG_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as CourseConfigMap) : {};
  } catch {
    return {};
  }
}

export function writeLocalCourseConfigs(configs: CourseConfigMap): void {
  try {
    window.localStorage.setItem(CONFIG_KEY, JSON.stringify(configs));
  } catch {
    // Ignore storage quota issues.
  }
}

export function resolveCourseConfig(course: CourseQuiz, overrides?: CourseConfigMap): CourseConfig {
  const map = overrides ?? readLocalCourseConfigs();
  const saved = map[course.slug];
  const base = getDefaultCourseConfig(course);
  if (!saved) return base;
  return {
    isOpen: typeof saved.isOpen === 'boolean' ? saved.isOpen : base.isOpen,
    durationMinutes:
      typeof saved.durationMinutes === 'number' && saved.durationMinutes >= 1
        ? saved.durationMinutes
        : base.durationMinutes,
    scoreRelease: saved.scoreRelease === 'hold' ? 'hold' : 'immediate',
    maxAttempts:
      typeof saved.maxAttempts === 'number' && saved.maxAttempts >= 1
        ? saved.maxAttempts
        : base.maxAttempts,
  };
}

export async function fetchCourseConfigs(): Promise<CourseConfigMap> {
  const local = readLocalCourseConfigs();
  if (isSupabaseConfigured()) {
    try {
      const remote = await supabaseFetchCourseConfigs();
      if (remote) {
        const merged = { ...local, ...remote };
        writeLocalCourseConfigs(merged);
        return merged;
      }
    } catch {
      return local;
    }
  }
  try {
    const res = await fetch(CONFIG_API_URL, { headers: { Accept: 'application/json' } });
    if (!res.ok) return local;
    const remote = (await res.json()) as CourseConfigMap;
    if (!remote || typeof remote !== 'object') return local;
    const merged = { ...local, ...remote };
    writeLocalCourseConfigs(merged);
    return merged;
  } catch {
    return local;
  }
}

export async function saveCourseConfigs(configs: CourseConfigMap): Promise<boolean> {
  writeLocalCourseConfigs(configs);
  if (isSupabaseConfigured()) {
    try {
      return await supabaseUpsertCourseConfigs(configs);
    } catch {
      return false;
    }
  }
  try {
    const res = await fetch(CONFIG_API_URL, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(configs),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export function loadExamSession(courseSlug: string): ExamSession | null {
  try {
    const raw = window.localStorage.getItem(sessionKey(courseSlug));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as ExamSession;
    if (!parsed || typeof parsed.deadlineAt !== 'number' || !parsed.student) {
      return null;
    }

    if (parsed.status === 'active' && Date.now() >= parsed.deadlineAt) {
      const expired: ExamSession = { ...parsed, status: 'expired' };
      saveExamSession(expired);
      return expired;
    }

    return parsed;
  } catch {
    return null;
  }
}

export function saveExamSession(session: ExamSession): void {
  try {
    window.localStorage.setItem(sessionKey(session.courseSlug), JSON.stringify(session));
  } catch {
    // Session stays live in memory for the current tab.
  }
}

export function clearExamSession(courseSlug: string): void {
  try {
    window.localStorage.removeItem(sessionKey(courseSlug));
  } catch {
    // Ignore storage removal errors.
  }
}

export function createExamSession(
  course: CourseQuiz,
  student: StudentInfo,
  durationMinutes: number,
  attemptNumber: number,
): ExamSession {
  const startedAt = Date.now();
  const questionOrder = shuffleArray(course.questions.map((q) => q.id));
  const optionOrders: Record<number, OptionKey[]> = {};
  for (const question of course.questions) {
    optionOrders[question.id] = shuffleArray(question.options.map((o) => o.key));
  }

  const session: ExamSession = {
    courseSlug: course.slug,
    student,
    attemptNumber,
    startedAt,
    deadlineAt: startedAt + durationMinutes * 60 * 1000,
    status: 'active',
    currentPage: 0,
    questionOrder,
    optionOrders,
    answers: {},
    shieldCount: 0,
  };
  saveExamSession(session);
  return session;
}

export function getOrderedQuestions(course: CourseQuiz, session: ExamSession): QuizQuestion[] {
  const byId = new Map(course.questions.map((q) => [q.id, q]));
  const ids =
    Array.isArray(session.questionOrder) && session.questionOrder.length === course.questions.length
      ? session.questionOrder
      : course.questions.map((q) => q.id);

  const ordered: QuizQuestion[] = [];
  for (const id of ids) {
    const q = byId.get(id);
    if (q) ordered.push(q);
  }
  return ordered.length === course.questions.length ? ordered : course.questions;
}

export function generateSubmissionRef(courseSlug: string): string {
  const tag = courseSlug.replace(/[^a-z0-9]/gi, '').slice(0, 4).toUpperCase();
  const stamp = Date.now().toString(36).slice(-5).toUpperCase();
  const rand = Math.random().toString(36).slice(2, 5).toUpperCase();
  return `KSB-${tag}-${stamp}-${rand}`;
}

export function gradeAnswers(
  questions: QuizQuestion[],
  answers: Record<number, OptionKey>,
): { score: number; totalQuestions: number; percentage: number } {
  let score = 0;
  for (const q of questions) {
    if (answers[q.id] === q.correctOption) {
      score += 1;
    }
  }
  const totalQuestions = questions.length;
  const percentage = totalQuestions > 0 ? Math.round((score / totalQuestions) * 100) : 0;
  return { score, totalQuestions, percentage };
}

function readLocalSubmissions(): SubmissionRecord[] {
  try {
    const raw = window.localStorage.getItem(SUBMISSIONS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as SubmissionRecord[]) : [];
  } catch {
    return [];
  }
}

function writeLocalSubmissions(records: SubmissionRecord[]): void {
  try {
    window.localStorage.setItem(SUBMISSIONS_KEY, JSON.stringify(records));
  } catch {
    // Ignore storage write failure.
  }
}

export async function postSubmissionToServer(record: SubmissionRecord): Promise<boolean> {
  if (isSupabaseConfigured()) {
    try {
      return await supabaseInsertSubmission(record);
    } catch {
      return false;
    }
  }
  try {
    const res = await fetch(SUBMISSIONS_API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(record),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function recordSubmission(record: SubmissionRecord): Promise<boolean> {
  const existing = readLocalSubmissions();
  if (!existing.some((item) => item.submissionRef === record.submissionRef)) {
    writeLocalSubmissions([record, ...existing]);
  }
  return postSubmissionToServer(record);
}

export async function fetchAllSubmissions(): Promise<SubmissionRecord[]> {
  const localRecords = readLocalSubmissions();
  if (isSupabaseConfigured()) {
    try {
      const remote = await supabaseFetchSubmissions();
      if (remote) {
        const byRef = new Map<string, SubmissionRecord>();
        for (const item of [...remote, ...localRecords]) {
          if (item?.submissionRef && !byRef.has(item.submissionRef)) {
            byRef.set(item.submissionRef, item);
          }
        }
        return Array.from(byRef.values()).sort((a, b) => b.submittedAt - a.submittedAt);
      }
    } catch {
      return localRecords.sort((a, b) => b.submittedAt - a.submittedAt);
    }
  }
  try {
    const response = await fetch(SUBMISSIONS_API_URL, {
      headers: { Accept: 'application/json' },
    });
    if (!response.ok) return localRecords;
    const remote = (await response.json()) as SubmissionRecord[];
    if (!Array.isArray(remote)) return localRecords;

    const byRef = new Map<string, SubmissionRecord>();
    for (const item of [...remote, ...localRecords]) {
      if (item?.submissionRef && !byRef.has(item.submissionRef)) {
        byRef.set(item.submissionRef, item);
      }
    }
    return Array.from(byRef.values()).sort((a, b) => b.submittedAt - a.submittedAt);
  } catch {
    return localRecords.sort((a, b) => b.submittedAt - a.submittedAt);
  }
}

function matchesStudentIdentity(
  student: StudentInfo,
  indexNumber: string,
  fullName?: string,
): boolean {
  const normIndex = indexNumber.trim().toUpperCase();
  const itemIndex = student.indexNumber.trim().toUpperCase();
  if (normIndex) {
    return itemIndex === normIndex;
  }
  const normName = (fullName ?? '').trim().toLowerCase();
  if (!normName) return false;
  return itemIndex === '' && student.fullName.trim().toLowerCase() === normName;
}

export async function lookupStudentSubmissions(
  query: string,
  submissionRef?: string,
): Promise<SubmissionRecord[]> {
  const normQuery = query.trim().toLowerCase();
  const normRef = submissionRef?.trim().toUpperCase() || '';
  const all = await fetchAllSubmissions();

  return all.filter((item) => {
    if (normQuery) {
      const idxMatch = item.student.indexNumber.trim().toLowerCase() === normQuery;
      const nameMatch = item.student.fullName.trim().toLowerCase().includes(normQuery);
      if (!idxMatch && !nameMatch) {
        return false;
      }
    }
    if (normRef && item.submissionRef.trim().toUpperCase() !== normRef) {
      return false;
    }
    return true;
  });
}

export async function countStudentAttempts(
  courseSlug: string,
  indexNumber: string,
  fullName?: string,
): Promise<number> {
  const all = await fetchAllSubmissions();
  return all.filter(
    (item) =>
      item.courseSlug === courseSlug &&
      matchesStudentIdentity(item.student, indexNumber, fullName),
  ).length;
}

export async function resetStudentCourseAttempts(
  courseSlug: string,
  indexNumber: string,
  fullName?: string,
): Promise<void> {
  const normIndex = indexNumber.trim().toUpperCase();
  const local = readLocalSubmissions();
  const kept = local.filter(
    (item) =>
      !(
        item.courseSlug === courseSlug &&
        matchesStudentIdentity(item.student, normIndex, fullName)
      ),
  );
  writeLocalSubmissions(kept);

  // Also clear active/submitted session if it belongs to this same student on this browser.
  const currentSession = loadExamSession(courseSlug);
  if (currentSession && matchesStudentIdentity(currentSession.student, normIndex, fullName)) {
    clearExamSession(courseSlug);
  }

  if (isSupabaseConfigured()) {
    try {
      await supabaseDeleteStudentCourseAttempts(courseSlug, normIndex, fullName);
      return;
    } catch {
      return;
    }
  }

  try {
    const params = new URLSearchParams({
      courseSlug,
      indexNumber: normIndex,
    });
    await fetch(`${SUBMISSIONS_API_URL}?${params.toString()}`, { method: 'DELETE' });
  } catch {
    // Ignore if endpoint is offline.
  }
}

export async function clearAllSubmissions(): Promise<void> {
  writeLocalSubmissions([]);
  try {
    await fetch(SUBMISSIONS_API_URL, { method: 'DELETE' });
  } catch {
    // Ignore if API endpoint is unavailable.
  }
}

export function getRemainingMs(deadlineAt: number, now = Date.now()): number {
  return Math.max(0, deadlineAt - now);
}

export function formatCountdown(remainingMs: number): string {
  const totalSeconds = Math.ceil(remainingMs / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  }
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

export function formatDurationMinutes(minutes: number): string {
  if (minutes >= 60 && minutes % 60 === 0) {
    const hrs = minutes / 60;
    return hrs === 1 ? '1 hr' : `${hrs} hrs`;
  }
  return `${minutes} min`;
}

export function formatDurationSeconds(totalSeconds: number): string {
  const safe = Math.max(1, Math.round(totalSeconds));
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const seconds = safe % 60;

  if (hours > 0) {
    return `${hours}h ${String(minutes).padStart(2, '0')}m ${String(seconds).padStart(2, '0')}s`;
  }
  if (minutes > 0) {
    return `${minutes}m ${String(seconds).padStart(2, '0')}s`;
  }
  return `${seconds}s`;
}

export function formatDurationUsed(startedAt: number, submittedAt: number): string {
  return formatDurationSeconds((submittedAt - startedAt) / 1000);
}

export function countAnswered(answers: Record<number, OptionKey>): number {
  return Object.keys(answers).length;
}
