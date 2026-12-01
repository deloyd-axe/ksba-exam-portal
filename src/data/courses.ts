import type { CourseQuiz } from '../types/exam';
import { businessInGhanaQuestions } from './businessInGhanaQuestions';
import { businessMathPart1Questions, businessMathPart2Questions } from './businessMathQuestions';
import { hrmPart1Questions, hrmPart2Questions } from './hrmQuestions';
import { ictPart1Questions, ictPart2Questions } from './ictInBusinessQuestions';
import {
  internationalBusinessPart1Questions,
  internationalBusinessPart2Questions,
} from './internationalBusinessQuestions';
import {
  microeconomicsPart1Questions,
  microeconomicsPart2Questions,
} from './microeconomicsQuestions';

export const COURSES: CourseQuiz[] = [
  // YEAR 1 (Level 100)
  {
    slug: 'business-in-ghana',
    title: 'BSBA 151: BUSINESS IN GHANA',
    code: 'BSBA 151',
    year: 'year-1',
    durationMinutes: 120,
    questionsPerPage: 5,
    sourceLabel: 'Comprehensive (Legal, Tax & Labour)',
    questions: businessInGhanaQuestions,
  },
  {
    slug: 'business-math-part-1',
    title: 'BUSINESS MATHEMATICS — PART 1',
    year: 'year-1',
    durationMinutes: 30,
    questionsPerPage: 5,
    sourceLabel: 'Unit 1: Business Applications',
    questions: businessMathPart1Questions,
  },
  {
    slug: 'business-math-part-2',
    title: 'BUSINESS MATHEMATICS — PART 2',
    year: 'year-1',
    durationMinutes: 30,
    questionsPerPage: 5,
    sourceLabel: 'Unit 2b: Trade & Cash Discounts',
    questions: businessMathPart2Questions,
  },
  {
    slug: 'ict-in-business-part-1',
    title: 'ISD 155: ICT IN BUSINESS — PART 1',
    code: 'ISD 155',
    year: 'year-1',
    durationMinutes: 30,
    questionsPerPage: 5,
    sourceLabel: 'Unit 1',
    questions: ictPart1Questions,
  },
  {
    slug: 'ict-in-business-part-2',
    title: 'ISD 155: ICT IN BUSINESS — PART 2',
    code: 'ISD 155',
    year: 'year-1',
    durationMinutes: 30,
    questionsPerPage: 5,
    sourceLabel: 'Unit 2',
    questions: ictPart2Questions,
  },

  // YEAR 2 (Level 200)
  {
    slug: 'acf-265-part-1',
    title: 'ACF 265: MICROECONOMICS FOR BUSINESSES — PART 1',
    code: 'ACF 265',
    year: 'year-2',
    durationMinutes: 30,
    questionsPerPage: 5,
    sourceLabel: 'Lectures 1 & 2',
    questions: microeconomicsPart1Questions,
  },
  {
    slug: 'acf-265-part-2',
    title: 'ACF 265: MICROECONOMICS FOR BUSINESSES — PART 2',
    code: 'ACF 265',
    year: 'year-2',
    durationMinutes: 30,
    questionsPerPage: 5,
    sourceLabel: 'Lectures 3 & 4',
    questions: microeconomicsPart2Questions,
  },
  {
    slug: 'intro-hrm-part-1',
    title: 'MAS 263: INTRODUCTION TO HUMAN RESOURCE MANAGEMENT — PART 1',
    code: 'MAS 263',
    year: 'year-2',
    durationMinutes: 30,
    questionsPerPage: 5,
    sourceLabel: 'Lessons 1 & 2',
    questions: hrmPart1Questions,
  },
  {
    slug: 'intro-hrm-part-2',
    title: 'MAS 263: INTRODUCTION TO HUMAN RESOURCE MANAGEMENT — PART 2',
    code: 'MAS 263',
    year: 'year-2',
    durationMinutes: 30,
    questionsPerPage: 5,
    sourceLabel: 'Lessons 4 & 5',
    questions: hrmPart2Questions,
  },
  {
    slug: 'intro-international-business-part-1',
    title: 'INTRODUCTION TO INTERNATIONAL BUSINESS — PART 1',
    year: 'year-2',
    durationMinutes: 30,
    questionsPerPage: 5,
    sourceLabel: 'Lectures 1 & 2',
    questions: internationalBusinessPart1Questions,
  },
  {
    slug: 'intro-international-business-part-2',
    title: 'INTRODUCTION TO INTERNATIONAL BUSINESS — PART 2',
    year: 'year-2',
    durationMinutes: 30,
    questionsPerPage: 5,
    sourceLabel: 'Lectures 3 & 4',
    questions: internationalBusinessPart2Questions,
  },
];

export function getCourseBySlug(slug: string | undefined): CourseQuiz | undefined {
  if (!slug) return undefined;
  return COURSES.find((course) => course.slug === slug);
}

export const CONTACT_INFO = {
  whatsappDisplay: '+233 24 000 0000',
  whatsappHref: 'https://wa.me/233240000000',
  email: 'ksbsa.vp@gmail.com',
  emailHref: 'mailto:ksbsa.vp@gmail.com',
} as const;

export const EXAM_RULES: string[] = [
  'Do not use AI tools, search engines, or external notes.',
  'Each student has up to 2 attempts per quiz; the timer begins once you start.',
  'Selected answers are not marked right or wrong during the quiz.',
  'Submissions close at 00:00.',
  'Enter your name (and reference number, if available) accurately before starting.',
];

export interface FaqItem {
  question: string;
  answer: string;
}

export const EXAM_FAQS: FaqItem[] = [
  {
    question: 'How many questions appear per page?',
    answer: 'Five per page. Move between pages freely before submitting.',
  },
  {
    question: 'Can I change an answer after choosing it?',
    answer: 'Yes, until you submit or time runs out.',
  },
  {
    question: 'Will I see right or wrong answers while taking the quiz?',
    answer: 'No. Responses are submitted together at the end.',
  },
  {
    question: 'What happens if time runs out before I submit?',
    answer: 'The quiz locks at 00:00 and late submissions are not accepted.',
  },
  {
    question: 'What if I refresh the page mid-quiz?',
    answer: 'Your selected answers and remaining time stay saved in this browser.',
  },
];
