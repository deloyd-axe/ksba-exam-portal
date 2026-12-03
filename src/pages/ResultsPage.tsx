import { useEffect, useId, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, BookOpen, Download } from 'lucide-react';
import { getCourseBySlug } from '../data/courses';
import {
  fetchCourseConfigs,
  formatDurationSeconds,
  lookupStudentSubmissions,
  resolveCourseConfig,
} from '../lib/examSession';
import { ClosingSection } from '../components/ClosingSection';
import { AnswerReviewList } from '../components/AnswerReviewList';
import type { CourseConfigMap, SubmissionRecord } from '../types/exam';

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
    } finally {
      setSearching(false);
    }
  };

  const handleDownload = async (record: SubmissionRecord, scoreVisible: boolean) => {
    const course = getCourseBySlug(record.courseSlug);
    const maxAttempts = course ? resolveCourseConfig(course, configs).maxAttempts : undefined;

    const { downloadResultReceiptPdf } = await import('../lib/receiptPdf');
    await downloadResultReceiptPdf({
      submissionRef: record.submissionRef,
      courseTitle: record.courseTitle,
      studentName: record.student.fullName,
      indexNumber: record.student.indexNumber,
      attemptNumber: record.attemptNumber ?? 1,
      maxAttempts,
      answeredCount: record.answeredCount,
      totalQuestions: record.totalQuestions,
      durationUsedLabel: formatDurationSeconds(record.durationUsedSeconds),
      submittedAt: record.submittedAt,
      scoreVisible,
      score: record.score,
      percentage: record.percentage,
    });
  };

  return (
    <div className="bg-white text-[#1a1917]">
      <div className="flex flex-col sm:min-h-[100svh]">
        <header className="border-b border-black/[0.08] px-4 pt-[calc(0.875rem+env(safe-area-inset-top,0px))] pb-3.5 sm:px-8 sm:py-4 lg:px-14">
          <div className="mx-auto flex max-w-[1120px] items-center justify-between gap-4">
            <Link to="/">
              <img
                src="/images/ksb-logo-horizontal.png"
                alt="KNUST School of Business"
                className="h-7 w-auto object-contain sm:h-9"
              />
            </Link>
            <Link
              to="/#quizzes"
              className="inline-flex min-h-[40px] items-center gap-1.5 text-sm font-bold text-[#4e4c47] hover:text-[#004aad]"
            >
              <ArrowLeft className="h-4 w-4" strokeWidth={2} />
              Quizzes
            </Link>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[700px] flex-1 px-4 py-10 sm:px-6 sm:py-14">
          <h1 className="text-2xl font-black tracking-tight sm:text-3xl">Results Lookup</h1>

          <form
            onSubmit={handleLookup}
            noValidate
            className="mt-6 grid gap-4 sm:mt-7 sm:grid-cols-[1fr_1fr_auto]"
          >
            <div>
              <label htmlFor={indexId} className="block text-sm font-bold">
                Reference Number or Name
              </label>
              <input
                id={indexId}
                type="text"
                autoCorrect="off"
                spellCheck={false}
                enterKeyHint="search"
                value={indexNumber}
                onChange={(e) => setIndexNumber(e.target.value)}
                placeholder="2094812 or Kwame Mensah"
                className="mt-1.5 h-11 w-full rounded-[10px] border border-[#d7d4cd] bg-white px-3.5 text-base font-semibold outline-none focus:border-[#004aad] sm:text-sm"
              />
            </div>

            <div>
              <label htmlFor={refId} className="block text-sm font-bold">
                Receipt ID <span className="font-semibold text-[#6e6c64]">(optional)</span>
              </label>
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
                className="mt-1.5 h-11 w-full rounded-[10px] border border-[#d7d4cd] bg-white px-3.5 text-base font-semibold uppercase outline-none focus:border-[#004aad] sm:text-sm"
              />
            </div>

            <div className="flex items-end">
              <button
                type="submit"
                disabled={searching}
                className="btn-press h-11 w-full rounded-[10px] bg-[#004aad] px-6 text-sm font-bold text-white hover:bg-[#003a88] disabled:opacity-50 sm:w-auto"
              >
                {searching ? 'Checking…' : 'Check'}
              </button>
            </div>
          </form>

          {error && <p className="mt-2 text-xs font-semibold text-[#ba342a]">{error}</p>}

          {results !== null && (
            <div className="mt-10 border-t border-black/[0.08]">
              {results.length === 0 ? (
                <p className="py-10 text-sm font-semibold text-[#6e6c64]">
                  No submitted results found for {(indexNumber.trim() || submissionRef.trim()).toUpperCase()}.
                </p>
              ) : (
                <ul className="divide-y divide-black/[0.08]">
                  {results.map((record) => {
                    const course = getCourseBySlug(record.courseSlug);
                    const scoreVisible = course
                      ? resolveCourseConfig(course, configs).scoreRelease === 'immediate'
                      : true;

                    return (
                      <li key={record.submissionRef} className="py-6">
                        <div className="flex flex-wrap items-baseline justify-between gap-4">
                          <div>
                            <h2 className="text-base font-extrabold uppercase tracking-[0.015em]">
                              {record.courseTitle}
                            </h2>
                            <p className="mt-1 text-xs font-semibold text-[#6e6c64] tabular-nums">
                              {record.student.fullName} · Attempt {record.attemptNumber ?? 1} ·{' '}
                              {record.submissionRef} ·{' '}
                              {formatDurationSeconds(record.durationUsedSeconds)}
                            </p>
                          </div>

                          <div className="flex flex-wrap items-center gap-3">
                            {scoreVisible ? (
                              <span className="text-xl font-black tabular-nums">
                                {record.score} / {record.totalQuestions}{' '}
                                <span className="text-sm font-extrabold text-[#004aad]">
                                  ({record.percentage}%)
                                </span>
                              </span>
                            ) : (
                              <span className="text-sm font-bold text-[#6e6c64]">
                                Pending release
                              </span>
                            )}

                            {scoreVisible && course && (
                              <button
                                type="button"
                                onClick={() =>
                                  setReviewingRef((prev) =>
                                    prev === record.submissionRef ? null : record.submissionRef,
                                  )
                                }
                                className={`btn-press inline-flex h-10 items-center gap-1.5 rounded-[10px] border px-3.5 text-xs font-bold ${
                                  reviewingRef === record.submissionRef
                                    ? 'border-[#004aad] bg-[#eef5ff] text-[#004aad]'
                                    : 'border-[#d7d4cd] bg-white text-[#1a1917] hover:bg-[#f6f6f4]'
                                }`}
                              >
                                <BookOpen className="h-3.5 w-3.5" strokeWidth={2} />
                                {reviewingRef === record.submissionRef
                                  ? 'Hide Review'
                                  : 'Review Answers'}
                              </button>
                            )}

                            <button
                              type="button"
                              onClick={() => void handleDownload(record, scoreVisible)}
                              aria-label={`Download results ${record.submissionRef}`}
                              className="btn-press inline-flex h-10 items-center gap-1.5 rounded-[10px] border border-[#d7d4cd] bg-white px-3.5 text-xs font-bold text-[#4e4c47] hover:bg-[#f6f6f4]"
                            >
                              <Download className="h-3.5 w-3.5" strokeWidth={2} />
                              Download Results
                            </button>
                          </div>
                        </div>

                        {scoreVisible && course && reviewingRef === record.submissionRef && (
                          <div className="mt-6">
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
              )}
            </div>
          )}
        </main>
      </div>

      <ClosingSection />
    </div>
  );
}
