import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, BookOpen, Clock, Download, RotateCcw } from 'lucide-react';
import { getCourseBySlug } from '../data/courses';
import {
  clearExamSession,
  countAnswered,
  countStudentAttempts,
  createExamSession,
  fetchCourseConfigs,
  formatCountdown,
  formatDurationMinutes,
  formatDurationUsed,
  generateSubmissionRef,
  getOrderedQuestions,
  getRemainingMs,
  gradeAnswers,
  isUnlimitedAttempts,
  loadExamSession,
  postSubmissionToServer,
  recordSubmission,
  resolveCourseConfig,
  saveExamSession,
} from '../lib/examSession';
import { useExamProtection } from '../lib/examProtection';
import { SubmitQuizDialog } from '../components/SubmitQuizDialog';
import { ClosingSection } from '../components/ClosingSection';
import { ExamWatermark } from '../components/ExamWatermark';
import { AnswerReviewList } from '../components/AnswerReviewList';
import type { CourseConfigMap, ExamSession, OptionKey, SubmissionRecord } from '../types/exam';

const FIVE_MINUTES_MS = 5 * 60 * 1000;
const ONE_MINUTE_MS = 60 * 1000;
const DISPLAY_LETTERS: OptionKey[] = ['A', 'B', 'C', 'D', 'E'];

export function QuizPage() {
  const { slug } = useParams<{ slug: string }>();
  const course = useMemo(() => getCourseBySlug(slug), [slug]);

  const [configs, setConfigs] = useState<CourseConfigMap>({});
  const [session, setSession] = useState<ExamSession | null>(() =>
    course ? loadExamSession(course.slug) : null,
  );
  const [remainingMs, setRemainingMs] = useState<number>(() =>
    session && session.status === 'active' ? getRemainingMs(session.deadlineAt) : 0,
  );
  const [submitModalOpen, setSubmitModalOpen] = useState(false);
  const [liveAnnouncement, setLiveAnnouncement] = useState('');
  const [syncingSubmission, setSyncingSubmission] = useState(false);
  const [retryingSync, setRetryingSync] = useState(false);
  const [showReview, setShowReview] = useState(false);
  const autoSyncedRef = useRef<string | null>(null);
  const reviewSectionRef = useRef<HTMLDivElement>(null);

  // Direct-URL check-in state
  const [fullName, setFullName] = useState('');
  const [indexNumber, setIndexNumber] = useState('');
  const [acceptedTimer, setAcceptedTimer] = useState(false);
  const [nameTouched, setNameTouched] = useState(false);
  const [indexTouched, setIndexTouched] = useState(false);
  const [checkInAttempted, setCheckInAttempted] = useState(false);
  const [checkingAttempts, setCheckingAttempts] = useState(false);
  const [attemptLimitError, setAttemptLimitError] = useState('');

  const warnedFiveRef = useRef(false);
  const warnedOneRef = useRef(false);
  const nameId = useId();
  const indexId = useId();

  const courseConfig = useMemo(
    () => (course ? resolveCourseConfig(course, configs) : null),
    [course, configs],
  );

  useEffect(() => {
    void fetchCourseConfigs().then(setConfigs);
  }, []);

  const handleShieldTriggered = useCallback(() => {
    setSession((prev) => {
      if (!prev || prev.status !== 'active') return prev;
      const updated: ExamSession = {
        ...prev,
        shieldCount: (prev.shieldCount ?? 0) + 1,
      };
      saveExamSession(updated);
      return updated;
    });
  }, []);

  const { isShielded, dismissShield } = useExamProtection(
    session?.status === 'active',
    handleShieldTriggered,
  );

  useEffect(() => {
    if (!course) return;
    const loaded = loadExamSession(course.slug);
    setSession(loaded);
    setRemainingMs(loaded && loaded.status === 'active' ? getRemainingMs(loaded.deadlineAt) : 0);
    setSubmitModalOpen(false);
    warnedFiveRef.current = false;
    warnedOneRef.current = false;
  }, [course]);

  useEffect(() => {
    if (!session || session.status !== 'active') return;

    const tick = () => {
      const left = getRemainingMs(session.deadlineAt);
      setRemainingMs(left);

      if (left <= FIVE_MINUTES_MS && left > ONE_MINUTE_MS && !warnedFiveRef.current) {
        warnedFiveRef.current = true;
        setLiveAnnouncement('Five minutes remaining.');
      }

      if (left <= ONE_MINUTE_MS && left > 0 && !warnedOneRef.current) {
        warnedOneRef.current = true;
        setLiveAnnouncement('Under one minute remaining. Submit before zero.');
      }

      if (left <= 0) {
        setSubmitModalOpen(false);
        setSession((prev) => {
          if (!prev || prev.status !== 'active') return prev;
          const expired: ExamSession = { ...prev, status: 'expired' };
          saveExamSession(expired);
          return expired;
        });
        setLiveAnnouncement('Time expired. Submissions closed.');
      }
    };

    tick();
    const timer = window.setInterval(tick, 250);
    return () => window.clearInterval(timer);
  }, [session?.status, session?.deadlineAt]);

  useEffect(() => {
    if (session?.status !== 'active') return;
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [session?.status]);

  const handleSelectOption = useCallback((questionId: number, originalOptionKey: OptionKey) => {
    setSession((prev) => {
      if (!prev || prev.status !== 'active') return prev;
      if (Date.now() >= prev.deadlineAt) {
        const expired: ExamSession = { ...prev, status: 'expired' };
        saveExamSession(expired);
        return expired;
      }
      const next: ExamSession = {
        ...prev,
        answers: {
          ...prev.answers,
          [questionId]: originalOptionKey,
        },
      };
      saveExamSession(next);
      return next;
    });
  }, []);

  const handleGoToPage = useCallback(
    (nextPage: number) => {
      if (!course) return;
      const totalPages = Math.ceil(course.questions.length / course.questionsPerPage);
      const clamped = Math.max(0, Math.min(totalPages - 1, nextPage));
      setSession((prev) => {
        if (!prev || prev.status !== 'active') return prev;
        const updated: ExamSession = { ...prev, currentPage: clamped };
        saveExamSession(updated);
        return updated;
      });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [course],
  );

  const handleConfirmSubmit = useCallback(() => {
    if (!course || !courseConfig || !session || session.status !== 'active') return;
    setSubmitModalOpen(false);

    const now = Date.now();
    if (now >= session.deadlineAt) {
      const expired: ExamSession = { ...session, status: 'expired' };
      saveExamSession(expired);
      setSession(expired);
      return;
    }

    const submissionRef = generateSubmissionRef(course.slug);
    const { score, totalQuestions, percentage } = gradeAnswers(course.questions, session.answers);

    const submitted: ExamSession = {
      ...session,
      status: 'submitted',
      submittedAt: now,
      submissionRef,
      score,
      totalQuestions,
      percentage,
      scoreReleaseAtSubmit: courseConfig.scoreRelease,
      syncStatus: 'pending',
    };
    saveExamSession(submitted);
    setSession(submitted);

    const recordToSend: SubmissionRecord = {
      submissionRef,
      courseSlug: course.slug,
      courseTitle: course.title,
      student: session.student,
      attemptNumber: session.attemptNumber ?? 1,
      startedAt: session.startedAt,
      submittedAt: now,
      durationUsedSeconds: Math.max(1, Math.round((now - session.startedAt) / 1000)),
      answeredCount: countAnswered(session.answers),
      score,
      totalQuestions,
      percentage,
      shieldCount: session.shieldCount ?? 0,
      answers: session.answers,
    };

    autoSyncedRef.current = submissionRef;
    setSyncingSubmission(true);
    void recordSubmission(recordToSend)
      .then((ok) => {
        setSession((current) => {
          if (!current || current.submissionRef !== submissionRef) return current;
          const updated: ExamSession = {
            ...current,
            syncStatus: ok ? 'synced' : 'pending',
          };
          saveExamSession(updated);
          return updated;
        });
      })
      .finally(() => {
        setSyncingSubmission(false);
      });
  }, [course, courseConfig, session]);

  useEffect(() => {
    if (
      !course ||
      !session ||
      session.status !== 'submitted' ||
      session.syncStatus !== 'pending' ||
      !session.submittedAt ||
      !session.submissionRef ||
      autoSyncedRef.current === session.submissionRef
    ) {
      return;
    }

    const refToSync = session.submissionRef;
    autoSyncedRef.current = refToSync;
    const grade =
      typeof session.score === 'number'
        ? {
            score: session.score,
            totalQuestions: session.totalQuestions ?? course.questions.length,
            percentage: session.percentage ?? 0,
          }
        : gradeAnswers(course.questions, session.answers);

    setSyncingSubmission(true);
    void postSubmissionToServer({
      submissionRef: refToSync,
      courseSlug: course.slug,
      courseTitle: course.title,
      student: session.student,
      attemptNumber: session.attemptNumber ?? 1,
      startedAt: session.startedAt,
      submittedAt: session.submittedAt,
      durationUsedSeconds: Math.max(
        1,
        Math.round((session.submittedAt - session.startedAt) / 1000),
      ),
      answeredCount: countAnswered(session.answers),
      score: grade.score,
      totalQuestions: grade.totalQuestions,
      percentage: grade.percentage,
      shieldCount: session.shieldCount ?? 0,
      answers: session.answers,
    })
      .then((ok) => {
        if (!ok) return;
        setSession((current) => {
          if (!current || current.submissionRef !== refToSync) return current;
          const updated: ExamSession = { ...current, syncStatus: 'synced' };
          saveExamSession(updated);
          return updated;
        });
      })
      .finally(() => {
        setSyncingSubmission(false);
      });
  }, [course, session]);

  const handleRetrySync = async () => {
    if (!course || !session || session.status !== 'submitted' || !session.submittedAt || !session.submissionRef) {
      return;
    }
    setRetryingSync(true);
    try {
      const grade =
        typeof session.score === 'number'
          ? {
              score: session.score,
              totalQuestions: session.totalQuestions ?? course.questions.length,
              percentage: session.percentage ?? 0,
            }
          : gradeAnswers(course.questions, session.answers);

      const ok = await postSubmissionToServer({
        submissionRef: session.submissionRef,
        courseSlug: course.slug,
        courseTitle: course.title,
        student: session.student,
        attemptNumber: session.attemptNumber ?? 1,
        startedAt: session.startedAt,
        submittedAt: session.submittedAt,
        durationUsedSeconds: Math.max(
          1,
          Math.round((session.submittedAt - session.startedAt) / 1000),
        ),
        answeredCount: countAnswered(session.answers),
        score: grade.score,
        totalQuestions: grade.totalQuestions,
        percentage: grade.percentage,
        shieldCount: session.shieldCount ?? 0,
        answers: session.answers,
      });

      if (ok) {
        const updated: ExamSession = { ...session, syncStatus: 'synced' };
        saveExamSession(updated);
        setSession(updated);
      }
    } finally {
      setRetryingSync(false);
    }
  };

  const handleRetake = async () => {
    if (!course || !session || !courseConfig) return;
    const priorAttempts = await countStudentAttempts(
      course.slug,
      session.student.indexNumber,
      session.student.fullName,
    );
    if (!isUnlimitedAttempts(courseConfig.maxAttempts) && priorAttempts >= courseConfig.maxAttempts) {
      return;
    }
    clearExamSession(course.slug);
    const fresh = createExamSession(
      course,
      session.student,
      courseConfig.durationMinutes,
      priorAttempts + 1,
    );
    warnedFiveRef.current = false;
    warnedOneRef.current = false;
    setShowReview(false);
    setSession(fresh);
    setRemainingMs(getRemainingMs(fresh.deadlineAt));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDownloadReceipt = async (scoreVisible: boolean) => {
    if (!course || !session || session.status !== 'submitted' || !session.submittedAt || !courseConfig) {
      return;
    }
    const computed =
      typeof session.score === 'number'
        ? {
            score: session.score,
            totalQuestions: session.totalQuestions ?? course.questions.length,
            percentage: session.percentage ?? 0,
          }
        : gradeAnswers(course.questions, session.answers);

    const { downloadResultReceiptPdf } = await import('../lib/receiptPdf');
    await downloadResultReceiptPdf({
      submissionRef: session.submissionRef ?? course.slug,
      courseTitle: course.title,
      studentName: session.student.fullName,
      indexNumber: session.student.indexNumber,
      attemptNumber: session.attemptNumber ?? 1,
      maxAttempts: isUnlimitedAttempts(courseConfig.maxAttempts)
        ? undefined
        : courseConfig.maxAttempts,
      answeredCount: countAnswered(session.answers),
      totalQuestions: computed.totalQuestions,
      durationUsedLabel: formatDurationUsed(session.startedAt, session.submittedAt),
      submittedAt: session.submittedAt,
      scoreVisible,
      score: computed.score,
      percentage: computed.percentage,
    });
  };

  if (!course || !courseConfig) {
    return (
      <main className="flex min-h-[100svh] flex-col items-center justify-center bg-white px-6 text-center text-[#1a1917]">
        <h1 className="text-2xl font-black">Quiz not found</h1>
        <Link
          to="/"
          className="btn-press mt-6 inline-flex h-11 items-center gap-2 rounded-full bg-[#004aad] px-5 text-sm font-bold text-white hover:bg-[#003a88]"
        >
          <ArrowLeft className="h-4 w-4" strokeWidth={2} />
          Back to Quizzes
        </Link>
      </main>
    );
  }

  // Closed Gate when no active/submitted session exists
  if (!session && !courseConfig.isOpen) {
    return (
      <div className="flex min-h-[100svh] flex-col bg-white text-[#1a1917]">
        <header className="border-b border-black/[0.07] px-4 pt-[calc(0.875rem+env(safe-area-inset-top,0px))] pb-3.5 sm:px-8 sm:py-4 lg:px-14">
          <div className="mx-auto flex max-w-[1120px] items-center justify-between">
            <Link to="/">
              <img
                src="/images/ksb-logo-horizontal.png"
                alt="KNUST School of Business"
                className="h-7 w-auto object-contain sm:h-9"
              />
            </Link>
          </div>
        </header>

        <main className="mx-auto flex w-full max-w-[480px] flex-1 flex-col justify-center px-6 py-14">
          <p className="text-xs font-extrabold uppercase tracking-[0.14em] text-[#6e6c64]">
            Closed
          </p>
          <h1 className="mt-2 text-2xl font-black leading-snug">{course.title}</h1>
          <p className="mt-2 text-sm font-semibold text-[#4e4c47]">
            This quiz is not currently open for attempts.
          </p>
          <div className="mt-8 flex items-center gap-4">
            <Link
              to="/#quizzes"
              className="btn-press inline-flex h-11 items-center gap-2 rounded-full bg-[#004aad] px-5 text-sm font-bold text-white hover:bg-[#003a88]"
            >
              <ArrowLeft className="h-4 w-4" strokeWidth={2} />
              Back to Quizzes
            </Link>
            <Link to="/results" className="text-sm font-bold text-[#004aad] hover:underline">
              Check Results
            </Link>
          </div>
        </main>
      </div>
    );
  }

  // Direct-URL Check-In
  if (!session) {
    const nameValid = fullName.trim().length >= 2;
    const trimmedIndex = indexNumber.trim();
    const indexValid = trimmedIndex === '' || /^[A-Za-z0-9-]{5,15}$/.test(trimmedIndex);
    const showNameError = (nameTouched || checkInAttempted) && !nameValid;
    const showIndexError = (indexTouched || checkInAttempted) && !indexValid;

    const handleDirectStart = async (event: React.FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      setCheckInAttempted(true);
      setAttemptLimitError('');
      if (!nameValid || !indexValid || !acceptedTimer) return;

      const normalizedIndex = indexNumber.trim().toUpperCase();
      const trimmedName = fullName.trim();
      setCheckingAttempts(true);
      try {
        const priorAttempts = await countStudentAttempts(
          course.slug,
          normalizedIndex,
          trimmedName,
        );
        if (!isUnlimitedAttempts(courseConfig.maxAttempts) && priorAttempts >= courseConfig.maxAttempts) {
          setAttemptLimitError(
            `Maximum ${courseConfig.maxAttempts} attempts reached for ${normalizedIndex || trimmedName}.`,
          );
          return;
        }

        const created = createExamSession(
          course,
          { fullName: trimmedName, indexNumber: normalizedIndex },
          courseConfig.durationMinutes,
          priorAttempts + 1,
        );
        setSession(created);
        setRemainingMs(getRemainingMs(created.deadlineAt));
      } finally {
        setCheckingAttempts(false);
      }
    };

    return (
      <div className="flex min-h-[100svh] flex-col bg-white text-[#1a1917]">
        <header className="border-b border-black/[0.07] px-4 pt-[calc(0.875rem+env(safe-area-inset-top,0px))] pb-3.5 sm:px-8 sm:py-4 lg:px-14">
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

        <main className="mx-auto flex w-full max-w-[460px] flex-1 flex-col justify-center px-4 py-10 sm:px-6 sm:py-12">
          <h1 className="text-2xl font-black leading-snug">{course.title}</h1>
          <p className="mt-1.5 text-sm font-semibold text-[#6e6c64] tabular-nums">
            {formatDurationMinutes(courseConfig.durationMinutes)} · {course.questions.length}{' '}
            questions · {courseConfig.maxAttempts} attempts max
          </p>

          <form onSubmit={handleDirectStart} noValidate className="mt-8 space-y-4">
            <div>
              <label htmlFor={nameId} className="block text-sm font-bold">
                Name <span className="text-[#ba342a]" aria-hidden="true">*</span>
              </label>
              <input
                id={nameId}
                type="text"
                required
                minLength={2}
                autoComplete="name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                onBlur={() => setNameTouched(true)}
                aria-invalid={showNameError ? 'true' : 'false'}
                placeholder="Kwame Mensah"
                className="field-input mt-1.5 h-11 w-full rounded-[16px] border border-[#d7d4cd] bg-white px-3.5 text-base font-semibold outline-none focus:border-[#004aad] sm:text-sm"
              />
              {showNameError && (
                <p className="mt-1 text-xs font-semibold text-[#ba342a]">Enter your name.</p>
              )}
            </div>

            <div>
              <label htmlFor={indexId} className="block text-sm font-bold">
                Reference Number <span className="text-[#ba342a]" aria-hidden="true">*</span>{' '}
                <span className="font-semibold text-[#6e6c64]">(optional)</span>
              </label>
              <input
                id={indexId}
                type="text"
                pattern="[A-Za-z0-9\-]{5,15}"
                autoComplete="off"
                autoCapitalize="characters"
                autoCorrect="off"
                spellCheck={false}
                value={indexNumber}
                onChange={(e) => {
                  setIndexNumber(e.target.value);
                  setAttemptLimitError('');
                }}
                onBlur={() => setIndexTouched(true)}
                aria-invalid={showIndexError ? 'true' : 'false'}
                placeholder="2094812"
                className="field-input mt-1.5 h-11 w-full rounded-[16px] border border-[#d7d4cd] bg-white px-3.5 text-base font-semibold uppercase outline-none focus:border-[#004aad] sm:text-sm"
              />
              {showIndexError && (
                <p className="mt-1 text-xs font-semibold text-[#ba342a]">
                  Enter a valid reference number or leave blank.
                </p>
              )}
            </div>

            <label className="flex cursor-pointer items-center gap-2.5 pt-1 text-sm font-semibold text-[#4e4c47]">
              <input
                type="checkbox"
                checked={acceptedTimer}
                onChange={(e) => setAcceptedTimer(e.target.checked)}
                className="ksb-check h-4 w-4 shrink-0"
              />
              <span>Start the {formatDurationMinutes(courseConfig.durationMinutes)} timer now.</span>
            </label>
            {checkInAttempted && !acceptedTimer && (
              <p className="text-xs font-semibold text-[#ba342a]">Confirm the timer to continue.</p>
            )}

            {attemptLimitError && (
              <p className="text-xs font-semibold text-[#ba342a]">
                {attemptLimitError}{' '}
                <Link to="/results" className="text-[#004aad] underline underline-offset-2">
                  View results
                </Link>
              </p>
            )}

            <div className="flex items-center justify-end gap-3 pt-4">
              <Link
                to="/"
                className="btn-press inline-flex h-11 items-center rounded-[20px] border border-[#d7d4cd] bg-white px-5 text-sm font-bold text-[#4e4c47] hover:bg-[#f6f6f4]"
              >
                Cancel
              </Link>
              <button
                type="submit"
                disabled={checkingAttempts}
                className="btn-press h-11 rounded-full bg-[#004aad] px-6 text-sm font-bold text-white hover:bg-[#003a88] disabled:opacity-50"
              >
                {checkingAttempts ? 'Starting…' : 'Start Quiz'}
              </button>
            </div>
          </form>
        </main>
      </div>
    );
  }

  // Submitted Confirmation — matches the redesigned Official Result Slip & zero-divider aesthetic
  if (session.status === 'submitted') {
    const answeredCount = countAnswered(session.answers);
    const attemptNumber = session.attemptNumber ?? 1;
    const unlimited = isUnlimitedAttempts(courseConfig.maxAttempts);
    const canRetake = (unlimited || attemptNumber < courseConfig.maxAttempts) && courseConfig.isOpen;
    const scoreVisible = courseConfig.scoreRelease === 'immediate';
    const grade =
      typeof session.score === 'number'
        ? {
            score: session.score,
            totalQuestions: session.totalQuestions ?? course.questions.length,
            percentage: session.percentage ?? 0,
          }
        : gradeAnswers(course.questions, session.answers);

    const pct = Math.max(0, Math.min(100, grade.percentage));
    const bandBg =
      pct >= 70 ? 'bg-[#edf9f0]' : pct >= 50 ? 'bg-[#ecf2fc]' : 'bg-[#fdf0ef]';
    const bandText =
      pct >= 70 ? 'text-[#1f7a4d]' : pct >= 50 ? 'text-[#004aad]' : 'text-[#b3261e]';
    const bandBar =
      pct >= 70 ? 'bg-[#1f7a4d]' : pct >= 50 ? 'bg-[#004aad]' : 'bg-[#b3261e]';
    const bandLabel =
      pct >= 70 ? 'Distinction band' : pct >= 50 ? 'Pass band' : 'Review advised';

    const metaTiles: Array<{ label: string; value: string; highlight?: boolean }> = [
      { label: 'Student name', value: session.student.fullName },
      { label: 'Reference number', value: session.student.indexNumber || '—' },
      {
        label: 'Attempt',
        value: unlimited
          ? `Attempt ${attemptNumber}`
          : `Attempt ${attemptNumber} of ${courseConfig.maxAttempts}`,
      },
      {
        label: 'Time taken',
        value: session.submittedAt
          ? formatDurationUsed(session.startedAt, session.submittedAt)
          : '—',
      },
      { label: 'Answered', value: `${answeredCount} of ${grade.totalQuestions}` },
      { label: 'Receipt ID', value: session.submissionRef ?? '—', highlight: true },
    ];

    return (
      <div className="bg-white text-[#15171c]">
        <div className="flex flex-col sm:min-h-[100svh]">
          <header className="sticky top-0 z-30 border-b border-black/[0.04] bg-white/95 pt-[env(safe-area-inset-top,0px)] backdrop-blur-sm">
            <div className="mx-auto flex h-14 max-w-[1120px] items-center justify-between gap-4 px-4 sm:h-16 sm:px-8 lg:px-14">
              <Link to="/" className="inline-flex shrink-0 items-center">
                <img
                  src="/images/ksb-logo-horizontal.png"
                  alt="KNUST School of Business"
                  className="h-7 w-auto object-contain sm:h-8 lg:h-9"
                />
              </Link>
              <Link
                to="/results"
                className="inline-flex h-9 items-center rounded-full bg-[#f6f7f9] px-4 text-xs font-bold text-[#3f3d38] transition-colors hover:bg-[#e7effa] hover:text-[#004aad] sm:text-sm"
              >
                All results
              </Link>
            </div>
          </header>

          <main className="mx-auto flex w-full max-w-[660px] flex-1 flex-col justify-center px-4 py-10 sm:px-6 sm:py-14">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center rounded-full bg-[#e7effa] px-3 py-1 text-[11px] font-bold uppercase tracking-[0.05em] text-[#004aad]">
                {unlimited ? `Attempt ${attemptNumber}` : `Attempt ${attemptNumber} of ${courseConfig.maxAttempts}`}
              </span>
              {session.submittedAt && (
                <span className="text-xs font-medium text-[#5c584f]">
                  {new Date(session.submittedAt).toLocaleString([], {
                    month: 'short',
                    day: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </span>
              )}
            </div>

            <h1 className="mt-3 text-2xl font-extrabold leading-tight tracking-tight text-[#15171c] sm:text-3xl">
              {course.title}
            </h1>

            {/* Focal Score Card with Visual Gauge */}
            {scoreVisible ? (
              <div className={`mt-6 rounded-[24px] p-6 sm:p-7 ${bandBg}`}>
                <div className="flex items-end justify-between gap-4">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-[0.07em] text-[#5c584f]">
                      Final score
                    </p>
                    <p className="mt-1.5 text-5xl font-extrabold tracking-tight text-[#15171c] tabular-nums sm:text-6xl">
                      {grade.score}
                      <span className="text-2xl font-bold text-[#5c584f]">
                        {' '}
                        / {grade.totalQuestions}
                      </span>
                    </p>
                  </div>

                  <div className="text-right">
                    <p className={`text-3xl font-extrabold leading-none tabular-nums sm:text-4xl ${bandText}`}>
                      {pct}%
                    </p>
                    <p className={`mt-1.5 text-[11px] font-bold uppercase tracking-[0.05em] ${bandText}`}>
                      {bandLabel}
                    </p>
                  </div>
                </div>

                <div
                  role="progressbar"
                  aria-label="Percentage score"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={pct}
                  className="mt-5 h-2.5 w-full overflow-hidden rounded-full bg-white"
                >
                  <div
                    className={`h-full rounded-full ${bandBar}`}
                    style={{ width: `${pct > 0 ? Math.max(3, pct) : 0}%` }}
                  />
                </div>
              </div>
            ) : (
              <div className="mt-6 rounded-[24px] bg-[#f6f7f9] p-6">
                <p className="text-base font-extrabold text-[#15171c]">
                  Submission recorded
                </p>
                <p className="mt-1 text-sm font-medium text-[#5c584f]">
                  Your answers are saved. Scores will appear in Results once released.
                </p>
              </div>
            )}

            {session.syncStatus === 'pending' && !syncingSubmission && (
              <div className="mt-4 flex items-center justify-between gap-3 rounded-[18px] bg-[#fdf1dc] px-4 py-3 text-xs font-bold text-[#8a5408]">
                <span>Saved locally — waiting to sync with server.</span>
                <button
                  type="button"
                  disabled={retryingSync}
                  onClick={() => void handleRetrySync()}
                  className="text-[#004aad] underline underline-offset-2"
                >
                  {retryingSync ? 'Syncing…' : 'Retry sync'}
                </button>
              </div>
            )}

            {/* Zero-divider 2-column Rounded Metadata Tiles */}
            <dl className="mt-5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {metaTiles.map((tile) => (
                <div key={tile.label} className="rounded-[18px] bg-[#f6f7f9] px-4 py-3.5">
                  <dt className="text-[11px] font-bold uppercase tracking-[0.06em] text-[#5c584f]">
                    {tile.label}
                  </dt>
                  <dd
                    className={`mt-1 truncate text-sm font-bold tabular-nums ${
                      tile.highlight ? 'text-[#004aad]' : 'text-[#15171c]'
                    }`}
                  >
                    {tile.value}
                  </dd>
                </div>
              ))}
            </dl>

            <div className="mt-7 flex flex-wrap items-center gap-2.5">
              {canRetake && (
                <button
                  type="button"
                  onClick={() => void handleRetake()}
                  className="btn-press inline-flex h-11 cursor-pointer items-center gap-2 rounded-full bg-[#004aad] px-6 text-sm font-bold text-white hover:bg-[#003a88]"
                >
                  <RotateCcw className="h-4 w-4" strokeWidth={2.1} />
                  {unlimited
                    ? `Try again (Attempt ${attemptNumber + 1})`
                    : `Retake quiz (${attemptNumber + 1}/${courseConfig.maxAttempts})`}
                </button>
              )}

              {scoreVisible && (
                <button
                  type="button"
                  onClick={() => {
                    const next = !showReview;
                    setShowReview(next);
                    if (next) {
                      window.requestAnimationFrame(() => {
                        reviewSectionRef.current?.scrollIntoView({
                          behavior: 'smooth',
                          block: 'start',
                        });
                      });
                    }
                  }}
                  className={`btn-press inline-flex h-11 cursor-pointer items-center gap-2 rounded-full px-5 text-sm font-bold transition-colors ${
                    showReview
                      ? 'bg-[#e7effa] text-[#004aad]'
                      : 'bg-[#f6f7f9] text-[#15171c] hover:bg-[#e7effa] hover:text-[#004aad]'
                  }`}
                >
                  <BookOpen className="h-4 w-4" strokeWidth={2.1} />
                  {showReview ? 'Hide review' : 'Review answers'}
                </button>
              )}

              <button
                type="button"
                onClick={() => void handleDownloadReceipt(scoreVisible)}
                className="btn-press inline-flex h-11 cursor-pointer items-center gap-2 rounded-full bg-[#f6f7f9] px-5 text-sm font-bold text-[#3f3d38] transition-colors hover:bg-[#e7effa] hover:text-[#004aad]"
              >
                <Download className="h-4 w-4" strokeWidth={2.1} />
                PDF slip
              </button>

              <Link
                to="/"
                className="btn-press inline-flex h-11 items-center gap-1.5 rounded-full px-4 text-sm font-bold text-[#5c584f] transition-colors hover:text-[#004aad]"
              >
                <ArrowLeft className="h-4 w-4" strokeWidth={2.1} />
                Quizzes
              </Link>
            </div>
          </main>
        </div>

        {scoreVisible && showReview && (
          <div
            ref={reviewSectionRef}
            className="mx-auto w-full max-w-[740px] px-4 pb-16 sm:px-6 sm:pb-20"
          >
            <AnswerReviewList
              questions={getOrderedQuestions(course, session)}
              answers={session.answers}
              optionOrders={session.optionOrders}
              onClose={() => setShowReview(false)}
            />
          </div>
        )}

        <ClosingSection />
      </div>
    );
  }

  // Expired Cutoff — allows Retake if Attempt 1 of 2
  if (session.status === 'expired') {
    const attemptNumber = session.attemptNumber ?? 1;
    const unlimited = isUnlimitedAttempts(courseConfig.maxAttempts);
    const canRetake = (unlimited || attemptNumber < courseConfig.maxAttempts) && courseConfig.isOpen;

    return (
      <div className="flex min-h-[100svh] flex-col bg-white text-[#1a1917]">
        <header className="border-b border-black/[0.07] px-4 pt-[calc(0.875rem+env(safe-area-inset-top,0px))] pb-3.5 sm:px-8 sm:py-4 lg:px-14">
          <div className="mx-auto flex max-w-[1120px] items-center justify-between">
            <Link to="/">
              <img
                src="/images/ksb-logo-horizontal.png"
                alt="KNUST School of Business"
                className="h-7 w-auto object-contain sm:h-9"
              />
            </Link>
          </div>
        </header>

        <main className="mx-auto flex w-full max-w-[500px] flex-1 flex-col justify-center px-6 py-14">
          <p className="text-xs font-extrabold uppercase tracking-[0.14em] text-[#ba342a] tabular-nums">
            00:00 · Time Expired
          </p>
          <h1 className="mt-2 text-2xl font-black">Submission not accepted</h1>
          <p className="mt-2 text-sm font-semibold text-[#4e4c47]">
            The {formatDurationMinutes(courseConfig.durationMinutes)} limit for {course.title} ended
            before submission.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link
              to="/"
              className="btn-press inline-flex h-11 items-center gap-2 rounded-full bg-[#004aad] px-5 text-sm font-bold text-white hover:bg-[#003a88]"
            >
              <ArrowLeft className="h-4 w-4" strokeWidth={2} />
              Back to Quizzes
            </Link>
            {canRetake && (
              <button
                type="button"
                onClick={() => void handleRetake()}
                className="btn-press inline-flex h-11 items-center gap-2 rounded-[20px] border border-[#d7d4cd] bg-white px-4 text-sm font-bold text-[#1a1917] hover:bg-[#f6f6f4]"
              >
                <RotateCcw className="h-4 w-4" strokeWidth={2} />
                {unlimited
                  ? `Try Again (Attempt ${attemptNumber + 1})`
                  : `Retake Quiz (Attempt ${attemptNumber + 1} of ${courseConfig.maxAttempts})`}
              </button>
            )}
          </div>
        </main>
      </div>
    );
  }

  // Active Timed Quiz — Shuffled Questions & Options, Pure White Unboxed Exam Sheet
  const orderedQuestions = getOrderedQuestions(course, session);
  const totalQuestions = orderedQuestions.length;
  const perPage = course.questionsPerPage;
  const totalPages = Math.ceil(totalQuestions / perPage);
  const currentPage = Math.max(0, Math.min(totalPages - 1, session.currentPage));
  const startIndex = currentPage * perPage;
  const pageQuestions = orderedQuestions.slice(startIndex, startIndex + perPage);
  const answeredCount = countAnswered(session.answers);
  const isLastPage = currentPage === totalPages - 1;

  const firstUnansweredIdx = orderedQuestions.findIndex((q) => !session.answers[q.id]);
  const firstUnansweredNumber = firstUnansweredIdx >= 0 ? firstUnansweredIdx + 1 : null;

  const isCritical = remainingMs <= ONE_MINUTE_MS;
  const isWarning = remainingMs <= FIVE_MINUTES_MS && !isCritical;

  const handleJumpToUnanswered = () => {
    setSubmitModalOpen(false);
    if (firstUnansweredIdx >= 0) {
      handleGoToPage(Math.floor(firstUnansweredIdx / perPage));
    }
  };

  return (
    <div className="exam-protected relative min-h-[100svh] bg-white text-[#1a1917]">
      <div className="visually-hidden" aria-live={isCritical ? 'assertive' : 'polite'}>
        {liveAnnouncement}
      </div>

      {isShielded && (
        <div
          onClick={dismissShield}
          className="fixed inset-0 z-50 flex cursor-pointer flex-col items-center justify-center bg-white px-6 text-center"
        >
          <p className="text-lg font-black text-[#1a1917]">Exam view paused</p>
          <p className="mt-1.5 max-w-[360px] text-sm font-semibold text-[#6e6c64]">
            Screenshots, copying, and app switching are restricted during this exam. Tap below to
            return to your quiz.
          </p>
          {(session.shieldCount ?? 0) > 0 && (
            <p className="mt-2 text-xs font-extrabold uppercase tracking-[0.08em] text-[#ba342a] tabular-nums">
              Integrity notice #{session.shieldCount} logged
            </p>
          )}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              dismissShield();
            }}
            className="btn-press mt-6 h-11 rounded-full bg-[#004aad] px-6 text-sm font-bold text-white hover:bg-[#003a88]"
          >
            Resume Quiz
          </button>
        </div>
      )}

      <div className="exam-sheet-content">
      <ExamWatermark
        studentName={session.student.fullName}
        referenceNumber={session.student.indexNumber}
        attemptNumber={session.attemptNumber ?? 1}
      />

      <header className="sticky top-0 z-30 border-b border-black/[0.08] bg-white pt-[env(safe-area-inset-top,0px)]">
        <div className="mx-auto flex h-14 max-w-[1040px] items-center justify-between gap-3 px-4 sm:h-16 sm:gap-6 sm:px-6 lg:px-10">
          <div className="flex min-w-0 items-center gap-2.5 sm:gap-3.5">
            <img
              src="/images/ksb-logo-emblem.png"
              alt="KNUST School of Business"
              className="h-8 w-auto shrink-0 object-contain sm:h-9"
            />
            <div className="min-w-0">
              <p className="truncate text-xs font-extrabold uppercase tracking-[0.02em] text-[#1a1917] sm:text-sm">
                {course.title}
              </p>
              <p className="truncate text-[11px] font-semibold text-[#6e6c64] tabular-nums sm:text-xs">
                {session.student.fullName}
                {session.student.indexNumber ? ` · ${session.student.indexNumber}` : ''} · Attempt{' '}
                {isUnlimitedAttempts(courseConfig.maxAttempts)
                  ? session.attemptNumber ?? 1
                  : `${session.attemptNumber ?? 1}/${courseConfig.maxAttempts}`}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2.5 sm:gap-5">
            <span className="hidden text-sm font-bold text-[#6e6c64] tabular-nums sm:inline">
              {answeredCount} / {totalQuestions}
            </span>

            <div
              role="timer"
              aria-label={`Time remaining ${formatCountdown(remainingMs)}`}
              className={`inline-flex items-center gap-1.5 rounded-[16px] px-2.5 py-1.5 text-sm font-black tabular-nums sm:px-3 sm:text-base ${
                isCritical
                  ? 'timer-critical-blink'
                  : isWarning
                    ? 'bg-[#fef6e7] text-[#9a5f10]'
                    : 'text-[#1a1917]'
              }`}
            >
              <Clock className="h-4 w-4" strokeWidth={2.25} />
              <span>{formatCountdown(remainingMs)}</span>
            </div>

            <button
              type="button"
              onClick={() => setSubmitModalOpen(true)}
              className="btn-press h-9 rounded-full bg-[#004aad] px-3.5 text-xs font-bold text-white hover:bg-[#003a88] sm:h-10 sm:px-5 sm:text-sm"
            >
              Submit
            </button>
          </div>
        </div>
      </header>

      {(isWarning || isCritical) && (
        <div
          className={`border-b px-4 py-2 text-center text-xs font-bold sm:px-6 sm:py-2.5 sm:text-sm ${
            isCritical
              ? 'border-[#ba342a] bg-[#ba342a] text-white'
              : 'border-[#e9d8b4] bg-[#fef6e7] text-[#7c4b0b]'
          }`}
        >
          {isCritical
            ? 'Less than 1 minute remaining. Submit before 00:00.'
            : '5 minutes remaining.'}
        </div>
      )}

      <main className="mx-auto max-w-[700px] px-4 py-6 pb-36 sm:px-6 sm:py-10 sm:pb-20">
        <div className="flex items-baseline justify-between border-b border-black/[0.08] pb-3.5 sm:pb-4">
          <h1 className="text-xs font-extrabold uppercase tracking-[0.08em] text-[#6e6c64] tabular-nums sm:text-sm">
            Page {currentPage + 1} of {totalPages}
          </h1>
          <span className="text-xs font-bold text-[#6e6c64] tabular-nums sm:text-sm">
            <span className="sm:hidden">{answeredCount}/{totalQuestions} answered · </span>
            Q{startIndex + 1}–{Math.min(startIndex + perPage, totalQuestions)}
          </span>
        </div>

        <ol className="divide-y divide-black/[0.08]">
          {pageQuestions.map((question, idxOnPage) => {
            const displayNumber = startIndex + idxOnPage + 1;
            const selectedOriginalKey = session.answers[question.id];
            const optOrder = session.optionOrders?.[question.id];
            const orderedOptions =
              optOrder && optOrder.length === question.options.length
                ? optOrder
                    .map((k) => question.options.find((o) => o.key === k))
                    .filter((o): o is NonNullable<typeof o> => Boolean(o))
                : question.options;

            return (
              <li key={question.id} className="py-6 sm:py-8">
                <p className="text-base font-bold leading-relaxed text-[#1a1917] sm:text-[17px]">
                  <span className="mr-2 font-black text-[#004aad] tabular-nums sm:mr-2.5">
                    {displayNumber}.
                  </span>
                  {question.prompt}
                </p>

                <fieldset className="mt-3.5 space-y-1.5 border-0 p-0 sm:mt-4 sm:space-y-1">
                  <legend className="visually-hidden">
                    Options for Question {displayNumber}
                  </legend>

                  {orderedOptions.map((opt, optIdx) => {
                    const displayLetter = DISPLAY_LETTERS[optIdx] ?? opt.key;
                    const isSelected = selectedOriginalKey === opt.key;
                    const inputId = `q-${question.id}-opt-${opt.key}`;

                    return (
                      <label
                        key={opt.key}
                        htmlFor={inputId}
                        className={`flex min-h-[48px] cursor-pointer items-start gap-3 rounded-[16px] px-3 py-3 transition-colors active:bg-[#eef5ff]/70 sm:min-h-0 sm:py-2.5 ${
                          isSelected
                            ? 'bg-[#eef5ff] text-[#1a1917]'
                            : 'bg-transparent text-[#4e4c47] hover:bg-[#f6f6f4]'
                        }`}
                      >
                        <input
                          id={inputId}
                          type="radio"
                          name={`question-${question.id}`}
                          value={opt.key}
                          checked={isSelected}
                          onChange={() => handleSelectOption(question.id, opt.key)}
                          className="ksb-radio mt-1 h-4 w-4 shrink-0"
                        />
                        <span
                          className={`w-5 shrink-0 text-[15px] font-extrabold ${
                            isSelected ? 'text-[#004aad]' : 'text-[#6e6c64]'
                          }`}
                        >
                          {displayLetter}.
                        </span>
                        <span
                          className={`text-[15px] leading-relaxed ${
                            isSelected ? 'font-bold text-[#1a1917]' : 'font-semibold text-[#1a1917]'
                          }`}
                        >
                          {opt.text}
                        </span>
                      </label>
                    );
                  })}
                </fieldset>
              </li>
            );
          })}
        </ol>

        {/* Mobile scrollable page strip (peeks horizontally when many pages exist) */}
        {totalPages > 1 && (
          <div className="scrollbar-none mt-2 flex items-center gap-1 overflow-x-auto border-t border-black/[0.08] py-4 sm:hidden">
            {Array.from({ length: totalPages }, (_, pageIdx) => {
              const slice = orderedQuestions.slice(pageIdx * perPage, (pageIdx + 1) * perPage);
              const allAnswered = slice.every((q) => Boolean(session.answers[q.id]));
              const isCurrent = pageIdx === currentPage;

              return (
                <button
                  key={pageIdx}
                  type="button"
                  onClick={() => handleGoToPage(pageIdx)}
                  aria-current={isCurrent ? 'page' : undefined}
                  className={`relative h-10 w-10 shrink-0 cursor-pointer rounded-[16px] text-sm font-bold tabular-nums transition-colors ${
                    isCurrent
                      ? 'bg-[#eef5ff] font-black text-[#004aad]'
                      : allAnswered
                        ? 'text-[#1a1917]'
                        : 'text-[#6e6c64]'
                  }`}
                >
                  {pageIdx + 1}
                  {allAnswered && !isCurrent && (
                    <span
                      aria-hidden="true"
                      className="absolute bottom-1.5 left-1/2 h-1 w-1 -translate-x-1/2 rounded-full bg-[#004aad]"
                    />
                  )}
                </button>
              );
            })}
          </div>
        )}

        {/* Pagination: Fixed bottom thumb-zone bar on phones, unboxed footer row on desktop */}
        <nav
          aria-label="Quiz pages"
          className="fixed inset-x-0 bottom-0 z-30 border-t border-black/[0.08] bg-white px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom,0px))] sm:static sm:mt-2 sm:border-t sm:px-0 sm:pt-8 sm:pb-0"
        >
          <div className="mx-auto flex max-w-[700px] items-center justify-between gap-3 sm:gap-4">
            <button
              type="button"
              disabled={currentPage === 0}
              onClick={() => handleGoToPage(currentPage - 1)}
              className="btn-press inline-flex h-11 min-w-[112px] items-center justify-center gap-2 rounded-[20px] border border-[#d7d4cd] bg-white px-4 text-sm font-bold text-[#1a1917] hover:bg-[#f6f6f4] disabled:cursor-not-allowed disabled:opacity-35 sm:min-w-0 sm:px-5"
            >
              <ArrowLeft className="h-4 w-4" strokeWidth={2} />
              Previous
            </button>

            <span className="text-xs font-extrabold text-[#6e6c64] tabular-nums sm:hidden">
              {currentPage + 1} / {totalPages}
            </span>

            <div className="hidden flex-wrap items-center justify-center gap-1 sm:flex">
              {Array.from({ length: totalPages }, (_, pageIdx) => {
                const slice = orderedQuestions.slice(pageIdx * perPage, (pageIdx + 1) * perPage);
                const allAnswered = slice.every((q) => Boolean(session.answers[q.id]));
                const isCurrent = pageIdx === currentPage;

                return (
                  <button
                    key={pageIdx}
                    type="button"
                    onClick={() => handleGoToPage(pageIdx)}
                    aria-current={isCurrent ? 'page' : undefined}
                    className={`relative h-9 w-9 cursor-pointer rounded-[16px] text-sm font-bold tabular-nums transition-colors ${
                      isCurrent
                        ? 'font-black text-[#004aad] underline decoration-2 underline-offset-4'
                        : allAnswered
                          ? 'text-[#1a1917] hover:bg-[#f6f6f4]'
                          : 'text-[#6e6c64] hover:bg-[#f6f6f4]'
                    }`}
                  >
                    {pageIdx + 1}
                    {allAnswered && !isCurrent && (
                      <span
                        aria-hidden="true"
                        className="absolute bottom-1 left-1/2 h-1 w-1 -translate-x-1/2 rounded-full bg-[#004aad]"
                      />
                    )}
                  </button>
                );
              })}
            </div>

            {isLastPage ? (
              <button
                type="button"
                onClick={() => setSubmitModalOpen(true)}
                className="btn-press inline-flex h-11 min-w-[112px] items-center justify-center gap-2 rounded-full bg-[#004aad] px-5 text-sm font-bold text-white hover:bg-[#003a88] sm:min-w-0 sm:px-6"
              >
                Submit
              </button>
            ) : (
              <button
                type="button"
                onClick={() => handleGoToPage(currentPage + 1)}
                className="btn-press inline-flex h-11 min-w-[112px] items-center justify-center gap-2 rounded-full bg-[#004aad] px-4 text-sm font-bold text-white hover:bg-[#003a88] sm:min-w-0 sm:px-5"
              >
                Next
                <ArrowRight className="h-4 w-4" strokeWidth={2} />
              </button>
            )}
          </div>
        </nav>
      </main>
      </div>

      <SubmitQuizDialog
        open={submitModalOpen}
        courseTitle={course.title}
        answeredCount={answeredCount}
        totalQuestions={totalQuestions}
        remainingMs={remainingMs}
        firstUnansweredNumber={firstUnansweredNumber}
        onJumpToUnanswered={handleJumpToUnanswered}
        onCancel={() => setSubmitModalOpen(false)}
        onConfirm={handleConfirmSubmit}
      />
    </div>
  );
}
