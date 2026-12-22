import { useEffect, useId, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Award, BookOpen, Download, Search, TrendingUp } from 'lucide-react';
import { getCourseBySlug } from '../data/courses';
import {
  fetchCourseConfigs,
  formatDurationSeconds,
  isUnlimitedAttempts,
  lookupStudentSubmissions,
  resolveCourseConfig,
} from '../lib/examSession';
import { ClosingSection } from '../components/ClosingSection';
import { AnswerReviewList } from '../components/AnswerReviewList';
import type { CourseConfigMap, SubmissionRecord } from '../types/exam';

interface CourseGroup {
  courseSlug: string;
  courseTitle: string;
  scoreVisible: boolean;
  attempts: SubmissionRecord[];
  bestRecord: SubmissionRecord;
  bestPercentage: number;
  latestPercentage: number;
  averagePercentage: number;
  deltaFromPrevious: number | null;
}

export function ResultsPage() {
  const indexId = useId();
  const refId = useId();

  const [indexNumber, setIndexNumber] = useState('');
  const [submissionRef, setSubmissionRef] = useState('');
  const [results, setResults] = useState<SubmissionRecord[] | null>(null);
  const [configs, setConfigs] = useState<CourseConfigMap>({});
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState('');
  const [reviewingRef, setReviewingRef] = useState<string | null>(null);

  useEffect(() => {
    void fetchCourseConfigs().then(setConfigs);
  }, []);

  const handleLookup = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmedQuery = indexNumber.trim();
    const trimmedRef = submissionRef.trim();
    if (trimmedQuery.length < 2 && trimmedRef.length < 4) {
      setError('Enter your reference number, name, or receipt ID.');
      return;
    }

    setError('');
    setSearching(true);
    try {
      const [found, latestConfigs] = await Promise.all([
        lookupStudentSubmissions(trimmedQuery, trimmedRef),
        fetchCourseConfigs(),
      ]);
      setConfigs(latestConfigs);
      setResults(found);
      setReviewingRef(null);
    } finally {
      setSearching(false);
    }
  };

  // Group attempts by course and compute student progress highlights
  const grouped = useMemo<CourseGroup[]>(() => {
    if (!results || results.length === 0) return [];
    const byCourse = new Map<string, SubmissionRecord[]>();
    for (const r of results) {
      const list = byCourse.get(r.courseSlug) ?? [];
      list.push(r);
      byCourse.set(r.courseSlug, list);
    }
    const groups: CourseGroup[] = [];
    for (const [courseSlug, records] of byCourse.entries()) {
      const sorted = [...records].sort((a, b) => b.submittedAt - a.submittedAt);
      const course = getCourseBySlug(courseSlug);
      const scoreVisible = course
        ? resolveCourseConfig(course, configs).scoreRelease === 'immediate'
        : true;
      const bestRecord = sorted.reduce((best, cur) =>
        (cur.percentage ?? 0) > (best.percentage ?? 0) ? cur : best,
      );
      const avg = Math.round(
        sorted.reduce((sum, r) => sum + (r.percentage ?? 0), 0) / sorted.length,
      );
      const delta =
        sorted.length >= 2
          ? (sorted[0].percentage ?? 0) - (sorted[1].percentage ?? 0)
          : null;
      groups.push({
        courseSlug,
        courseTitle: sorted[0].courseTitle,
        scoreVisible,
        attempts: sorted,
        bestRecord,
        bestPercentage: bestRecord.percentage ?? 0,
        latestPercentage: sorted[0].percentage ?? 0,
        averagePercentage: avg,
        deltaFromPrevious: delta,
      });
    }
    return groups.sort((a, b) => b.attempts[0].submittedAt - a.attempts[0].submittedAt);
  }, [results, configs]);

  const overview = useMemo(() => {
    if (!results || results.length === 0) return null;
    const visible = grouped.filter((g) => g.scoreVisible);
    const overallBest =
      visible.length > 0
        ? visible.reduce((b, cur) => (cur.bestPercentage > b.bestPercentage ? cur : b))
        : null;
    const overallAvg =
      visible.length > 0
        ? Math.round(
            visible.flatMap((g) => g.attempts).reduce((s, r) => s + (r.percentage ?? 0), 0) /
              visible.flatMap((g) => g.attempts).length,
          )
        : null;
    return {
      totalAttempts: results.length,
      coursesTried: grouped.length,
      overallBest,
      overallAvg,
    };
  }, [results, grouped]);

  const handleDownload = async (
    record: SubmissionRecord,
    group: CourseGroup,
  ) => {
    const course = getCourseBySlug(record.courseSlug);
    const rawMax = course ? resolveCourseConfig(course, configs).maxAttempts : undefined;
    const maxAttempts = isUnlimitedAttempts(rawMax) ? undefined : rawMax;

    const { downloadResultReceiptPdf } = await import('../lib/receiptPdf');
    await downloadResultReceiptPdf({
      submissionRef: record.submissionRef,
      courseTitle: record.courseTitle,
      studentName: record.student.fullName,
      indexNumber: record.student.indexNumber,
      attemptNumber: record.attemptNumber ?? 1,
      maxAttempts,
      totalAttempts: group.attempts.length,
      bestPercentage: group.scoreVisible ? group.bestPercentage : undefined,
      isBestAttempt:
        group.scoreVisible && record.submissionRef === group.bestRecord.submissionRef,
      answeredCount: record.answeredCount,
      totalQuestions: record.totalQuestions,
      durationUsedLabel: formatDurationSeconds(record.durationUsedSeconds),
      submittedAt: record.submittedAt,
      scoreVisible: group.scoreVisible,
      score: record.score,
      percentage: record.percentage,
    });
  };

  return (
    <div className="bg-white text-[#15171c]">
      <div className="flex flex-col sm:min-h-[100svh]">
        <header className="sticky top-0 z-30 border-b border-black/[0.04] bg-white/95 pt-[env(safe-area-inset-top,0px)] backdrop-blur-sm">
          <div className="mx-auto flex h-14 max-w-[1160px] items-center justify-between gap-4 px-4 sm:h-16 sm:px-8 lg:px-14">
            <Link to="/" className="inline-flex shrink-0 items-center">
              <img
                src="/images/ksb-logo-horizontal.png"
                alt="KNUST School of Business"
                className="h-7 w-auto object-contain sm:h-8 lg:h-9"
              />
            </Link>
            <Link
              to="/#quizzes"
              className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#f6f7f9] px-4 text-xs font-bold text-[#3f3d38] transition-colors hover:bg-[#e7effa] hover:text-[#004aad] sm:text-sm"
            >
              <ArrowLeft className="h-3.5 w-3.5" strokeWidth={2.2} />
              Quizzes
            </Link>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[960px] flex-1 px-4 py-10 sm:px-8 sm:py-14 lg:px-14">
          {/* Calm Academic Transcript Header + Lookup */}
          <div className="max-w-[580px]">
            <h1 className="text-3xl font-extrabold tracking-tight text-[#15171c] sm:text-4xl">
              Results
            </h1>
            <p className="mt-2 text-sm font-medium text-[#5c584f]">
              Check every attempt, see your personal best, and download official result slips.
            </p>
          </div>

          <form
            onSubmit={handleLookup}
            noValidate
            className="mt-7 grid gap-3 rounded-[24px] bg-[#f6f7f9] p-4 sm:grid-cols-[1.2fr_1fr_auto] sm:p-5"
          >
            <label htmlFor={indexId} className="block">
              <span className="text-[11px] font-bold uppercase tracking-[0.06em] text-[#5c584f]">
                Reference Number or Name
              </span>
              <div className="relative mt-1.5">
                <Search
                  className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#5c584f]"
                  strokeWidth={2}
                  aria-hidden="true"
                />
                <input
                  id={indexId}
                  type="text"
                  autoCorrect="off"
                  spellCheck={false}
                  enterKeyHint="search"
                  value={indexNumber}
                  onChange={(e) => setIndexNumber(e.target.value)}
                  placeholder="2094812 or Kwame Mensah"
                  className="h-11 w-full rounded-[16px] border border-black/[0.06] bg-white pr-3.5 pl-10 text-base font-medium outline-none transition-colors focus:border-[#004aad] sm:text-sm"
                />
              </div>
            </label>

            <label htmlFor={refId} className="block">
              <span className="text-[11px] font-bold uppercase tracking-[0.06em] text-[#5c584f]">
                Receipt ID <span className="font-medium normal-case opacity-75">(optional)</span>
              </span>
              <input
                id={refId}
                type="text"
                autoCapitalize="characters"
                autoCorrect="off"
                spellCheck={false}
                enterKeyHint="search"
                value={submissionRef}
                onChange={(e) => setSubmissionRef(e.target.value)}
                placeholder="KSB-INTR-..."
                className="mt-1.5 h-11 w-full rounded-[16px] border border-black/[0.06] bg-white px-3.5 text-base font-medium uppercase outline-none transition-colors focus:border-[#004aad] sm:text-sm"
              />
            </label>

            <div className="flex items-end">
              <button
                type="submit"
                disabled={searching}
                className="btn-press h-11 w-full cursor-pointer rounded-full bg-[#004aad] px-7 text-sm font-bold text-white hover:bg-[#003a88] disabled:opacity-50 sm:w-auto"
              >
                {searching ? 'Checking…' : 'Look up'}
              </button>
            </div>
          </form>

          {error && (
            <p role="alert" className="mt-3 text-xs font-bold text-[#b3261e]">
              {error}
            </p>
          )}

          {/* Results Transcript */}
          {results !== null && (
            <div className="mt-10">
              {results.length === 0 ? (
                <div className="rounded-[24px] bg-[#f6f7f9] px-6 py-14 text-center">
                  <p className="text-base font-extrabold text-[#15171c]">No results found</p>
                  <p className="mt-1 text-sm font-medium text-[#5c584f]">
                    No submitted attempts matched{' '}
                    <span className="font-bold text-[#15171c]">
                      {(indexNumber.trim() || submissionRef.trim()).toUpperCase()}
                    </span>
                    .
                  </p>
                </div>
              ) : (
                <div className="space-y-8">
                  {/* Personal Highlights Banner */}
                  {overview && (
                    <section
                      aria-label="Your quiz highlights"
                      className="grid grid-cols-1 gap-3.5 sm:grid-cols-[1.35fr_1fr]"
                    >
                      <div className="flex flex-col justify-between rounded-[24px] bg-[#004aad] p-6 text-white">
                        <div className="flex items-center gap-2 text-xs font-semibold text-white/80">
                          <Award className="h-4 w-4" strokeWidth={2.2} aria-hidden="true" />
                          <span>Personal best</span>
                        </div>
                        {overview.overallBest ? (
                          <div className="mt-3">
                            <p className="text-5xl font-extrabold tracking-tight tabular-nums">
                              {overview.overallBest.bestPercentage}%
                            </p>
                            <p className="mt-1.5 truncate text-xs font-medium text-white/80">
                              {overview.overallBest.courseTitle}
                            </p>
                          </div>
                        ) : (
                          <p className="mt-3 text-lg font-bold text-white/90">
                            Scores pending release
                          </p>
                        )}
                      </div>

                      <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-2">
                        <div className="flex flex-col justify-between rounded-[20px] bg-[#f6f7f9] p-4">
                          <span className="text-xs font-semibold text-[#5c584f]">Attempts</span>
                          <span className="mt-2 text-2xl font-extrabold text-[#15171c] tabular-nums sm:text-3xl">
                            {overview.totalAttempts}
                          </span>
                        </div>
                        <div className="flex flex-col justify-between rounded-[20px] bg-[#f6f7f9] p-4">
                          <span className="text-xs font-semibold text-[#5c584f]">Courses</span>
                          <span className="mt-2 text-2xl font-extrabold text-[#15171c] tabular-nums sm:text-3xl">
                            {overview.coursesTried}
                          </span>
                        </div>
                        <div className="flex flex-col justify-between rounded-[20px] bg-[#f6f7f9] p-4 sm:col-span-2 sm:flex-row sm:items-center">
                          <span className="text-xs font-semibold text-[#5c584f]">Average</span>
                          <span className="mt-2 text-2xl font-extrabold text-[#004aad] tabular-nums sm:mt-0 sm:text-xl">
                            {overview.overallAvg !== null ? `${overview.overallAvg}%` : '—'}
                          </span>
                        </div>
                      </div>
                    </section>
                  )}

                  {/* Grouped Course Folios */}
                  {grouped.map((group) => {
                    const course = getCourseBySlug(group.courseSlug);
                    const chronological = [...group.attempts].sort(
                      (a, b) => a.submittedAt - b.submittedAt,
                    );

                    return (
                      <section
                        key={group.courseSlug}
                        className="rounded-[24px] bg-[#f6f7f9] p-4 sm:p-6"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-4">
                          <div>
                            <h2 className="text-lg font-extrabold tracking-tight text-[#15171c] sm:text-xl">
                              {group.courseTitle}
                            </h2>
                            <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-semibold text-[#5c584f] tabular-nums">
                              <span>
                                {group.attempts.length}{' '}
                                {group.attempts.length === 1 ? 'attempt' : 'attempts'}
                              </span>
                              {group.scoreVisible && (
                                <>
                                  <span>·</span>
                                  <span>Best {group.bestPercentage}%</span>
                                  <span>·</span>
                                  <span>Avg {group.averagePercentage}%</span>
                                </>
                              )}
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-2">
                            {group.scoreVisible &&
                              group.deltaFromPrevious !== null &&
                              group.deltaFromPrevious > 0 && (
                                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-[#1f7a4d] tabular-nums">
                                  <TrendingUp className="h-3.5 w-3.5" strokeWidth={2.2} />+
                                  {group.deltaFromPrevious}% vs previous
                                </span>
                              )}
                            {course && (
                              <Link
                                to={`/quiz/${course.slug}`}
                                className="btn-press inline-flex h-9 items-center rounded-full bg-white px-4 text-xs font-bold text-[#004aad] transition-colors hover:bg-[#e7effa]"
                              >
                                Retake quiz
                              </Link>
                            )}
                          </div>
                        </div>

                        {/* Visual score progression across unlimited attempts */}
                        {group.scoreVisible && chronological.length >= 2 && (
                          <div className="mt-4 flex items-end gap-1.5" aria-label="Score progression">
                            {chronological.map((item) => {
                              const pct = item.percentage ?? 0;
                              const isBest = item.submissionRef === group.bestRecord.submissionRef;
                              return (
                                <div
                                  key={item.submissionRef}
                                  className="flex flex-1 flex-col items-center gap-1"
                                  title={`Attempt ${item.attemptNumber ?? 1}: ${pct}%`}
                                >
                                  <span className="text-[10px] font-bold text-[#5c584f] tabular-nums">
                                    {pct}%
                                  </span>
                                  <div className="flex h-8 w-full items-end overflow-hidden rounded-[6px] bg-black/[0.06]">
                                    <div
                                      className={`w-full rounded-[6px] ${
                                        isBest ? 'bg-[#004aad]' : 'bg-[#004aad]/35'
                                      }`}
                                      style={{ height: `${Math.max(12, pct)}%` }}
                                    />
                                  </div>
                                  <span className="text-[10px] font-semibold text-[#5c584f] tabular-nums">
                                    #{item.attemptNumber ?? 1}
                                  </span>
                                </div>
                              );
                            })}
                          </div>
                        )}

                        {/* Individual Attempt Rows */}
                        <ul className="mt-4 space-y-2.5">
                          {group.attempts.map((record) => {
                            const isBest =
                              group.scoreVisible &&
                              group.attempts.length > 1 &&
                              record.submissionRef === group.bestRecord.submissionRef;
                            const pct = record.percentage ?? 0;

                            return (
                              <li
                                key={record.submissionRef}
                                className="rounded-[18px] bg-white p-4 shadow-[0_1px_2px_rgba(15,20,30,0.04)]"
                              >
                                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                                  <div className="min-w-0">
                                    <div className="flex flex-wrap items-center gap-2">
                                      <span className="text-sm font-extrabold text-[#15171c] tabular-nums">
                                        Attempt {record.attemptNumber ?? 1}
                                      </span>
                                      {isBest && (
                                        <span className="inline-flex items-center gap-1 rounded-full bg-[#e7effa] px-2.5 py-0.5 text-[11px] font-bold text-[#004aad]">
                                          <Award className="h-3 w-3" strokeWidth={2.2} />
                                          Best
                                        </span>
                                      )}
                                      {group.scoreVisible ? (
                                        <span
                                          className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-bold tabular-nums ${
                                            pct >= 70
                                              ? 'bg-emerald-50 text-[#1f7a4d]'
                                              : pct >= 50
                                                ? 'bg-[#e7effa] text-[#004aad]'
                                                : 'bg-red-50 text-[#b3261e]'
                                          }`}
                                        >
                                          {record.score}/{record.totalQuestions} · {pct}%
                                        </span>
                                      ) : (
                                        <span className="rounded-full bg-[#f6f7f9] px-2.5 py-0.5 text-xs font-bold text-[#5c584f]">
                                          Pending release
                                        </span>
                                      )}
                                    </div>

                                    <p className="mt-1 text-xs font-medium text-[#5c584f] tabular-nums">
                                      {record.student.fullName} · {record.submissionRef} ·{' '}
                                      {formatDurationSeconds(record.durationUsedSeconds)} ·{' '}
                                      {new Date(record.submittedAt).toLocaleDateString([], {
                                        month: 'short',
                                        day: 'numeric',
                                        year: 'numeric',
                                      })}
                                    </p>
                                  </div>

                                  <div className="flex shrink-0 flex-wrap items-center gap-2">
                                    {group.scoreVisible && course && (
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setReviewingRef((prev) =>
                                            prev === record.submissionRef
                                              ? null
                                              : record.submissionRef,
                                          )
                                        }
                                        className={`btn-press inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full px-4 text-xs font-bold transition-colors ${
                                          reviewingRef === record.submissionRef
                                            ? 'bg-[#004aad] text-white'
                                            : 'bg-[#f6f7f9] text-[#15171c] hover:bg-[#e7effa] hover:text-[#004aad]'
                                        }`}
                                      >
                                        <BookOpen className="h-3.5 w-3.5" strokeWidth={2.1} />
                                        {reviewingRef === record.submissionRef
                                          ? 'Hide review'
                                          : 'Review'}
                                      </button>
                                    )}

                                    <button
                                      type="button"
                                      onClick={() => void handleDownload(record, group)}
                                      aria-label={`Download results ${record.submissionRef}`}
                                      className="btn-press inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full bg-[#f6f7f9] px-4 text-xs font-bold text-[#3f3d38] transition-colors hover:bg-[#e7effa] hover:text-[#004aad]"
                                    >
                                      <Download className="h-3.5 w-3.5" strokeWidth={2.1} />
                                      PDF slip
                                    </button>
                                  </div>
                                </div>

                                {group.scoreVisible &&
                                  course &&
                                  reviewingRef === record.submissionRef && (
                                    <div className="mt-5">
                                      <AnswerReviewList
                                        questions={course.questions}
                                        answers={record.answers ?? {}}
                                        onClose={() => setReviewingRef(null)}
                                      />
                                    </div>
                                  )}
                              </li>
                            );
                          })}
                        </ul>
                      </section>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </main>
      </div>

      <ClosingSection />
    </div>
  );
}
