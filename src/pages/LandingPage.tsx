import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowDown } from 'lucide-react';
import { COURSES, EXAM_FAQS, EXAM_RULES } from '../data/courses';
import {
  createExamSession,
  fetchCourseConfigs,
  formatCountdown,
  formatDurationMinutes,
  getRemainingMs,
  loadExamSession,
  resolveCourseConfig,
} from '../lib/examSession';
import { StartQuizDialog } from '../components/StartQuizDialog';
import { ClosingSection } from '../components/ClosingSection';
import type { CourseConfigMap, CourseQuiz, StudentInfo, YearLevel } from '../types/exam';

type ActiveSection = 'hero' | 'quizzes' | 'rules-faqs' | 'contact';

export function LandingPage() {
  const navigate = useNavigate();
  const [selectedYear, setSelectedYear] = useState<YearLevel>('year-1');
  const [pendingCourse, setPendingCourse] = useState<CourseQuiz | null>(null);
  const [configs, setConfigs] = useState<CourseConfigMap>({});
  const [showTopBar, setShowTopBar] = useState(false);
  const [activeSection, setActiveSection] = useState<ActiveSection>('hero');
  const [, setClockTick] = useState(0);

  const heroRef = useRef<HTMLElement>(null);
  const quizzesRef = useRef<HTMLElement>(null);
  const rulesRef = useRef<HTMLElement>(null);
  const contactRef = useRef<HTMLElement>(null);

  const visibleCourses = useMemo(
    () => COURSES.filter((course) => course.year === selectedYear),
    [selectedYear],
  );

  useEffect(() => {
    void fetchCourseConfigs().then(setConfigs);
  }, []);

  useEffect(() => {
    const hasActive = COURSES.some((c) => loadExamSession(c.slug)?.status === 'active');
    if (!hasActive) return;
    const id = window.setInterval(() => setClockTick((n) => n + 1), 1000);
    return () => window.clearInterval(id);
  }, [pendingCourse]);

  useEffect(() => {
    const heroEl = heroRef.current;
    const quizzesEl = quizzesRef.current;
    const rulesEl = rulesRef.current;
    const contactEl = contactRef.current;
    if (!heroEl) return;

    const heroObserver = new IntersectionObserver(
      ([entry]) => {
        setShowTopBar(!entry.isIntersecting);
      },
      { threshold: 0.2 },
    );
    heroObserver.observe(heroEl);

    const sectionObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const id = entry.target.id as ActiveSection;
            if (id === 'hero' || id === 'quizzes' || id === 'rules-faqs' || id === 'contact') {
              setActiveSection(id);
            }
          }
        }
      },
      { rootMargin: '-35% 0px -50% 0px', threshold: 0 },
    );

    sectionObserver.observe(heroEl);
    if (quizzesEl) sectionObserver.observe(quizzesEl);
    if (rulesEl) sectionObserver.observe(rulesEl);
    if (contactEl) sectionObserver.observe(contactEl);

    return () => {
      heroObserver.disconnect();
      sectionObserver.disconnect();
    };
  }, []);

  const handleCourseClick = (course: CourseQuiz) => {
    const cfg = resolveCourseConfig(course, configs);
    const existing = loadExamSession(course.slug);
    if (existing && existing.status === 'active') {
      navigate(`/quiz/${course.slug}`);
      return;
    }
    if (!cfg.isOpen) {
      return;
    }
    setPendingCourse(course);
  };

  const handleStartCourse = (
    course: CourseQuiz,
    student: StudentInfo,
    durationMinutes: number,
    attemptNumber: number,
  ) => {
    createExamSession(course, student, durationMinutes, attemptNumber);
    setPendingCourse(null);
    navigate(`/quiz/${course.slug}`);
  };

  const handleTabKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
      event.preventDefault();
      setSelectedYear((prev) => (prev === 'year-1' ? 'year-2' : 'year-1'));
    }
  };

  return (
    <div className="bg-white text-[#1a1917]">
      {/* Minimal Scrolled Top Bar: Logo Left, Navigation Right */}
      <div
        aria-hidden={!showTopBar}
        {...(!showTopBar ? { inert: true } : {})}
        className={`scrolled-topbar fixed inset-x-0 top-0 z-40 border-b border-black/[0.08] bg-white/95 pt-[env(safe-area-inset-top,0px)] backdrop-blur-sm ${
          showTopBar
            ? 'translate-y-0 opacity-100'
            : 'pointer-events-none -translate-y-full opacity-0'
        }`}
      >
        <div className="mx-auto flex h-14 max-w-[1360px] items-center justify-between gap-3 px-4 sm:h-16 sm:px-8 lg:px-14">
          <a
            href="#hero"
            className="inline-flex shrink-0 items-center focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#004aad]"
          >
            <img
              src="/images/ksb-logo-horizontal.png"
              alt="KNUST School of Business"
              className="h-7 w-auto object-contain sm:h-8 lg:h-9"
            />
          </a>

          <nav
            aria-label="Site navigation"
            className="flex items-center gap-4 text-xs font-extrabold sm:gap-8 sm:text-sm lg:gap-10 lg:text-[15px]"
          >
            <a
              href="#quizzes"
              aria-current={activeSection === 'quizzes' ? 'location' : undefined}
              className={`relative py-2 transition-colors sm:py-1 ${
                activeSection === 'quizzes'
                  ? 'text-[#004aad] after:absolute after:inset-x-0 after:bottom-0.5 after:h-0.5 after:bg-[#004aad] sm:after:-bottom-0.5'
                  : 'text-[#1a1917] hover:text-[#004aad]'
              }`}
            >
              Quizzes
            </a>
            <Link
              to="/results"
              className="relative py-2 text-[#1a1917] transition-colors hover:text-[#004aad] sm:py-1"
            >
              Results
            </Link>
            <a
              href="#rules-faqs"
              aria-current={activeSection === 'rules-faqs' ? 'location' : undefined}
              className={`relative py-2 transition-colors sm:py-1 ${
                activeSection === 'rules-faqs'
                  ? 'text-[#004aad] after:absolute after:inset-x-0 after:bottom-0.5 after:h-0.5 after:bg-[#004aad] sm:after:-bottom-0.5'
                  : 'text-[#1a1917] hover:text-[#004aad]'
              }`}
            >
              Rules<span className="hidden sm:inline"> &amp; FAQs</span>
            </a>
            <a
              href="#contact"
              aria-current={activeSection === 'contact' ? 'location' : undefined}
              className={`relative hidden py-1 transition-colors min-[400px]:inline-block ${
                activeSection === 'contact'
                  ? 'text-[#004aad] after:absolute after:inset-x-0 after:-bottom-0.5 after:h-0.5 after:bg-[#004aad]'
                  : 'text-[#1a1917] hover:text-[#004aad]'
              }`}
            >
              Contact
            </a>
          </nav>
        </div>
      </div>

      {/* SECTION 1 — Hero Portrait (Mobile: stacked readable name + bottom-anchored portrait; Desktop: locked horizontal backdrop) */}
      <section
        ref={heroRef}
        id="hero"
        aria-label="KNUST School of Business Exams Portal"
        className="hero-stage-vars relative flex min-h-[100svh] flex-col justify-between overflow-hidden bg-white px-4 pt-[calc(0.875rem+env(safe-area-inset-top,0px))] pb-[calc(1rem+env(safe-area-inset-bottom,0px))] sm:px-8 sm:py-4 lg:px-14 lg:py-5"
      >
        <header className="relative z-30 flex items-center justify-between gap-3">
          <a
            href="#hero"
            className="inline-flex shrink-0 items-center focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#004aad]"
          >
            <img
              src="/images/ksb-logo-horizontal.png"
              alt="KNUST School of Business"
              className="h-7 w-auto object-contain sm:h-9 lg:h-11"
              fetchPriority="high"
            />
          </a>

          <nav
            aria-label="Primary navigation"
            className="flex items-center gap-4 text-xs font-extrabold tracking-[0.02em] text-[#1a1917] sm:gap-8 sm:text-base lg:gap-10 lg:text-[18px]"
          >
            <a href="#quizzes" className="py-1.5 transition-colors hover:text-[#004aad]">
              Quizzes
            </a>
            <Link to="/results" className="py-1.5 transition-colors hover:text-[#004aad]">
              Results
            </Link>
            <a href="#rules-faqs" className="py-1.5 transition-colors hover:text-[#004aad]">
              Rules<span className="hidden sm:inline"> &amp; FAQs</span>
            </a>
          </nav>
        </header>

        {/* Mobile (< sm): anchors portrait & subtitle toward bottom of viewport with crisp stacked name above; Desktop (>= sm): unchanged centered composition */}
        <div className="relative mx-auto flex w-full max-w-[1360px] flex-1 flex-col items-center justify-end pb-1 pt-6 sm:justify-center sm:py-2">
          {/* Mobile-only crisp 2-line display name so nothing is swallowed behind shoulders */}
          <p
            aria-hidden="true"
            className="mb-3 text-center font-extrabold uppercase leading-[0.88] tracking-[-0.015em] text-[#1a1917] sm:hidden"
            style={{
              fontFamily: 'var(--font-condensed)',
              fontSize: 'clamp(2.9rem, 15.5vw, 4.25rem)',
            }}
          >
            MR. COLLINS
            <br />
            AMOAH
          </p>

          <div
            className="relative flex w-full items-end justify-center"
            style={{ height: 'var(--hero-h)' }}
          >
            <h1
              className="sr-only sm:not-sr-only sm:pointer-events-none sm:absolute sm:top-[47%] sm:left-1/2 sm:z-0 sm:-translate-x-1/2 sm:-translate-y-1/2 sm:select-none sm:whitespace-nowrap sm:text-center sm:font-extrabold sm:uppercase sm:leading-[0.88] sm:tracking-[-0.015em] sm:text-[#1a1917]"
              style={{
                fontFamily: 'var(--font-condensed)',
                fontSize: 'var(--hero-wordmark-size)',
              }}
            >
              MR. COLLINS AMOAH
            </h1>

            <img
              src="/images/vp-portrait.png"
              alt="Mr. Collins Amoah, 6th KSBSA Vice President"
              className="relative z-10 h-full w-auto max-w-none object-contain object-bottom"
              fetchPriority="high"
            />
          </div>

          {/* Tight gap (mt-1 = 4px) flush to suit bottom hem */}
          <div
            className="relative z-20 mt-1"
            style={{ width: 'calc(var(--hero-h) * 369 / 538)' }}
          >
            <p
              aria-label="6th KSBSA Vice President"
              className="flex w-full items-baseline justify-between font-extrabold uppercase leading-none tracking-[0.04em] text-[#1a1917] sm:tracking-[0.045em]"
              style={{
                paddingLeft: '12.47%',
                paddingRight: '10.03%',
                fontSize: 'max(10.5px, calc(var(--hero-h) * 0.0295))',
              }}
            >
              <span>6TH</span>
              <span>KSBSA</span>
              <span>VICE</span>
              <span>PRESIDENT</span>
            </p>
          </div>
        </div>

        <div className="relative z-30 flex items-center justify-center pt-2 sm:pt-1">
          <a
            href="#quizzes"
            className="btn-press inline-flex min-h-[40px] items-center gap-2 rounded-full border border-[#e9e7e2] bg-white px-5 py-1.5 text-xs font-bold text-[#1a1917] hover:border-[#004aad] hover:text-[#004aad] sm:min-h-[44px] sm:px-6 sm:py-2 sm:text-sm"
          >
            <span>Quizzes</span>
            <ArrowDown className="h-3.5 w-3.5 sm:h-4 sm:w-4" strokeWidth={2} />
          </a>
        </div>
      </section>

      {/* SECTION 2 — Quizzes Directory */}
      <section
        ref={quizzesRef}
        id="quizzes"
        aria-labelledby="quizzes-heading"
        className="relative flex scroll-mt-14 flex-col justify-center overflow-hidden border-t border-black/[0.06] bg-white px-4 py-14 sm:min-h-[100svh] sm:scroll-mt-16 sm:px-8 sm:py-20 lg:px-16"
      >
        <img
          src="/images/ksb-logo-emblem.png"
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-1/2 z-0 w-[min(70vw,480px)] -translate-x-1/2 -translate-y-1/2 select-none object-contain opacity-[0.035]"
          loading="lazy"
        />

        <div className="relative z-10 mx-auto w-full max-w-[780px]">
          <h2
            id="quizzes-heading"
            className="text-center text-3xl font-black uppercase tracking-[0.04em] text-[#1a1917] sm:text-4xl lg:text-5xl"
          >
            QUIZZES
          </h2>

          {/* Segmented Year Tabs */}
          <div
            role="tablist"
            aria-label="Select Academic Year"
            className="mt-6 grid grid-cols-2 overflow-hidden rounded-2xl sm:mt-8"
          >
            <button
              type="button"
              role="tab"
              id="tab-year-1"
              aria-selected={selectedYear === 'year-1'}
              aria-controls="panel-quizzes"
              onClick={() => setSelectedYear('year-1')}
              onKeyDown={handleTabKeyDown}
              className={`btn-press h-13 cursor-pointer text-base font-black uppercase tracking-[0.06em] transition-colors sm:h-16 sm:text-xl lg:text-2xl ${
                selectedYear === 'year-1'
                  ? 'bg-[#2ea8ff] text-[#1a1917]'
                  : 'bg-[#004aad] text-white hover:bg-[#003a88]'
              }`}
            >
              YEAR 1
            </button>
            <button
              type="button"
              role="tab"
              id="tab-year-2"
              aria-selected={selectedYear === 'year-2'}
              aria-controls="panel-quizzes"
              onClick={() => setSelectedYear('year-2')}
              onKeyDown={handleTabKeyDown}
              className={`btn-press h-13 cursor-pointer text-base font-black uppercase tracking-[0.06em] transition-colors sm:h-16 sm:text-xl lg:text-2xl ${
                selectedYear === 'year-2'
                  ? 'bg-[#2ea8ff] text-[#1a1917]'
                  : 'bg-[#004aad] text-white hover:bg-[#003a88]'
              }`}
            >
              YEAR 2
            </button>
          </div>

          {/* Course Links List */}
          <div
            id="panel-quizzes"
            role="tabpanel"
            aria-labelledby={selectedYear === 'year-1' ? 'tab-year-1' : 'tab-year-2'}
            className="mt-8 divide-y divide-black/[0.07] sm:mt-10"
          >
            {visibleCourses.map((course) => {
              const cfg = resolveCourseConfig(course, configs);
              const session = loadExamSession(course.slug);
              const isActive = session?.status === 'active';
              const isClosed = !cfg.isOpen && !isActive;
              const remainingLabel = isActive
                ? formatCountdown(getRemainingMs(session.deadlineAt))
                : null;

              return (
                <button
                  key={course.slug}
                  type="button"
                  disabled={isClosed}
                  onClick={() => handleCourseClick(course)}
                  className="group flex min-h-[56px] w-full cursor-pointer flex-col items-start justify-center gap-1 py-4 text-left transition-colors active:bg-[#f6f6f4] hover:bg-[#f6f6f4]/70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#004aad] disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-transparent sm:flex-row sm:items-baseline sm:justify-between sm:gap-6 sm:px-3 sm:py-5"
                >
                  <span className="text-[15px] font-extrabold uppercase leading-snug tracking-[0.015em] text-[#1a1917] transition-colors group-hover:text-[#004aad] group-disabled:group-hover:text-[#1a1917] sm:text-base lg:text-lg">
                    {course.title}
                  </span>

                  <span className="shrink-0 text-xs font-bold tabular-nums sm:text-sm">
                    {isActive && remainingLabel ? (
                      <span className="text-[#004aad]">Resume · {remainingLabel}</span>
                    ) : isClosed ? (
                      <span className="text-[#6e6c64]">Closed</span>
                    ) : session?.status === 'submitted' ? (
                      <span className="text-[#6e6c64]">
                        Submitted ({session.attemptNumber ?? 1}/{cfg.maxAttempts})
                      </span>
                    ) : session?.status === 'expired' ? (
                      <span className="text-[#ba342a]">Expired</span>
                    ) : (
                      <span className="text-[#6e6c64]">
                        {course.questions.length} questions · {formatDurationMinutes(cfg.durationMinutes)}
                      </span>
                    )}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* SECTION 3 — Rules & FAQs */}
      <section
        ref={rulesRef}
        id="rules-faqs"
        aria-labelledby="rules-heading"
        className="relative flex scroll-mt-14 flex-col justify-center overflow-hidden border-t border-black/[0.06] bg-white px-4 py-14 sm:min-h-[100svh] sm:scroll-mt-16 sm:px-8 sm:py-20 lg:px-16"
      >
        <img
          src="/images/ksb-logo-emblem.png"
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute right-[8%] bottom-[12%] z-0 w-[min(55vw,380px)] select-none object-contain opacity-[0.035]"
          loading="lazy"
        />

        <div className="relative z-10 mx-auto w-full max-w-[780px]">
          <div className="max-w-[640px]">
            <h2
              id="rules-heading"
              className="text-2xl font-black uppercase tracking-[0.03em] text-[#1a1917] sm:text-3xl lg:text-4xl"
            >
              RULES:
            </h2>

            <ol className="mt-5 space-y-3 text-[15px] font-semibold leading-relaxed text-[#4e4c47] sm:mt-6 sm:text-base">
              {EXAM_RULES.map((rule, index) => (
                <li key={rule} className="flex items-start gap-3">
                  <span className="w-6 shrink-0 font-black text-[#004aad] tabular-nums">
                    {index + 1}.
                  </span>
                  <span>{rule}</span>
                </li>
              ))}
            </ol>

            <div className="mt-12 sm:mt-14">
              <h2
                id="faqs-heading"
                className="text-2xl font-black tracking-[0.02em] text-[#1a1917] sm:text-3xl lg:text-4xl"
              >
                FAQs
              </h2>

              <div
                className="faq-accordion mt-4 border-t border-black/[0.08]"
                aria-labelledby="faqs-heading"
              >
                {EXAM_FAQS.map((item) => (
                  <details key={item.question}>
                    <summary>{item.question}</summary>
                    <p className="pb-5 pl-7 text-sm font-semibold leading-relaxed text-[#4e4c47]">
                      {item.answer}
                    </p>
                  </details>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 4 — Closing & Contact Section (50/50 White-to-Blue Inverted Split) */}
      <ClosingSection ref={contactRef} id="contact" />

      <StartQuizDialog
        course={pendingCourse}
        courseConfig={pendingCourse ? resolveCourseConfig(pendingCourse, configs) : null}
        onClose={() => setPendingCourse(null)}
        onStart={handleStartCourse}
      />
    </div>
  );
}
