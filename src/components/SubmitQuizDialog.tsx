import { useEffect, useId, useRef } from 'react';
import { X } from 'lucide-react';
import { formatCountdown } from '../lib/examSession';

interface SubmitQuizDialogProps {
  open: boolean;
  courseTitle: string;
  answeredCount: number;
  totalQuestions: number;
  remainingMs: number;
  firstUnansweredNumber: number | null;
  onJumpToUnanswered?: () => void;
  onCancel: () => void;
  onConfirm: () => void;
}

export function SubmitQuizDialog({
  open,
  courseTitle,
  answeredCount,
  totalQuestions,
  remainingMs,
  firstUnansweredNumber,
  onJumpToUnanswered,
  onCancel,
  onConfirm,
}: SubmitQuizDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const unanswered = totalQuestions - answeredCount;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleClose = () => {
      const value = dialog.returnValue;
      dialog.returnValue = '';
      if (value === 'confirm') {
        onConfirm();
      } else if (value === 'jump') {
        onJumpToUnanswered?.();
      } else {
        onCancel();
      }
    };

    dialog.addEventListener('close', handleClose);
    return () => dialog.removeEventListener('close', handleClose);
  }, [onCancel, onConfirm, onJumpToUnanswered]);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      className="m-auto max-h-[90dvh] w-[min(94vw,420px)] overflow-y-auto rounded-2xl border border-black/10 bg-white p-5 text-[#1a1917] shadow-[0_24px_60px_-15px_rgba(15,23,42,0.18)] sm:p-6"
    >
      <div className="flex items-start justify-between gap-4">
        <h1 id={titleId} className="text-lg font-extrabold text-[#1a1917]">
          Submit quiz?
        </h1>
        <button
          type="button"
          onClick={() => dialogRef.current?.close('cancel')}
          aria-label="Close"
          className="btn-press -mr-2 -mt-2 inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[16px] text-[#6e6c64] hover:bg-black/[0.04] hover:text-[#1a1917]"
        >
          <X className="h-5 w-5" strokeWidth={1.75} />
        </button>
      </div>

      <p className="mt-2 text-sm font-bold text-[#4e4c47]">{courseTitle}</p>

      <p className="mt-4 text-sm font-semibold text-[#1a1917] tabular-nums">
        {answeredCount} of {totalQuestions} answered · {formatCountdown(remainingMs)} left
      </p>

      {unanswered > 0 && (
        <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm font-semibold text-[#b7791f]">
            {unanswered} {unanswered === 1 ? 'question' : 'questions'} unanswered.
          </p>
          {firstUnansweredNumber !== null && onJumpToUnanswered && (
            <button
              type="button"
              onClick={() => dialogRef.current?.close('jump')}
              className="min-h-[36px] text-sm font-extrabold text-[#004aad] underline underline-offset-2 hover:text-[#003a88]"
            >
              Go to Q{firstUnansweredNumber}
            </button>
          )}
        </div>
      )}

      <form method="dialog" className="mt-7 flex items-center justify-end gap-3">
        <button
          type="submit"
          value="cancel"
          autoFocus
          className="btn-press h-11 flex-1 rounded-[20px] border border-[#d7d4cd] bg-white px-5 text-sm font-bold text-[#4e4c47] hover:bg-[#f6f6f4] sm:flex-none"
        >
          Return
        </button>
        <button
          type="submit"
          value="confirm"
          className="btn-press h-11 flex-1 rounded-full bg-[#004aad] px-6 text-sm font-bold text-white hover:bg-[#003a88] sm:flex-none"
        >
          Submit
        </button>
      </form>
    </dialog>
  );
}
