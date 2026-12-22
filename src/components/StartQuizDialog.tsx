import { useEffect, useId, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { X } from 'lucide-react';
import { countStudentAttempts, formatDurationMinutes, isUnlimitedAttempts } from '../lib/examSession';
import type { CourseConfig, CourseQuiz, StudentInfo } from '../types/exam';

interface StartQuizDialogProps {
  course: CourseQuiz | null;
  courseConfig: CourseConfig | null;
  onClose: () => void;
  onStart: (
    course: CourseQuiz,
    student: StudentInfo,
    durationMinutes: number,
    attemptNumber: number,
  ) => void;
}

export function StartQuizDialog({
  course,
  courseConfig,
  onClose,
  onStart,
}: StartQuizDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const nameInputId = useId();
  const nameErrorId = useId();
  const indexInputId = useId();
  const indexErrorId = useId();

  const [fullName, setFullName] = useState('');
  const [indexNumber, setIndexNumber] = useState('');
  const [acceptedTimer, setAcceptedTimer] = useState(false);
  const [nameTouched, setNameTouched] = useState(false);
  const [indexTouched, setIndexTouched] = useState(false);
  const [submitAttempted, setSubmitAttempted] = useState(false);
  const [checkingAttempts, setCheckingAttempts] = useState(false);
  const [attemptLimitError, setAttemptLimitError] = useState('');

  const nameValid = fullName.trim().length >= 2;
  const trimmedIndex = indexNumber.trim();
  const indexValid = trimmedIndex === '' || /^[A-Za-z0-9-]{5,15}$/.test(trimmedIndex);

  const showNameError = (nameTouched || submitAttempted) && !nameValid;
  const showIndexError = (indexTouched || submitAttempted) && !indexValid;

  const durationMinutes = courseConfig?.durationMinutes ?? course?.durationMinutes ?? 30;
  const maxAttempts = courseConfig?.maxAttempts ?? 999;
  const unlimited = isUnlimitedAttempts(maxAttempts);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (course) {
      setFullName('');
      setIndexNumber('');
      setAcceptedTimer(false);
      setNameTouched(false);
      setIndexTouched(false);
      setSubmitAttempted(false);
      setCheckingAttempts(false);
      setAttemptLimitError('');

      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [course]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleClose = () => {
      dialog.returnValue = '';
      onClose();
    };

    dialog.addEventListener('close', handleClose);
    return () => dialog.removeEventListener('close', handleClose);
  }, [onClose]);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!course) return;

    setSubmitAttempted(true);
    setAttemptLimitError('');
    if (!nameValid || !indexValid || !acceptedTimer) {
      return;
    }

    const normalizedIndex = indexNumber.trim().toUpperCase();
    const trimmedName = fullName.trim();
    setCheckingAttempts(true);
    try {
      const priorAttempts = await countStudentAttempts(course.slug, normalizedIndex, trimmedName);
      if (!unlimited && priorAttempts >= maxAttempts) {
        setAttemptLimitError(
          `Maximum ${maxAttempts} attempts reached for ${normalizedIndex || trimmedName}.`,
        );
        return;
      }

      const dialog = dialogRef.current;
      if (dialog?.open) {
        dialog.close('start');
      }

      onStart(
        course,
        {
          fullName: trimmedName,
          indexNumber: normalizedIndex,
        },
        durationMinutes,
        priorAttempts + 1,
      );
    } finally {
      setCheckingAttempts(false);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      className="m-auto max-h-[90dvh] w-[min(94vw,460px)] overflow-y-auto rounded-2xl border border-black/10 bg-white p-0 text-[#1a1917] shadow-[0_24px_60px_-15px_rgba(15,23,42,0.18)]"
    >
      {course && (
        <form onSubmit={handleSubmit} noValidate className="flex flex-col p-5 sm:p-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h1 id={titleId} className="text-base font-extrabold leading-snug text-[#1a1917] sm:text-lg">
                {course.title}
              </h1>
              <p className="mt-1 text-sm font-semibold text-[#6e6c64] tabular-nums">
                {formatDurationMinutes(durationMinutes)} · {course.questions.length} questions ·{' '}
                {unlimited ? 'Unlimited attempts' : `${maxAttempts} attempts max`}
              </p>
            </div>
            <button
              type="button"
              onClick={() => dialogRef.current?.close('cancel')}
              aria-label="Close"
              className="btn-press -mr-2 -mt-2 inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[16px] text-[#6e6c64] hover:bg-black/[0.04] hover:text-[#1a1917]"
            >
              <X className="h-5 w-5" strokeWidth={1.75} />
            </button>
          </div>

          <div className="mt-5 space-y-4 sm:mt-6">
            <div>
              <label htmlFor={nameInputId} className="block text-sm font-bold text-[#1a1917]">
                Name <span className="text-[#ba342a]" aria-hidden="true">*</span>
              </label>
              <input
                id={nameInputId}
                type="text"
                required
                minLength={2}
                autoFocus
                autoComplete="name"
                autoCapitalize="words"
                enterKeyHint="next"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                onBlur={() => setNameTouched(true)}
                aria-invalid={showNameError ? 'true' : 'false'}
                aria-describedby={showNameError ? nameErrorId : undefined}
                placeholder="Kwame Mensah"
                className="field-input mt-1.5 h-11 w-full rounded-[16px] border border-[#d7d4cd] bg-white px-3.5 text-base font-semibold text-[#1a1917] outline-none focus:border-[#004aad] sm:text-sm"
              />
              {showNameError && (
                <p id={nameErrorId} className="mt-1 text-xs font-semibold text-[#ba342a]">
                  Enter your name.
                </p>
              )}
            </div>

            <div>
              <label htmlFor={indexInputId} className="block text-sm font-bold text-[#1a1917]">
                Reference Number <span className="text-[#ba342a]" aria-hidden="true">*</span>{' '}
                <span className="font-semibold text-[#6e6c64]">(optional)</span>
              </label>
              <input
                id={indexInputId}
                type="text"
                pattern="[A-Za-z0-9\-]{5,15}"
                autoComplete="off"
                autoCapitalize="characters"
                autoCorrect="off"
                spellCheck={false}
                enterKeyHint="done"
                value={indexNumber}
                onChange={(e) => {
                  setIndexNumber(e.target.value);
                  setAttemptLimitError('');
                }}
                onBlur={() => setIndexTouched(true)}
                aria-invalid={showIndexError ? 'true' : 'false'}
                aria-describedby={showIndexError ? indexErrorId : undefined}
                placeholder="2094812"
                className="field-input mt-1.5 h-11 w-full rounded-[16px] border border-[#d7d4cd] bg-white px-3.5 text-base font-semibold uppercase text-[#1a1917] outline-none focus:border-[#004aad] sm:text-sm"
              />
              {showIndexError && (
                <p id={indexErrorId} className="mt-1 text-xs font-semibold text-[#ba342a]">
                  Enter a valid reference number or leave blank.
                </p>
              )}
            </div>

            <label className="flex min-h-[44px] cursor-pointer items-center gap-3 pt-1 text-sm font-semibold text-[#4e4c47]">
              <input
                type="checkbox"
                checked={acceptedTimer}
                onChange={(e) => setAcceptedTimer(e.target.checked)}
                className="ksb-check h-5 w-5 shrink-0 sm:h-4 sm:w-4"
              />
              <span>Start the {formatDurationMinutes(durationMinutes)} timer now.</span>
            </label>
            {submitAttempted && !acceptedTimer && (
              <p className="text-xs font-semibold text-[#ba342a]">
                Confirm the timer to continue.
              </p>
            )}

            {attemptLimitError && (
              <p className="text-xs font-semibold text-[#ba342a]">
                {attemptLimitError}{' '}
                <Link
                  to="/results"
                  onClick={() => dialogRef.current?.close('cancel')}
                  className="text-[#004aad] underline underline-offset-2"
                >
                  View results
                </Link>
              </p>
            )}
          </div>

          <div className="mt-6 flex items-center justify-end gap-3 sm:mt-7">
            <button
              type="button"
              onClick={() => dialogRef.current?.close('cancel')}
              className="btn-press h-11 flex-1 rounded-[20px] border border-[#d7d4cd] bg-white px-5 text-sm font-bold text-[#4e4c47] hover:bg-[#f6f6f4] sm:flex-none"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={checkingAttempts}
              className="btn-press h-11 flex-1 rounded-full bg-[#004aad] px-6 text-sm font-bold text-white hover:bg-[#003a88] disabled:opacity-50 sm:flex-none"
            >
              {checkingAttempts ? 'Starting…' : 'Start Quiz'}
            </button>
          </div>
        </form>
      )}
    </dialog>
  );
}
