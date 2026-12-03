import { useMemo, useState } from 'react';
import { Check, Minus, X } from 'lucide-react';
import type { OptionKey, QuizQuestion } from '../types/exam';

type ReviewFilter = 'all' | 'wrong' | 'correct' | 'skipped';

interface AnswerReviewListProps {
  questions: QuizQuestion[];
  answers: Record<number, OptionKey>;
  optionOrders?: Record<number, OptionKey[]>;
  onClose?: () => void;
}

const DISPLAY_LETTERS: OptionKey[] = ['A', 'B', 'C', 'D', 'E'];

export function AnswerReviewList({
  questions,
  answers,
  optionOrders,
  onClose,
}: AnswerReviewListProps) {
  const [filter, setFilter] = useState<ReviewFilter>('all');

  const evaluated = useMemo(() => {
    return questions.map((question, index) => {
      const selectedKey = answers[question.id];
      const status: 'correct' | 'wrong' | 'skipped' = !selectedKey
        ? 'skipped'
        : selectedKey === question.correctOption
          ? 'correct'
          : 'wrong';
      return {
        question,
        displayNumber: index + 1,
        selectedKey,
        status,
      };
    });
  }, [questions, answers]);

  const counts = useMemo(() => {
    let correct = 0;
    let wrong = 0;
    let skipped = 0;
    for (const item of evaluated) {
      if (item.status === 'correct') correct += 1;
      else if (item.status === 'wrong') wrong += 1;
      else skipped += 1;
    }
    return { all: evaluated.length, correct, wrong, skipped };
  }, [evaluated]);

  const visibleItems = useMemo(() => {
    if (filter === 'all') return evaluated;
    return evaluated.filter((item) => item.status === filter);
  }, [evaluated, filter]);

  const filterButtons: Array<{ key: ReviewFilter; label: string; count: number }> = [
    { key: 'all', label: 'All', count: counts.all },
    { key: 'wrong', label: 'Wrong', count: counts.wrong },
    { key: 'correct', label: 'Correct', count: counts.correct },
    ...(counts.skipped > 0 ? [{ key: 'skipped' as const, label: 'Skipped', count: counts.skipped }] : []),
  ];

  return (
    <section
      aria-label="Answer review"
      className="border-t border-black/[0.08] pt-8 sm:pt-10"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-black tracking-tight text-[#1a1917] sm:text-xl">
            Answer Review
          </h2>
          <p className="mt-0.5 text-xs font-semibold text-[#6e6c64] tabular-nums">
            {counts.correct} correct · {counts.wrong} wrong
            {counts.skipped > 0 ? ` · ${counts.skipped} skipped` : ''}
          </p>
        </div>

        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="btn-press inline-flex h-9 items-center gap-1.5 rounded-[10px] border border-[#d7d4cd] bg-white px-3.5 text-xs font-bold text-[#4e4c47] hover:bg-[#f6f6f4]"
          >
            Hide Review
          </button>
        )}
      </div>

      {/* Filter pills */}
      <div
        role="tablist"
        aria-label="Filter reviewed questions"
        className="mt-5 flex flex-wrap items-center gap-2 border-b border-black/[0.08] pb-4"
      >
        {filterButtons.map((tab) => {
          const active = filter === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setFilter(tab.key)}
              className={`btn-press inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-[10px] px-3.5 text-xs font-bold tabular-nums transition-colors ${
                active
                  ? 'bg-[#004aad] text-white'
                  : 'border border-[#d7d4cd] bg-white text-[#4e4c47] hover:bg-[#f6f6f4]'
              }`}
            >
              <span>{tab.label}</span>
              <span className={active ? 'text-white/80' : 'text-[#6e6c64]'}>({tab.count})</span>
            </button>
          );
        })}
      </div>

      {visibleItems.length === 0 ? (
        <p className="py-10 text-sm font-semibold text-[#6e6c64]">
          {filter === 'wrong'
            ? 'No wrong answers on this attempt.'
            : filter === 'correct'
              ? 'No correct answers recorded on this attempt.'
              : 'No questions match this filter.'}
        </p>
      ) : (
        <ol className="divide-y divide-black/[0.08]">
          {visibleItems.map(({ question, displayNumber, selectedKey, status }) => {
            const optOrder = optionOrders?.[question.id];
            const orderedOptions =
              optOrder && optOrder.length === question.options.length
                ? optOrder
                    .map((k) => question.options.find((o) => o.key === k))
                    .filter((o): o is NonNullable<typeof o> => Boolean(o))
                : question.options;

            return (
              <li key={question.id} className="py-6 sm:py-7">
                <div className="flex items-start justify-between gap-3">
                  <p className="text-[15px] font-bold leading-relaxed text-[#1a1917] sm:text-base">
                    <span className="mr-2 font-black text-[#004aad] tabular-nums">
                      {displayNumber}.
                    </span>
                    {question.prompt}
                  </p>

                  <span
                    className={`mt-0.5 inline-flex shrink-0 items-center gap-1 text-xs font-extrabold ${
                      status === 'correct'
                        ? 'text-[#15803d]'
                        : status === 'wrong'
                          ? 'text-[#ba342a]'
                          : 'text-[#6e6c64]'
                    }`}
                  >
                    {status === 'correct' && <Check className="h-3.5 w-3.5" strokeWidth={2.75} />}
                    {status === 'wrong' && <X className="h-3.5 w-3.5" strokeWidth={2.75} />}
                    {status === 'skipped' && <Minus className="h-3.5 w-3.5" strokeWidth={2.5} />}
                    <span>
                      {status === 'correct'
                        ? 'Correct'
                        : status === 'wrong'
                          ? 'Wrong'
                          : 'Skipped'}
                    </span>
                  </span>
                </div>

                <ul className="mt-3.5 space-y-1.5">
                  {orderedOptions.map((opt, optIdx) => {
                    const displayLetter = DISPLAY_LETTERS[optIdx] ?? opt.key;
                    const isCorrect = opt.key === question.correctOption;
                    const isSelected = selectedKey === opt.key;

                    let rowStyle = 'bg-transparent text-[#6e6c64]';
                    let letterStyle = 'text-[#6e6c64]';
                    let tag: string | null = null;
                    let tagStyle = '';

                    if (isCorrect && isSelected) {
                      rowStyle = 'bg-[#edf9f0] text-[#14532d]';
                      letterStyle = 'text-[#15803d]';
                      tag = 'Your answer · Correct';
                      tagStyle = 'text-[#15803d]';
                    } else if (isCorrect) {
                      rowStyle = 'bg-[#edf9f0] text-[#14532d]';
                      letterStyle = 'text-[#15803d]';
                      tag = 'Correct answer';
                      tagStyle = 'text-[#15803d]';
                    } else if (isSelected) {
                      rowStyle = 'bg-[#fef2f2] text-[#991b1b]';
                      letterStyle = 'text-[#ba342a]';
                      tag = 'Your answer';
                      tagStyle = 'text-[#ba342a]';
                    }

                    return (
                      <li
                        key={opt.key}
                        className={`flex flex-col gap-1 rounded-[10px] px-3 py-2.5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4 ${rowStyle}`}
                      >
                        <div className="flex items-start gap-2.5">
                          <span className={`w-5 shrink-0 text-sm font-extrabold ${letterStyle}`}>
                            {displayLetter}.
                          </span>
                          <span
                            className={`text-sm leading-relaxed ${
                              isCorrect || isSelected ? 'font-bold' : 'font-semibold'
                            }`}
                          >
                            {opt.text}
                          </span>
                        </div>

                        {tag && (
                          <span
                            className={`ml-7 inline-flex shrink-0 items-center gap-1 text-[11px] font-extrabold uppercase tracking-[0.04em] sm:ml-0 ${tagStyle}`}
                          >
                            {isCorrect ? (
                              <Check className="h-3 w-3" strokeWidth={2.75} />
                            ) : (
                              <X className="h-3 w-3" strokeWidth={2.75} />
                            )}
                            {tag}
                          </span>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
