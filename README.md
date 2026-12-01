# KNUST School of Business — Timed Quiz Portal

Desktop-first web application for real-time timed multiple-choice exams initiated by the Office of the 6th KSBSA Vice President.

## Running Locally

```bash
npm install
npm run dev
```

## Production Build

```bash
npm run build
```

## Project Structure

- `src/pages/LandingPage.tsx` — Four viewport-calibrated landing sections matching mockups `1.png`–`4.png` (Hero, Year 1 / Year 2 Quizzes Directory, Rules & FAQs, Closing Credits).
- `src/pages/QuizPage.tsx` — Session-aware 30-minute timed exam workspace (5 questions per page, live countdown with 5-minute warning and 1-minute blinking red indicator, hard `00:00` cutoff, no mid-quiz right/wrong disclosure).
- `src/components/StartQuizDialog.tsx` — Native `<dialog>` pre-exam briefing, student check-in, and timer acceptance gate.
- `src/components/SubmitQuizDialog.tsx` — Native `<dialog>` submission confirmation showing answered count and remaining time.
- `src/lib/examSession.ts` — Wall-clock `deadlineAt` session persistence in `localStorage` so refreshing preserves answers and never resets the timer.
- `src/data/hrmQuestions.ts` — 60 Introduction to Human Resource Management MCQs (4–5 options A–E).
- `src/data/otherCourseQuestions.ts` — Starter 10-question banks for the remaining Year 1 and Year 2 courses.
- `src/data/courses.ts` — Course catalog, rules, and FAQs.

## Adding New Slide Question Banks

1. Create a typed `QuizQuestion[]` array in `src/data/` (each item includes `id`, `prompt`, `options` A–D or A–E, and `correctOption`).
2. Register or update the course entry in `src/data/courses.ts`.
