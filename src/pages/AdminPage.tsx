import { useCallback, useEffect, useId, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUp, Download, Lock, RefreshCw, RotateCcw, Search } from 'lucide-react';
import { COURSES, getCourseBySlug } from '../data/courses';
import { DeveloperCredit } from '../components/DeveloperCredit';
import {
  fetchAllSubmissions,
  fetchCourseConfigs,
  formatDurationSeconds,
  resetStudentCourseAttempts,
  resolveCourseConfig,
  saveCourseConfigs,
} from '../lib/examSession';
import type { CourseConfig, CourseConfigMap, SubmissionRecord } from '../types/exam';

const ADMIN_PASSCODE =
  (import.meta.env.VITE_ADMIN_PASSCODE as string | undefined) || 'abc123';
const ADMIN_AUTH_KEY = 'ksb_admin_unlocked_v1';

type AdminTab = 'results' | 'controls' | 'analytics';
type SortColumn =
  | 'student'
  | 'indexNumber'
  | 'attemptNumber'
  | 'course'
  | 'score'
  | 'duration'
  | 'shieldCount'
  | 'submittedAt';
type SortDirection = 'ascending' | 'descending';

const textCollator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });

function escapeCsvCell(value: string | number): string {
  const str = String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function AdminPage() {
  const [unlocked, setUnlocked] = useState<boolean>(() => {
    try {
      return window.sessionStorage.getItem(ADMIN_AUTH_KEY) === '1';
    } catch {
      return false;
    }
  });
  const [passcodeInput, setPasscodeInput] = useState('');
  const [authError, setAuthError] = useState('');

  const [activeTab, setActiveTab] = useState<AdminTab>('results');
  const [submissions, setSubmissions] = useState<SubmissionRecord[]>([]);
  const [configs, setConfigs] = useState<CourseConfigMap>({});
  const [savingConfig, setSavingConfig] = useState(false);
  const [configSavedNote, setConfigSavedNote] = useState('');
  const [loading, setLoading] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [courseFilter, setCourseFilter] = useState('all');
  const [analyticsCourseSlug, setAnalyticsCourseSlug] = useState(COURSES[0]?.slug ?? '');
  const [sortCol, setSortCol] = useState<SortColumn>('submittedAt');
  const [sortDir, setSortDir] = useState<SortDirection>('descending');
  const [sortStatus, setSortStatus] = useState('');

  const passId = useId();
  const captionId = useId();

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [records, loadedConfigs] = await Promise.all([
        fetchAllSubmissions(),
        fetchCourseConfigs(),
      ]);
      setSubmissions(records);
      setConfigs(loadedConfigs);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (unlocked) {
      void loadAll();
    }
  }, [unlocked, loadAll]);

  const handleUnlock = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (passcodeInput.trim() === ADMIN_PASSCODE) {
      try {
        window.sessionStorage.setItem(ADMIN_AUTH_KEY, '1');
      } catch {
        // Ignore storage restrictions.
      }
      setUnlocked(true);
      setAuthError('');
      setPasscodeInput('');
    } else {
      setAuthError('Invalid passcode.');
    }
  };

  const handleLock = () => {
    try {
      window.sessionStorage.removeItem(ADMIN_AUTH_KEY);
    } catch {
      // Ignore storage restrictions.
    }
    setUnlocked(false);
  };

  const handleUpdateCourseConfig = async (
    courseSlug: string,
    patch: Partial<CourseConfig>,
  ) => {
    const course = getCourseBySlug(courseSlug);
    if (!course) return;
    const current = resolveCourseConfig(course, configs);
    const nextMap: CourseConfigMap = {
      ...configs,
      [courseSlug]: { ...current, ...patch },
    };
    setConfigs(nextMap);
    setSavingConfig(true);
    setConfigSavedNote('');
    try {
      await saveCourseConfigs(nextMap);
      setConfigSavedNote('Saved');
      window.setTimeout(() => setConfigSavedNote(''), 1800);
    } finally {
      setSavingConfig(false);
    }
  };

  const handleResetStudent = async (record: SubmissionRecord) => {
    await resetStudentCourseAttempts(
      record.courseSlug,
      record.student.indexNumber,
      record.student.fullName,
    );
    await loadAll();
  };

  const filteredAndSorted = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const filtered = submissions.filter((record) => {
      if (courseFilter !== 'all' && record.courseSlug !== courseFilter) {
        return false;
      }
      if (!q) return true;
      return (
        record.student.fullName.toLowerCase().includes(q) ||
        record.student.indexNumber.toLowerCase().includes(q) ||
        record.submissionRef.toLowerCase().includes(q) ||
        record.courseTitle.toLowerCase().includes(q)
      );
    });

    const factor = sortDir === 'ascending' ? 1 : -1;
    return [...filtered].sort((a, b) => {
      switch (sortCol) {
        case 'student':
          return factor * textCollator.compare(a.student.fullName, b.student.fullName);
        case 'indexNumber':
          return factor * textCollator.compare(a.student.indexNumber, b.student.indexNumber);
        case 'attemptNumber':
          return factor * ((a.attemptNumber ?? 1) - (b.attemptNumber ?? 1));
        case 'course':
          return factor * textCollator.compare(a.courseTitle, b.courseTitle);
        case 'score':
          return factor * ((a.percentage ?? 0) - (b.percentage ?? 0) || (a.score ?? 0) - (b.score ?? 0));
        case 'duration':
          return factor * (a.durationUsedSeconds - b.durationUsedSeconds);
        case 'shieldCount':
          return factor * ((a.shieldCount ?? 0) - (b.shieldCount ?? 0));
        case 'submittedAt':
        default:
          return factor * (a.submittedAt - b.submittedAt);
      }
    });
  }, [submissions, searchQuery, courseFilter, sortCol, sortDir]);

  const stats = useMemo(() => {
    const total = filteredAndSorted.length;
    const uniqueStudents = new Set(
      filteredAndSorted.map(
        (r) =>
          r.student.indexNumber.trim().toUpperCase() ||
          `NAME:${r.student.fullName.trim().toLowerCase()}`,
      ),
    ).size;
    const avgPercent =
      total > 0
        ? Math.round(
            filteredAndSorted.reduce((sum, r) => sum + (r.percentage ?? 0), 0) / total,
          )
        : 0;
    const highest =
      total > 0 ? Math.max(...filteredAndSorted.map((r) => r.percentage ?? 0)) : 0;
    return { total, uniqueStudents, avgPercent, highest };
  }, [filteredAndSorted]);

  const questionAnalytics = useMemo(() => {
    const course = getCourseBySlug(analyticsCourseSlug);
    if (!course) return [];
    const courseSubs = submissions.filter((s) => s.courseSlug === course.slug);

    return course.questions
      .map((q) => {
        let attempts = 0;
        let correct = 0;
        for (const sub of courseSubs) {
          attempts += 1;
          if (sub.answers?.[q.id] === q.correctOption) {
            correct += 1;
          }
        }
        const missed = attempts - correct;
        const missRate = attempts > 0 ? Math.round((missed / attempts) * 100) : 0;
        return {
          id: q.id,
          prompt: q.prompt,
          attempts,
          correct,
          missRate,
        };
      })
      .sort((a, b) => b.missRate - a.missRate || a.id - b.id);
  }, [analyticsCourseSlug, submissions]);

  const handleSort = (column: SortColumn, label: string) => {
    const nextDir: SortDirection =
      sortCol === column && sortDir === 'ascending' ? 'descending' : 'ascending';
    setSortCol(column);
    setSortDir(nextDir);
    setSortStatus(`Sorted by ${label}, ${nextDir}, ${filteredAndSorted.length} rows`);
  };

  const handleExportCsv = () => {
    const headers = [
      'Name',
      'Reference Number',
      'Attempt',
      'Receipt ID',
      'Course',
      'Score',
      'Total Questions',
      'Percentage (%)',
      'Answered',
      'Time Taken',
      'Time Taken (Seconds)',
      'Shield Flags',
      'Submitted At',
    ];
    const rows = filteredAndSorted.map((r) => [
      r.student.fullName,
      r.student.indexNumber,
      r.attemptNumber ?? 1,
      r.submissionRef,
      r.courseTitle,
      r.score ?? 0,
      r.totalQuestions,
      r.percentage ?? 0,
      r.answeredCount,
      formatDurationSeconds(r.durationUsedSeconds),
      r.durationUsedSeconds,
      r.shieldCount ?? 0,
      new Date(r.submittedAt).toISOString(),
    ]);

    const csv = [headers, ...rows].map((row) => row.map(escapeCsvCell).join(',')).join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'ksbsa-exam-results.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

  if (!unlocked) {
    return (
      <div className="flex min-h-[100svh] flex-col bg-white text-[#1a1917]">
        <header className="border-b border-black/[0.07] px-4 pt-[calc(0.875rem+env(safe-area-inset-top,0px))] pb-3.5 sm:px-8 sm:py-4 lg:px-14">
          <div className="mx-auto flex max-w-[1200px] items-center justify-between gap-4">
            <Link to="/">
              <img
                src="/images/ksb-logo-horizontal.png"
                alt="KNUST School of Business"
                className="h-7 w-auto object-contain sm:h-9"
              />
            </Link>
            <Link
              to="/"
              className="inline-flex min-h-[40px] items-center text-sm font-bold text-[#4e4c47] hover:text-[#004aad]"
            >
              Back to Site
            </Link>
          </div>
        </header>

        <main className="mx-auto flex w-full max-w-[380px] flex-1 flex-col justify-center px-4 py-12 sm:px-6 sm:py-14">
          <h1 className="text-2xl font-black">Admin Access</h1>
          <form onSubmit={handleUnlock} className="mt-6 space-y-4">
            <div>
              <label htmlFor={passId} className="block text-sm font-bold">
                Passcode
              </label>
              <input
                id={passId}
                type="password"
                autoFocus
                required
                value={passcodeInput}
                onChange={(e) => setPasscodeInput(e.target.value)}
                placeholder="Enter admin passcode"
                className="mt-1.5 h-11 w-full rounded-[10px] border border-[#d7d4cd] bg-white px-3.5 text-sm font-semibold outline-none focus:border-[#004aad]"
              />
              {authError && (
                <p className="mt-1.5 text-xs font-semibold text-[#ba342a]">{authError}</p>
              )}
            </div>

            <button
              type="submit"
              className="btn-press h-11 w-full rounded-[10px] bg-[#004aad] text-sm font-bold text-white hover:bg-[#003a88]"
            >
              Open Dashboard
            </button>
          </form>
        </main>

        <footer className="flex items-center justify-center pb-[calc(1.25rem+env(safe-area-inset-bottom,0px))] pt-4">
          <DeveloperCredit tone="on-light" align="center" />
        </footer>
      </div>
    );
  }

  return (
    <div className="min-h-[100svh] bg-white text-[#1a1917]">
      <div role="status" className="visually-hidden">
        {sortStatus}
      </div>

      <header className="border-b border-black/[0.08] px-4 pt-[calc(0.875rem+env(safe-area-inset-top,0px))] pb-3.5 sm:px-6 sm:py-4 lg:px-14">
        <div className="mx-auto flex max-w-[1280px] flex-wrap items-center justify-between gap-3 sm:gap-4">
          <div className="flex items-center gap-2.5 sm:gap-3">
            <img
              src="/images/ksb-logo-emblem.png"
              alt="KNUST School of Business"
              className="h-8 w-auto object-contain sm:h-9"
            />
            <h1 className="text-base font-black tracking-tight sm:text-lg">KSBSA Admin</h1>
          </div>

          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={() => void loadAll()}
              className="btn-press inline-flex h-10 items-center gap-1.5 rounded-[10px] border border-[#d7d4cd] bg-white px-3 text-xs font-bold text-[#4e4c47] hover:bg-[#f6f6f4] sm:gap-2 sm:px-3.5 sm:text-sm"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} strokeWidth={2} />
              <span className="hidden sm:inline">Refresh</span>
            </button>
            <button
              type="button"
              disabled={filteredAndSorted.length === 0}
              onClick={handleExportCsv}
              className="btn-press inline-flex h-10 items-center gap-1.5 rounded-[10px] bg-[#004aad] px-3.5 text-xs font-bold text-white hover:bg-[#003a88] disabled:opacity-40 sm:gap-2 sm:px-4 sm:text-sm"
            >
              <Download className="h-4 w-4" strokeWidth={2} />
              Export CSV
            </button>
            <Link
              to="/"
              className="inline-flex h-10 items-center px-2 text-xs font-bold text-[#4e4c47] hover:text-[#004aad] sm:text-sm"
            >
              Site
            </Link>
            <button
              type="button"
              onClick={handleLock}
              aria-label="Lock admin dashboard"
              className="btn-press inline-flex h-10 items-center gap-1.5 rounded-[10px] px-2 text-xs font-bold text-[#6e6c64] hover:bg-[#f6f6f4] hover:text-[#1a1917] sm:px-2.5 sm:text-sm"
            >
              <Lock className="h-4 w-4" strokeWidth={2} />
              <span className="hidden sm:inline">Lock</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1280px] px-4 py-6 pb-[calc(2.5rem+env(safe-area-inset-bottom,0px))] sm:px-6 sm:py-8 lg:px-14">
        {/* Touch-scrollable unboxed section switcher */}
        <div
          role="tablist"
          aria-label="Admin sections"
          className="scrollbar-none flex items-center gap-6 overflow-x-auto whitespace-nowrap border-b border-black/[0.08] sm:gap-8"
        >
          {(
            [
              ['results', 'Results'],
              ['controls', 'Quiz Controls'],
              ['analytics', 'Question Analytics'],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={activeTab === key}
              onClick={() => setActiveTab(key)}
              className={`relative cursor-pointer pb-3 text-sm font-extrabold transition-colors ${
                activeTab === key
                  ? 'text-[#004aad] after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:bg-[#004aad]'
                  : 'text-[#6e6c64] hover:text-[#1a1917]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* TAB 1 — Student Submissions & Grades */}
        {activeTab === 'results' && (
          <div className="pt-7">
            <dl className="grid grid-cols-2 gap-6 border-b border-black/[0.08] pb-7 sm:grid-cols-4">
              <div>
                <dt className="text-xs font-extrabold uppercase tracking-[0.08em] text-[#6e6c64]">
                  Submissions
                </dt>
                <dd className="mt-1 text-3xl font-black tabular-nums">{stats.total}</dd>
              </div>
              <div>
                <dt className="text-xs font-extrabold uppercase tracking-[0.08em] text-[#6e6c64]">
                  Unique Students
                </dt>
                <dd className="mt-1 text-3xl font-black tabular-nums">{stats.uniqueStudents}</dd>
              </div>
              <div>
                <dt className="text-xs font-extrabold uppercase tracking-[0.08em] text-[#6e6c64]">
                  Average Score
                </dt>
                <dd className="mt-1 text-3xl font-black tabular-nums">{stats.avgPercent}%</dd>
              </div>
              <div>
                <dt className="text-xs font-extrabold uppercase tracking-[0.08em] text-[#6e6c64]">
                  Highest Score
                </dt>
                <dd className="mt-1 text-3xl font-black text-[#004aad] tabular-nums">
                  {stats.highest}%
                </dd>
              </div>
            </dl>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
              <div className="relative w-full max-w-[360px]">
                <Search
                  className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#6e6c64]"
                  strokeWidth={2}
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search name, reference number, or receipt ID..."
                  aria-label="Search student submissions"
                  className="h-11 w-full rounded-[10px] border border-[#d7d4cd] bg-white pr-4 pl-10 text-sm font-semibold outline-none focus:border-[#004aad]"
                />
              </div>

              <select
                value={courseFilter}
                onChange={(e) => setCourseFilter(e.target.value)}
                aria-label="Filter by course"
                className="h-11 w-full rounded-[10px] border border-[#d7d4cd] bg-white px-3.5 text-sm font-bold text-[#1a1917] outline-none focus:border-[#004aad] sm:w-auto"
              >
                <option value="all">All Courses</option>
                {COURSES.map((course) => (
                  <option key={course.slug} value={course.slug}>
                    {course.title}
                  </option>
                ))}
              </select>
            </div>

            <div
              role="region"
              aria-labelledby={captionId}
              tabIndex={0}
              className="mt-6 overflow-x-auto border-t border-black/[0.08]"
            >
              <table className="sortable-table w-full min-w-[980px] border-collapse text-left text-sm">
                <caption id={captionId} className="visually-hidden">
                  Student quiz submissions and grades
                </caption>
                <thead>
                  <tr className="border-b border-black/[0.08] text-xs font-extrabold uppercase tracking-[0.06em] text-[#6e6c64]">
                    <th scope="col" aria-sort={sortCol === 'student' ? sortDir : undefined}>
                      <button
                        type="button"
                        aria-description="Sortable"
                        onClick={() => handleSort('student', 'Student')}
                      >
                        <span>Student</span>
                        <ArrowUp className="sort-icon h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </th>
                    <th scope="col" aria-sort={sortCol === 'indexNumber' ? sortDir : undefined}>
                      <button
                        type="button"
                        aria-description="Sortable"
                        onClick={() => handleSort('indexNumber', 'Reference Number')}
                      >
                        <span>Ref. No.</span>
                        <ArrowUp className="sort-icon h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </th>
                    <th scope="col" aria-sort={sortCol === 'attemptNumber' ? sortDir : undefined}>
                      <button
                        type="button"
                        aria-description="Sortable"
                        onClick={() => handleSort('attemptNumber', 'Attempt')}
                      >
                        <span>Attempt</span>
                        <ArrowUp className="sort-icon h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </th>
                    <th scope="col" className="px-4 py-3">
                      Reference
                    </th>
                    <th scope="col" aria-sort={sortCol === 'course' ? sortDir : undefined}>
                      <button
                        type="button"
                        aria-description="Sortable"
                        onClick={() => handleSort('course', 'Course')}
                      >
                        <span>Course</span>
                        <ArrowUp className="sort-icon h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </th>
                    <th scope="col" aria-sort={sortCol === 'score' ? sortDir : undefined}>
                      <button
                        type="button"
                        aria-description="Sortable"
                        onClick={() => handleSort('score', 'Marks')}
                      >
                        <span>Marks</span>
                        <ArrowUp className="sort-icon h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </th>
                    <th scope="col" aria-sort={sortCol === 'duration' ? sortDir : undefined}>
                      <button
                        type="button"
                        aria-description="Sortable"
                        onClick={() => handleSort('duration', 'Time Taken')}
                      >
                        <span>Time</span>
                        <ArrowUp className="sort-icon h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </th>
                    <th scope="col" aria-sort={sortCol === 'shieldCount' ? sortDir : undefined}>
                      <button
                        type="button"
                        aria-description="Sortable"
                        onClick={() => handleSort('shieldCount', 'Flags')}
                      >
                        <span>Flags</span>
                        <ArrowUp className="sort-icon h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </th>
                    <th scope="col" aria-sort={sortCol === 'submittedAt' ? sortDir : undefined}>
                      <button
                        type="button"
                        aria-description="Sortable"
                        onClick={() => handleSort('submittedAt', 'Submitted')}
                      >
                        <span>Submitted</span>
                        <ArrowUp className="sort-icon h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </th>
                    <th scope="col" className="px-4 py-3 text-right">
                      Action
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/[0.06]">
                  {filteredAndSorted.length === 0 ? (
                    <tr>
                      <td
                        colSpan={10}
                        className="px-4 py-12 text-center text-sm font-semibold text-[#6e6c64]"
                      >
                        {submissions.length === 0
                          ? 'No submissions recorded yet.'
                          : 'No matching entries.'}
                      </td>
                    </tr>
                  ) : (
                    filteredAndSorted.map((record) => {
                      const flags = record.shieldCount ?? 0;
                      return (
                        <tr key={record.submissionRef} className="hover:bg-[#f6f6f4]/70">
                          <td className="px-4 py-3.5 font-extrabold text-[#1a1917]">
                            {record.student.fullName}
                          </td>
                          <td className="px-4 py-3.5 font-bold text-[#4e4c47] tabular-nums">
                            {record.student.indexNumber || '—'}
                          </td>
                          <td className="px-4 py-3.5 font-bold text-[#4e4c47] tabular-nums">
                            #{record.attemptNumber ?? 1}
                          </td>
                          <td className="px-4 py-3.5 font-bold text-[#004aad] tabular-nums">
                            {record.submissionRef}
                          </td>
                          <td className="max-w-[220px] truncate px-4 py-3.5 font-semibold text-[#4e4c47]">
                            {record.courseTitle}
                          </td>
                          <td className="px-4 py-3.5 font-black text-[#1a1917] tabular-nums">
                            {record.score ?? 0} / {record.totalQuestions}
                            <span className="ml-1.5 text-xs font-bold text-[#6e6c64]">
                              ({record.percentage ?? 0}%)
                            </span>
                          </td>
                          <td className="px-4 py-3.5 font-bold text-[#4e4c47] tabular-nums">
                            {formatDurationSeconds(record.durationUsedSeconds)}
                          </td>
                          <td
                            className={`px-4 py-3.5 font-extrabold tabular-nums ${
                              flags > 2
                                ? 'text-[#ba342a]'
                                : flags > 0
                                  ? 'text-[#b7791f]'
                                  : 'text-[#6e6c64]'
                            }`}
                          >
                            {flags}
                          </td>
                          <td className="px-4 py-3.5 text-xs font-semibold text-[#6e6c64] tabular-nums">
                            {new Date(record.submittedAt).toLocaleString([], {
                              month: 'short',
                              day: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </td>
                          <td className="px-4 py-3.5 text-right">
                            <button
                              type="button"
                              onClick={() => void handleResetStudent(record)}
                              title={`Reset attempts for ${record.student.indexNumber || record.student.fullName} on this course`}
                              className="inline-flex cursor-pointer items-center gap-1 text-xs font-bold text-[#6e6c64] hover:text-[#ba342a]"
                            >
                              <RotateCcw className="h-3.5 w-3.5" strokeWidth={2} />
                              Reset
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 2 — Per-Course Open/Close, Duration, Attempts, Score Release */}
        {activeTab === 'controls' && (
          <div className="pt-7">
            <div className="flex items-center justify-between pb-4">
              <p className="text-sm font-semibold text-[#6e6c64]">
                Manage quiz availability, time limits, attempt limits, and score visibility.
              </p>
              <span className="text-xs font-bold text-[#004aad]">
                {savingConfig ? 'Saving…' : configSavedNote}
              </span>
            </div>

            <div className="overflow-x-auto border-t border-black/[0.08]">
              <table className="w-full min-w-[780px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-black/[0.08] text-xs font-extrabold uppercase tracking-[0.06em] text-[#6e6c64]">
                    <th scope="col" className="px-4 py-3">
                      Course
                    </th>
                    <th scope="col" className="px-4 py-3">
                      Window
                    </th>
                    <th scope="col" className="px-4 py-3">
                      Duration (min)
                    </th>
                    <th scope="col" className="px-4 py-3">
                      Max Attempts
                    </th>
                    <th scope="col" className="px-4 py-3">
                      Score Release
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/[0.06]">
                  {COURSES.map((course) => {
                    const cfg = resolveCourseConfig(course, configs);
                    return (
                      <tr key={course.slug}>
                        <td className="px-4 py-4 font-extrabold text-[#1a1917]">
                          {course.title}
                        </td>
                        <td className="px-4 py-4">
                          <button
                            type="button"
                            onClick={() =>
                              void handleUpdateCourseConfig(course.slug, { isOpen: !cfg.isOpen })
                            }
                            className={`btn-press h-9 cursor-pointer rounded-[10px] px-3.5 text-xs font-extrabold uppercase tracking-wider ${
                              cfg.isOpen
                                ? 'bg-[#004aad] text-white'
                                : 'border border-[#d7d4cd] bg-white text-[#6e6c64]'
                            }`}
                          >
                            {cfg.isOpen ? 'Open' : 'Closed'}
                          </button>
                        </td>
                        <td className="px-4 py-4">
                          <input
                            type="number"
                            min={1}
                            max={180}
                            value={cfg.durationMinutes}
                            aria-label={`Duration in minutes for ${course.title}`}
                            onChange={(e) => {
                              const mins = Math.max(1, Number(e.target.value) || 30);
                              void handleUpdateCourseConfig(course.slug, {
                                durationMinutes: mins,
                              });
                            }}
                            className="h-9 w-24 rounded-[10px] border border-[#d7d4cd] px-3 text-sm font-bold tabular-nums outline-none focus:border-[#004aad]"
                          />
                        </td>
                        <td className="px-4 py-4">
                          <select
                            value={cfg.maxAttempts}
                            aria-label={`Max attempts for ${course.title}`}
                            onChange={(e) =>
                              void handleUpdateCourseConfig(course.slug, {
                                maxAttempts: Number(e.target.value) || 2,
                              })
                            }
                            className="h-9 rounded-[10px] border border-[#d7d4cd] bg-white px-3 text-sm font-bold tabular-nums outline-none focus:border-[#004aad]"
                          >
                            <option value={1}>1</option>
                            <option value={2}>2</option>
                            <option value={3}>3</option>
                          </select>
                        </td>
                        <td className="px-4 py-4">
                          <select
                            value={cfg.scoreRelease}
                            aria-label={`Score release mode for ${course.title}`}
                            onChange={(e) =>
                              void handleUpdateCourseConfig(course.slug, {
                                scoreRelease: e.target.value === 'hold' ? 'hold' : 'immediate',
                              })
                            }
                            className="h-9 rounded-[10px] border border-[#d7d4cd] bg-white px-3 text-sm font-bold outline-none focus:border-[#004aad]"
                          >
                            <option value="immediate">Immediate</option>
                            <option value="hold">Hold until released</option>
                          </select>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 3 — Question Difficulty / Miss Rate Analytics */}
        {activeTab === 'analytics' && (
          <div className="pt-7">
            <div className="flex flex-wrap items-center justify-between gap-4 pb-5">
              <select
                value={analyticsCourseSlug}
                onChange={(e) => setAnalyticsCourseSlug(e.target.value)}
                aria-label="Select course for analytics"
                className="h-11 rounded-[10px] border border-[#d7d4cd] bg-white px-3.5 text-sm font-bold text-[#1a1917] outline-none focus:border-[#004aad]"
              >
                {COURSES.map((course) => (
                  <option key={course.slug} value={course.slug}>
                    {course.title}
                  </option>
                ))}
              </select>
              <span className="text-sm font-bold text-[#6e6c64] tabular-nums">
                {submissions.filter((s) => s.courseSlug === analyticsCourseSlug).length} submissions
                analyzed
              </span>
            </div>

            <div className="overflow-x-auto border-t border-black/[0.08]">
              <table className="w-full min-w-[720px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-black/[0.08] text-xs font-extrabold uppercase tracking-[0.06em] text-[#6e6c64]">
                    <th scope="col" className="w-16 px-4 py-3">
                      Q#
                    </th>
                    <th scope="col" className="px-4 py-3">
                      Question
                    </th>
                    <th scope="col" className="w-28 px-4 py-3">
                      Correct
                    </th>
                    <th scope="col" className="w-28 px-4 py-3 text-right">
                      Miss Rate
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/[0.06]">
                  {questionAnalytics.map((row) => (
                    <tr key={row.id}>
                      <td className="px-4 py-3.5 font-black text-[#004aad] tabular-nums">
                        Q{row.id}
                      </td>
                      <td className="px-4 py-3.5 font-semibold text-[#1a1917]">{row.prompt}</td>
                      <td className="px-4 py-3.5 font-bold text-[#4e4c47] tabular-nums">
                        {row.correct} / {row.attempts}
                      </td>
                      <td
                        className={`px-4 py-3.5 text-right font-black tabular-nums ${
                          row.attempts > 0 && row.missRate >= 60
                            ? 'text-[#ba342a]'
                            : 'text-[#1a1917]'
                        }`}
                      >
                        {row.attempts > 0 ? `${row.missRate}%` : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </main>

      <footer className="mx-auto flex max-w-[1280px] items-center justify-end px-4 pb-[calc(1.5rem+env(safe-area-inset-bottom,0px))] pt-2 sm:px-6 lg:px-14">
        <DeveloperCredit tone="on-light" align="right" />
      </footer>
    </div>
  );
}
