import { useCallback, useEffect, useId, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowUp,
  BarChart3,
  Check,
  Clock,
  Download,
  Lock,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldAlert,
  SlidersHorizontal,
  Users,
} from 'lucide-react';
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
          return (
            factor *
            ((a.percentage ?? 0) - (b.percentage ?? 0) || (a.score ?? 0) - (b.score ?? 0))
          );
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
    const flaggedCount = filteredAndSorted.filter((r) => (r.shieldCount ?? 0) > 0).length;
    return { total, uniqueStudents, avgPercent, highest, flaggedCount };
  }, [filteredAndSorted]);

  const openCourseCount = useMemo(
    () => COURSES.filter((c) => resolveCourseConfig(c, configs).isOpen).length,
    [configs],
  );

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

  // Asymmetric editorial sign-in wall matching the KSBSA Desk aesthetic
  if (!unlocked) {
    return (
      <div className="flex min-h-[100svh] flex-col bg-white text-[#15171c]">
        <header className="sticky top-0 z-40 border-b border-black/[0.04] bg-white/95 pt-[env(safe-area-inset-top,0px)] backdrop-blur-sm">
          <div className="mx-auto flex h-14 max-w-[1360px] items-center justify-between gap-4 px-4 sm:h-16 sm:px-8 lg:px-14">
            <Link to="/" className="inline-flex shrink-0 items-center">
              <img
                src="/images/ksb-logo-horizontal.png"
                alt="KNUST School of Business"
                className="h-7 w-auto object-contain sm:h-8 lg:h-9"
              />
            </Link>
            <span className="text-xs font-bold text-[#5c584f] sm:text-sm">Exam Desk</span>
          </div>
        </header>

        <main className="mx-auto grid w-full max-w-[1360px] flex-1 grid-cols-1 lg:grid-cols-[1.05fr_0.95fr]">
          {/* Left editorial photographic panel */}
          <div className="relative flex flex-col justify-between overflow-hidden bg-[#0c2647] px-6 py-12 text-white sm:px-12 lg:px-16 lg:py-16">
            <img
              src="/images/exam-desk-stage.jpg"
              alt=""
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 h-full w-full object-cover object-[center_22%]"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#06162e]/45 via-[#06162e]/15 to-[#051328]/88"
            />
            <img
              src="/images/ksb-logo-emblem.png"
              alt=""
              aria-hidden="true"
              className="relative z-10 h-10 w-auto self-start object-contain brightness-0 invert opacity-95"
            />

            <div className="relative z-10 my-12 lg:my-0">
              <h1
                className="font-extrabold leading-[0.94] tracking-[-0.03em] text-white"
                style={{ fontSize: 'clamp(2.8rem, 5.4vw, 4.75rem)' }}
              >
                Exam
                <br />
                Desk
              </h1>
              <p className="mt-4 max-w-[360px] text-[15px] font-medium leading-relaxed text-white/80">
                Monitor live timed attempts, review integrity flags, and export graded results.
              </p>
            </div>

            <div aria-hidden="true" className="relative z-10 hidden h-4 lg:block" />
          </div>

          {/* Right calm passcode canvas */}
          <div className="flex flex-col justify-between px-6 py-12 sm:px-12 lg:px-20 lg:py-16">
            <div aria-hidden="true" className="hidden lg:block" />
            <div className="w-full max-w-[360px]">
              <h2 className="text-2xl font-extrabold tracking-tight text-[#15171c]">Unlock desk</h2>
              <p className="mt-1.5 text-sm font-medium text-[#5c584f]">
                Enter the invigilator passcode to manage quizzes and grades.
              </p>

              <form onSubmit={handleUnlock} className="mt-7 space-y-4">
                <label htmlFor={passId} className="block">
                  <span className="text-xs font-bold text-[#3f3d38]">Passcode</span>
                  <input
                    id={passId}
                    type="password"
                    autoFocus
                    required
                    value={passcodeInput}
                    onChange={(e) => {
                      setPasscodeInput(e.target.value);
                      if (authError) setAuthError('');
                    }}
                    placeholder="Enter admin passcode"
                    className="mt-1.5 h-12 w-full rounded-[16px] border border-black/[0.1] bg-[#f6f7f9] px-4 text-sm font-semibold text-[#15171c] outline-none transition-colors focus:border-[#004aad] focus:bg-white"
                  />
                </label>

                {authError && (
                  <p role="alert" className="text-xs font-bold text-[#b3261e]">
                    {authError}
                  </p>
                )}

                <button
                  type="submit"
                  className="btn-press h-12 w-full cursor-pointer rounded-full bg-[#004aad] px-6 text-sm font-bold text-white hover:bg-[#003a88]"
                >
                  Open Exam Desk
                </button>
              </form>
            </div>

            <div className="mt-12 flex justify-end">
              <DeveloperCredit tone="on-light" align="right" />
            </div>
          </div>
        </main>
      </div>
    );
  }

  const navItems: { id: AdminTab; label: string; count: number; icon: typeof Users }[] = [
    { id: 'results', label: 'Results', count: submissions.length, icon: Users },
    { id: 'controls', label: 'Quiz Controls', count: COURSES.length, icon: SlidersHorizontal },
    { id: 'analytics', label: 'Question Analytics', count: questionAnalytics.length, icon: BarChart3 },
  ];

  const activeAnalyticsSubs = submissions.filter((s) => s.courseSlug === analyticsCourseSlug).length;

  return (
    <div className="flex min-h-[100svh] flex-col bg-white text-[#15171c]">
      <div role="status" className="visually-hidden">
        {sortStatus}
      </div>

      {/* Focused admin-only topbar */}
      <header className="sticky top-0 z-40 border-b border-black/[0.04] bg-white/95 pt-[env(safe-area-inset-top,0px)] backdrop-blur-sm">
        <div className="mx-auto flex h-14 max-w-[1360px] items-center justify-between gap-3 px-4 sm:h-16 sm:px-8 lg:px-14">
          <div className="flex items-center gap-3">
            <img
              src="/images/ksb-logo-horizontal.png"
              alt="KNUST School of Business"
              className="h-7 w-auto object-contain sm:h-8 lg:h-9"
            />
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void loadAll()}
              disabled={loading}
              aria-label={loading ? 'Refreshing results' : 'Refresh results'}
              className="btn-press inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full bg-[#f6f7f9] px-3.5 text-xs font-bold text-[#3f3d38] transition-colors hover:bg-[#e7effa] hover:text-[#004aad] disabled:opacity-60"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} strokeWidth={2.2} />
              <span className="hidden sm:inline">Refresh</span>
            </button>
            <button
              type="button"
              onClick={handleLock}
              aria-label="Lock exam desk"
              className="btn-press inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full bg-[#f6f7f9] px-3.5 text-xs font-bold text-[#3f3d38] transition-colors hover:bg-red-50 hover:text-[#b3261e]"
            >
              <Lock className="h-3.5 w-3.5" strokeWidth={2.2} />
              <span className="hidden sm:inline">Lock</span>
            </button>
          </div>
        </div>
      </header>

      {/* Persistent Left Rail + Main Workspace */}
      <div className="mx-auto grid w-full max-w-[1360px] flex-1 grid-cols-1 lg:grid-cols-[296px_1fr]">
        <aside className="flex flex-col justify-between bg-[#f6f7f9] px-4 py-6 sm:px-8 lg:sticky lg:top-16 lg:min-h-[calc(100svh-4rem)] lg:py-8 lg:pr-8 lg:pl-14">
          <div className="space-y-6">
            <div>
              <p className="text-base font-extrabold tracking-tight text-[#15171c]">Exam Desk</p>
              <p className="mt-0.5 text-xs font-medium text-[#5c584f]">Timed quiz invigilation</p>
            </div>

            <button
              type="button"
              disabled={filteredAndSorted.length === 0}
              onClick={handleExportCsv}
              className="btn-press inline-flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#004aad] px-5 text-sm font-bold text-white hover:bg-[#003a88] disabled:cursor-default disabled:opacity-45"
            >
              <Download className="h-4 w-4" strokeWidth={2.2} />
              <span>Export CSV</span>
            </button>

            <nav
              aria-label="Exam desk sections"
              className="scrollbar-none -mx-3 flex gap-1 overflow-x-auto lg:flex-col lg:gap-1 lg:overflow-visible"
            >
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveTab(item.id)}
                    className={`flex shrink-0 cursor-pointer items-center justify-between gap-3 rounded-[16px] px-3 py-2.5 text-left text-sm font-bold transition-colors lg:w-full ${
                      active
                        ? 'bg-white text-[#004aad] shadow-[0_1px_2px_rgba(15,20,30,0.05)]'
                        : 'text-[#5c584f] hover:bg-white/60 hover:text-[#15171c]'
                    }`}
                  >
                    <span className="inline-flex items-center gap-2.5 whitespace-nowrap">
                      <Icon className="h-4 w-4" strokeWidth={2.1} />
                      {item.label}
                    </span>
                    <span
                      className={`text-xs font-bold tabular-nums ${
                        active ? 'text-[#004aad]' : 'text-[#5c584f]'
                      }`}
                    >
                      {item.count}
                    </span>
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Bottom Live Windows Segmented Card */}
          <div className="mt-8 rounded-[20px] bg-white p-4 shadow-[0_1px_2px_rgba(15,20,30,0.05)] lg:mt-12">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2 text-[14px] font-semibold text-[#15171c]">
                <Clock className="h-4 w-4 text-[#5c584f]" strokeWidth={2.1} aria-hidden="true" />
                <span>Exam Windows</span>
              </span>
              <span className="text-xs font-bold text-[#004aad] tabular-nums">
                {openCourseCount}/{COURSES.length}
              </span>
            </div>

            <div className="mt-3.5 flex h-2 items-stretch gap-[3px]" aria-hidden="true">
              {COURSES.map((course) => {
                const isOpen = resolveCourseConfig(course, configs).isOpen;
                return (
                  <span
                    key={course.slug}
                    className={`flex-1 rounded-[3px] ${
                      isOpen ? 'bg-[#004aad]' : 'bg-black/[0.09]'
                    }`}
                  />
                );
              })}
            </div>

            <p className="mt-2.5 flex items-center justify-between gap-2 text-[12px] font-medium text-[#5c584f] tabular-nums">
              <span>{openCourseCount} open now</span>
              <span className={stats.flaggedCount > 0 ? 'font-semibold text-[#b3261e]' : ''}>
                {stats.flaggedCount} flagged
              </span>
            </p>
          </div>
        </aside>

        {/* Main Focus Canvas */}
        <main className="flex min-h-[calc(100svh-4rem)] min-w-0 flex-col px-4 py-8 sm:px-8 lg:py-10 lg:pr-14 lg:pl-12">
          {/* TAB 1 — Results */}
          {activeTab === 'results' && (
            <div className="flex-1">
              <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">Results</h1>
                  <p className="mt-1 text-sm font-medium text-[#5c584f]">
                    Graded submissions across active and completed attempts.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <label className="relative flex-1 sm:w-64">
                    <span className="sr-only">Search student submissions</span>
                    <Search
                      className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#5c584f]"
                      strokeWidth={2}
                      aria-hidden="true"
                    />
                    <input
                      type="search"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Name, ref no., receipt…"
                      className="h-11 w-full rounded-[16px] border border-black/[0.08] bg-[#f6f7f9] pr-4 pl-10 text-sm font-medium outline-none transition-colors focus:border-[#004aad] focus:bg-white"
                    />
                  </label>
                  <select
                    value={courseFilter}
                    onChange={(e) => setCourseFilter(e.target.value)}
                    aria-label="Filter by course"
                    className="h-11 rounded-[16px] border border-black/[0.08] bg-[#f6f7f9] px-3.5 text-sm font-semibold text-[#15171c] outline-none transition-colors focus:border-[#004aad] focus:bg-white"
                  >
                    <option value="all">All courses</option>
                    {COURSES.map((course) => (
                      <option key={course.slug} value={course.slug}>
                        {course.title}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Asymmetric Snapshot Banner — one dominant score paired with compact counts */}
              <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-[1.3fr_1fr]">
                <div className="relative overflow-hidden rounded-[24px] bg-[#004aad] p-6 text-white">
                  <p className="text-xs font-semibold text-white/75">Class average</p>
                  <p className="mt-1 text-5xl font-extrabold tracking-tight tabular-nums">
                    {stats.avgPercent}%
                  </p>
                  <p className="mt-2 text-xs font-medium text-white/75">
                    {stats.total} {stats.total === 1 ? 'submission' : 'submissions'} in view
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="flex flex-col justify-between rounded-[20px] bg-[#f6f7f9] p-4">
                    <span className="text-xs font-semibold text-[#5c584f]">Students</span>
                    <span className="text-3xl font-extrabold text-[#15171c] tabular-nums">
                      {stats.uniqueStudents}
                    </span>
                  </div>
                  <div className="flex flex-col justify-between rounded-[20px] bg-[#f6f7f9] p-4">
                    <span className="text-xs font-semibold text-[#5c584f]">Highest</span>
                    <span className="text-3xl font-extrabold text-[#004aad] tabular-nums">
                      {stats.highest}%
                    </span>
                  </div>
                </div>
              </div>

              {/* Airy table */}
              <div
                role="region"
                aria-labelledby={captionId}
                tabIndex={0}
                className="mt-6 overflow-x-auto rounded-[20px] bg-[#f6f7f9] p-1.5"
              >
                <table className="sortable-table w-full min-w-[920px] border-collapse text-left text-sm">
                  <caption id={captionId} className="visually-hidden">
                    Student quiz submissions and grades
                  </caption>
                  <thead>
                    <tr className="text-[11px] font-bold uppercase tracking-[0.06em] text-[#5c584f]">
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
                  <tbody className="divide-y divide-black/[0.04] rounded-[16px] bg-white">
                    {filteredAndSorted.length === 0 ? (
                      <tr>
                        <td
                          colSpan={8}
                          className="rounded-[16px] px-4 py-14 text-center text-sm font-semibold text-[#5c584f]"
                        >
                          {submissions.length === 0
                            ? 'No submissions recorded yet.'
                            : 'No matching entries.'}
                        </td>
                      </tr>
                    ) : (
                      filteredAndSorted.map((record) => {
                        const flags = record.shieldCount ?? 0;
                        const pct = record.percentage ?? 0;
                        return (
                          <tr
                            key={record.submissionRef}
                            className="transition-colors hover:bg-[#f6f7f9]/70"
                          >
                            <td className="px-4 py-3.5">
                              <p className="font-bold text-[#15171c]">
                                {record.student.fullName}
                              </p>
                              <p className="text-[11px] font-semibold text-[#004aad] tabular-nums">
                                {record.submissionRef} · #{record.attemptNumber ?? 1}
                              </p>
                            </td>
                            <td className="px-4 py-3.5 font-semibold text-[#3f3d38] tabular-nums">
                              {record.student.indexNumber || '—'}
                            </td>
                            <td className="max-w-[200px] truncate px-4 py-3.5 font-medium text-[#3f3d38]">
                              {record.courseTitle}
                            </td>
                            <td className="px-4 py-3.5 tabular-nums">
                              <span
                                className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-bold ${
                                  pct >= 70
                                    ? 'bg-emerald-50 text-[#1f7a4d]'
                                    : pct >= 50
                                      ? 'bg-[#e7effa] text-[#004aad]'
                                      : 'bg-red-50 text-[#b3261e]'
                                }`}
                              >
                                {record.score ?? 0}/{record.totalQuestions} · {pct}%
                              </span>
                            </td>
                            <td className="px-4 py-3.5 font-semibold text-[#3f3d38] tabular-nums">
                              {formatDurationSeconds(record.durationUsedSeconds)}
                            </td>
                            <td className="px-4 py-3.5 tabular-nums">
                              {flags > 0 ? (
                                <span
                                  className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-bold ${
                                    flags > 2
                                      ? 'bg-red-50 text-[#b3261e]'
                                      : 'bg-amber-50 text-[#7f5a17]'
                                  }`}
                                >
                                  <ShieldAlert className="h-3 w-3" strokeWidth={2.2} />
                                  {flags}
                                </span>
                              ) : (
                                <span className="text-xs font-semibold text-[#5c584f]">0</span>
                              )}
                            </td>
                            <td className="px-4 py-3.5 text-xs font-medium text-[#5c584f] tabular-nums">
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
                                className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-full bg-[#f6f7f9] px-3 text-xs font-bold text-[#5c584f] transition-colors hover:bg-red-50 hover:text-[#b3261e]"
                              >
                                <RotateCcw className="h-3 w-3" strokeWidth={2.2} />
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

          {/* TAB 2 — Quiz Controls as calm toggle cards */}
          {activeTab === 'controls' && (
            <div className="flex-1">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
                    Quiz Controls
                  </h1>
                  <p className="mt-1 text-sm font-medium text-[#5c584f]">
                    Open or close exam windows, tune durations, attempts, and score visibility.
                  </p>
                </div>
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#004aad]">
                  {configSavedNote && <Check className="h-3.5 w-3.5" strokeWidth={2.4} />}
                  {savingConfig ? 'Saving…' : configSavedNote}
                </span>
              </div>

              <div className="mt-6 grid grid-cols-1 gap-3.5 md:grid-cols-2">
                {COURSES.map((course) => {
                  const cfg = resolveCourseConfig(course, configs);
                  return (
                    <article
                      key={course.slug}
                      className="flex flex-col justify-between gap-4 rounded-[20px] bg-[#f6f7f9] p-5 transition-colors"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <h2 className="text-base font-extrabold leading-snug text-[#15171c]">
                            {course.title}
                          </h2>
                          <p className="mt-1 text-xs font-medium text-[#5c584f] tabular-nums">
                            {course.questions.length} questions ·{' '}
                            {course.year === 'year-1' ? 'Level 100' : 'Level 200'}
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() =>
                            void handleUpdateCourseConfig(course.slug, { isOpen: !cfg.isOpen })
                          }
                          className={`btn-press shrink-0 cursor-pointer rounded-full px-4 py-1.5 text-xs font-bold transition-colors ${
                            cfg.isOpen
                              ? 'bg-[#004aad] text-white hover:bg-[#003a88]'
                              : 'bg-white text-[#5c584f] hover:text-[#15171c]'
                          }`}
                        >
                          {cfg.isOpen ? 'Open' : 'Closed'}
                        </button>
                      </div>

                      <div className="grid grid-cols-3 gap-2.5">
                        <label className="block">
                          <span className="text-[11px] font-semibold text-[#5c584f]">Minutes</span>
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
                            className="mt-1 h-10 w-full rounded-[12px] border border-black/[0.06] bg-white px-3 text-sm font-bold text-[#15171c] tabular-nums outline-none focus:border-[#004aad]"
                          />
                        </label>

                        <label className="block">
                          <span className="text-[11px] font-semibold text-[#5c584f]">Attempts</span>
                          <select
                            value={cfg.maxAttempts >= 100 ? 999 : cfg.maxAttempts}
                            aria-label={`Max attempts for ${course.title}`}
                            onChange={(e) =>
                              void handleUpdateCourseConfig(course.slug, {
                                maxAttempts: Number(e.target.value) || 999,
                              })
                            }
                            className="mt-1 h-10 w-full rounded-[12px] border border-black/[0.06] bg-white px-2.5 text-xs font-bold text-[#15171c] tabular-nums outline-none focus:border-[#004aad]"
                          >
                            <option value={999}>Unlimited</option>
                            <option value={1}>1</option>
                            <option value={2}>2</option>
                            <option value={3}>3</option>
                            <option value={5}>5</option>
                          </select>
                        </label>

                        <label className="block">
                          <span className="text-[11px] font-semibold text-[#5c584f]">Scores</span>
                          <select
                            value={cfg.scoreRelease}
                            aria-label={`Score release mode for ${course.title}`}
                            onChange={(e) =>
                              void handleUpdateCourseConfig(course.slug, {
                                scoreRelease: e.target.value === 'hold' ? 'hold' : 'immediate',
                              })
                            }
                            className="mt-1 h-10 w-full rounded-[12px] border border-black/[0.06] bg-white px-2.5 text-xs font-bold text-[#15171c] outline-none focus:border-[#004aad]"
                          >
                            <option value="immediate">Immediate</option>
                            <option value="hold">Hold</option>
                          </select>
                        </label>
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 3 — Ranked Question Difficulty List */}
          {activeTab === 'analytics' && (
            <div className="flex-1">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
                    Question Analytics
                  </h1>
                  <p className="mt-1 text-sm font-medium text-[#5c584f]">
                    Ranked by miss rate so difficult items stand out immediately.
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  <select
                    value={analyticsCourseSlug}
                    onChange={(e) => setAnalyticsCourseSlug(e.target.value)}
                    aria-label="Select course for analytics"
                    className="h-11 rounded-[16px] border border-black/[0.08] bg-[#f6f7f9] px-4 text-sm font-semibold text-[#15171c] outline-none focus:border-[#004aad] focus:bg-white"
                  >
                    {COURSES.map((course) => (
                      <option key={course.slug} value={course.slug}>
                        {course.title}
                      </option>
                    ))}
                  </select>
                  <span className="text-xs font-bold text-[#5c584f] tabular-nums">
                    {activeAnalyticsSubs} analyzed
                  </span>
                </div>
              </div>

              <div className="mt-6 space-y-2.5">
                {questionAnalytics.map((row) => {
                  const highMiss = row.attempts > 0 && row.missRate >= 60;
                  return (
                    <article
                      key={row.id}
                      className="rounded-[20px] bg-[#f6f7f9] p-4 sm:px-5 sm:py-4"
                    >
                      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                        <div className="flex min-w-0 items-start gap-3">
                          <span className="inline-flex h-7 w-10 shrink-0 items-center justify-center rounded-full bg-white text-xs font-extrabold text-[#004aad] tabular-nums">
                            Q{row.id}
                          </span>
                          <p className="text-sm font-semibold leading-snug text-[#15171c]">
                            {row.prompt}
                          </p>
                        </div>

                        <div className="flex shrink-0 items-center gap-3 pl-13 text-xs font-bold tabular-nums sm:pl-0">
                          <span className="text-[#5c584f]">
                            {row.correct}/{row.attempts} right
                          </span>
                          <span className={highMiss ? 'text-[#b3261e]' : 'text-[#15171c]'}>
                            {row.attempts > 0 ? `${row.missRate}% missed` : '—'}
                          </span>
                        </div>
                      </div>

                      <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-black/[0.08]">
                        <div
                          className={`h-full rounded-full ${
                            highMiss ? 'bg-[#b3261e]' : 'bg-[#004aad]'
                          }`}
                          style={{ width: `${row.attempts > 0 ? Math.max(2, row.missRate) : 0}%` }}
                        />
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>
          )}

          <div className="mt-12 flex justify-end">
            <DeveloperCredit tone="on-light" align="right" />
          </div>
        </main>
      </div>
    </div>
  );
}
