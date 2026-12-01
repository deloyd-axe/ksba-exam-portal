import type { CourseQuiz } from '../types/exam';
import { hrmQuestions } from './hrmQuestions';
import {
  businessInGhanaQuestions,
  internationalBusinessQuestions,
  marketingQuestions,
  microeconomicsQuestions,
  orgBehaviourQuestions,
} from './otherCourseQuestions';

export const COURSES: CourseQuiz[] = [
  {
    slug: 'intro-hrm',
    title: 'INTRODUCTION TO HUMAN RESOURCE MANAGEMENT',
    year: 'year-1',
    durationMinutes: 30,
    questionsPerPage: 5,
    sourceLabel: 'Lesson 1',
    questions: hrmQuestions,
  },
  {
    slug: 'acf-265-microeconomics',
    title: 'ACF 265: MICROECONOMICS FOR BUSINESSES',
    code: 'ACF 265',
    year: 'year-1',
    durationMinutes: 30,
    questionsPerPage: 5,
    sourceLabel: 'ACF 265',
    questions: microeconomicsQuestions,
  },
  {
    slug: 'intro-international-business',
    title: 'INTRODUCTION TO INTERNATIONAL BUSINESSES',
    year: 'year-1',
    durationMinutes: 30,
    questionsPerPage: 5,
    sourceLabel: 'Year 1',
    questions: internationalBusinessQuestions,
  },
  {
    slug: 'business-in-ghana',
    title: 'BUSINESS IN GHANA',
    year: 'year-1',
    durationMinutes: 30,
    questionsPerPage: 5,
    sourceLabel: 'Year 1',
    questions: businessInGhanaQuestions,
  },
  {
    slug: 'organizational-behaviour',
    title: 'ORGANIZATIONAL BEHAVIOUR',
    year: 'year-2',
    durationMinutes: 30,
    questionsPerPage: 5,
    sourceLabel: 'Year 2',
    questions: orgBehaviourQuestions,
  },
  {
    slug: 'principles-of-marketing',
    title: 'PRINCIPLES OF MARKETING',
    year: 'year-2',
    durationMinutes: 30,
    questionsPerPage: 5,
    sourceLabel: 'Year 2',
    questions: marketingQuestions,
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
  'Enter your full name and index number accurately before starting.',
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
