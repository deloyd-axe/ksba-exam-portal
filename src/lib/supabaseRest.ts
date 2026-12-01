import type { CourseConfigMap, OptionKey, SubmissionRecord } from '../types/exam';

const SUPABASE_URL = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.replace(/\/+$/, '');
const SUPABASE_KEY =
  (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined) ||
  (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined);

export function isSupabaseConfigured(): boolean {
  return Boolean(SUPABASE_URL && SUPABASE_KEY);
}

function headers(extra?: Record<string, string>): HeadersInit {
  const key = SUPABASE_KEY ?? '';
  const base: Record<string, string> = {
    apikey: key,
    'Content-Type': 'application/json',
  };
  if (key && !key.startsWith('sb_publishable_')) {
    base.Authorization = `Bearer ${key}`;
  }
  return { ...base, ...extra };
}

interface SupabaseSubmissionRow {
  submission_ref: string;
  course_slug: string;
  course_title: string;
  student_name: string;
  index_number: string;
  attempt_number: number;
  started_at: string;
  submitted_at: string;
  duration_used_seconds: number;
  answered_count: number;
  score: number;
  total_questions: number;
  percentage: number;
  shield_count: number;
  answers: Record<number, OptionKey>;
}

interface SupabaseCourseSettingRow {
  course_slug: string;
  is_open: boolean;
  duration_minutes: number;
  score_release: 'immediate' | 'hold';
  max_attempts: number;
}

function rowToSubmission(row: SupabaseSubmissionRow): SubmissionRecord {
  return {
    submissionRef: row.submission_ref,
    courseSlug: row.course_slug,
    courseTitle: row.course_title,
    student: {
      fullName: row.student_name,
      indexNumber: row.index_number,
    },
    attemptNumber: row.attempt_number,
    startedAt: Date.parse(row.started_at),
    submittedAt: Date.parse(row.submitted_at),
    durationUsedSeconds: row.duration_used_seconds,
    answeredCount: row.answered_count,
    score: row.score,
    totalQuestions: row.total_questions,
    percentage: row.percentage,
    shieldCount: row.shield_count ?? 0,
    answers: row.answers ?? {},
  };
}

export async function supabaseInsertSubmission(record: SubmissionRecord): Promise<boolean> {
  if (!isSupabaseConfigured()) return false;
  const payload = {
    submission_ref: record.submissionRef,
    course_slug: record.courseSlug,
    course_title: record.courseTitle,
    student_name: record.student.fullName,
    index_number: record.student.indexNumber,
    attempt_number: record.attemptNumber ?? 1,
    started_at: new Date(record.startedAt).toISOString(),
    submitted_at: new Date(record.submittedAt).toISOString(),
    duration_used_seconds: record.durationUsedSeconds,
    answered_count: record.answeredCount,
    score: record.score,
    total_questions: record.totalQuestions,
    percentage: record.percentage,
    shield_count: record.shieldCount ?? 0,
    answers: record.answers,
  };

  const res = await fetch(
    `${SUPABASE_URL}/rest/v1/exam_submissions?on_conflict=submission_ref`,
    {
      method: 'POST',
      headers: headers({ Prefer: 'resolution=merge-duplicates,return=minimal' }),
      body: JSON.stringify(payload),
    },
  );
  return res.ok;
}

export async function supabaseFetchSubmissions(): Promise<SubmissionRecord[] | null> {
  if (!isSupabaseConfigured()) return null;
  const res = await fetch(
    `${SUPABASE_URL}/rest/v1/exam_submissions?select=*&order=submitted_at.desc&limit=5000`,
    { headers: headers() },
  );
  if (!res.ok) return null;
  const rows = (await res.json()) as SupabaseSubmissionRow[];
  return Array.isArray(rows) ? rows.map(rowToSubmission) : null;
}

export async function supabaseDeleteStudentCourseAttempts(
  courseSlug: string,
  indexNumber: string,
  fullName?: string,
): Promise<boolean> {
  if (!isSupabaseConfigured()) return false;
  const params = new URLSearchParams({
    course_slug: `eq.${courseSlug}`,
    index_number: `eq.${indexNumber}`,
  });
  if (!indexNumber && fullName) {
    params.set('student_name', `ilike.${fullName.trim()}`);
  }
  const res = await fetch(`${SUPABASE_URL}/rest/v1/exam_submissions?${params.toString()}`, {
    method: 'DELETE',
    headers: headers(),
  });
  return res.ok;
}

export async function supabaseFetchCourseConfigs(): Promise<CourseConfigMap | null> {
  if (!isSupabaseConfigured()) return null;
  const res = await fetch(`${SUPABASE_URL}/rest/v1/course_settings?select=*`, {
    headers: headers(),
  });
  if (!res.ok) return null;
  const rows = (await res.json()) as SupabaseCourseSettingRow[];
  if (!Array.isArray(rows)) return null;

  const map: CourseConfigMap = {};
  for (const row of rows) {
    map[row.course_slug] = {
      isOpen: row.is_open,
      durationMinutes: row.duration_minutes,
      scoreRelease: row.score_release === 'hold' ? 'hold' : 'immediate',
      maxAttempts: row.max_attempts,
    };
  }
  return map;
}

export async function supabaseUpsertCourseConfigs(configs: CourseConfigMap): Promise<boolean> {
  if (!isSupabaseConfigured()) return false;
  const rows = Object.entries(configs).map(([courseSlug, cfg]) => ({
    course_slug: courseSlug,
    is_open: cfg.isOpen,
    duration_minutes: cfg.durationMinutes,
    score_release: cfg.scoreRelease,
    max_attempts: cfg.maxAttempts,
    updated_at: new Date().toISOString(),
  }));

  if (rows.length === 0) return true;

  const res = await fetch(`${SUPABASE_URL}/rest/v1/course_settings?on_conflict=course_slug`, {
    method: 'POST',
    headers: headers({ Prefer: 'resolution=merge-duplicates,return=minimal' }),
    body: JSON.stringify(rows),
  });
  return res.ok;
}
