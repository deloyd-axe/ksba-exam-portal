import { forwardRef } from 'react';
import { CONTACT_INFO } from '../data/courses';
import { DeveloperCredit } from './DeveloperCredit';

function WhatsAppIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <path
        fill="#25D366"
        d="M16 3C8.82 3 3 8.82 3 16c0 2.34.62 4.53 1.71 6.43L3 29l6.75-1.77A12.94 12.94 0 0 0 16 29c7.18 0 13-5.82 13-13S23.18 3 16 3z"
      />
      <path
        fill="#FFFFFF"
        d="M22.34 19.2c-.34-.17-2.02-.99-2.33-1.11-.31-.11-.54-.17-.77.17-.23.34-.88 1.11-1.08 1.34-.2.23-.4.25-.74.08-.34-.17-1.44-.53-2.74-1.69-1.01-.9-1.7-2.02-1.9-2.36-.2-.34-.02-.52.15-.69.15-.15.34-.4.51-.6.17-.2.23-.34.34-.57.11-.23.06-.43-.03-.6-.09-.17-.77-1.85-1.05-2.53-.28-.66-.56-.57-.77-.58h-.66c-.23 0-.6.08-.91.43-.31.34-1.19 1.17-1.19 2.85s1.22 3.3 1.39 3.53c.17.23 2.41 3.68 5.83 5.16.81.35 1.45.56 1.94.72.82.26 1.56.22 2.15.13.66-.1 2.02-.83 2.3-1.62.29-.8.29-1.48.2-1.62-.08-.14-.31-.23-.65-.4z"
      />
    </svg>
  );
}

function GmailIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <path fill="#4285F4" d="M5 24.5h4.5V15.2L3 10.3V22.5c0 1.1.9 2 2 2z" />
      <path fill="#34A853" d="M22.5 24.5H27c1.1 0 2-.9 2-2V10.3l-6.5 4.9v9.3z" />
      <path fill="#FBBC04" d="M22.5 9.2v6l6.5-4.9V8.5c0-2.1-2.4-3.3-4.1-2l-2.4 1.8z" />
      <path fill="#EA4335" d="M9.5 15.2v-6L16 14.1l6.5-4.9v6L16 20.1l-6.5-4.9z" />
      <path fill="#C5221F" d="M3 8.5v1.8l6.5 4.9v-6L7.1 7.4C5.4 6.1 3 7.3 3 9.4z" />
    </svg>
  );
}

interface ClosingSectionProps {
  id?: string;
}

export const ClosingSection = forwardRef<HTMLElement, ClosingSectionProps>(
  function ClosingSection({ id }, ref) {
    const handleScrollTop = () => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    return (
      <footer
        ref={ref}
        id={id}
        aria-label="Closing and contact"
        className="closing-stage-vars relative flex flex-col overflow-hidden bg-[#004aad] sm:min-h-[100svh] sm:scroll-mt-16"
      >
        {/* Desktop (>= sm): Pure white top spacer so portrait sits tightly above the divider while preserving the exact 50/50 split */}
        <div aria-hidden="true" className="hidden bg-white sm:block sm:flex-1" />

        {/* Portrait Stage: Mobile stacks crisp 2-line name in white upper half above portrait; Desktop keeps exact 50/50 inverted split */}
        <div className="relative flex flex-col items-center justify-end overflow-hidden bg-[#004aad] px-4 pt-16 pb-1.5 sm:justify-center sm:px-8 sm:pt-4 sm:pb-4 lg:px-14">
          {/* Mobile (< sm): Clean white top 59% behind stacked blue name & upper portrait */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 z-0 h-[59%] bg-white sm:hidden"
          />

          {/* Mobile (< sm): Crisp 2-line MR. COLLINS / AMOAH cleanly readable above portrait */}
          <p
            aria-hidden="true"
            className="relative z-10 mb-3 text-center font-extrabold uppercase leading-[0.9] tracking-[-0.015em] text-[#004aad] sm:hidden"
            style={{
              fontFamily: 'var(--font-condensed)',
              fontSize: 'clamp(2.6rem, 13.5vw, 3.75rem)',
            }}
          >
            MR. COLLINS
            <br />
            AMOAH
          </p>

          {/* Desktop (>= sm): Upper 50% White + KSB Blue upper half of MR. COLLINS AMOAH */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-0 hidden bg-white sm:block"
            style={{ clipPath: 'inset(0 0 50% 0)' }}
          >
            <p
              className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 select-none whitespace-nowrap text-center font-extrabold uppercase leading-[0.88] tracking-[-0.015em] text-[#004aad]"
              style={{
                fontFamily: 'var(--font-condensed)',
                fontSize: 'var(--hero-wordmark-size)',
              }}
            >
              MR. COLLINS AMOAH
            </p>
          </div>

          {/* Desktop (>= sm): Lower 50% Blue + White lower half of MR. COLLINS AMOAH */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-0 hidden sm:block"
            style={{ clipPath: 'inset(50% 0 0 0)' }}
          >
            <p
              className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 select-none whitespace-nowrap text-center font-extrabold uppercase leading-[0.88] tracking-[-0.015em] text-white"
              style={{
                fontFamily: 'var(--font-condensed)',
                fontSize: 'var(--hero-wordmark-size)',
              }}
            >
              MR. COLLINS AMOAH
            </p>
          </div>

          <div className="relative z-10 flex flex-col items-center">
            <div
              className="relative flex items-end justify-center"
              style={{ height: 'var(--hero-h)' }}
            >
              <img
                src="/images/vp-portrait.png"
                alt="Mr. Collins Amoah, 6th KSBSA Vice President"
                className="h-full w-auto max-w-none object-contain object-bottom"
                loading="lazy"
              />
            </div>

            {/* Tight gap (mt-1 = 4px) flush to exact suit bottom hem */}
            <div
              className="mt-1"
              style={{ width: 'calc(var(--hero-h) * 369 / 538)' }}
            >
              <p
                aria-label="6th KSBSA Vice President"
                className="flex w-full items-baseline justify-between font-extrabold uppercase leading-none tracking-[0.04em] text-white sm:tracking-[0.045em]"
                style={{
                  paddingLeft: '12.47%',
                  paddingRight: '10.03%',
                  fontSize: 'max(9.5px, calc(var(--hero-h) * 0.0285))',
                }}
              >
                <span>6TH</span>
                <span>KSBSA</span>
                <span>VICE</span>
                <span>PRESIDENT</span>
              </p>
            </div>
          </div>
        </div>

        <div className="relative z-30 bg-[#004aad] px-4 pt-0 pb-[calc(1.1rem+env(safe-area-inset-bottom,0px))] sm:px-8 sm:pb-6 lg:px-14">
          <div className="flex flex-col items-start justify-between gap-3.5 border-t border-white/15 pt-4 text-white sm:flex-row sm:flex-wrap sm:items-center sm:gap-6 sm:pt-5">
            <div className="flex items-center gap-2.5 sm:gap-3">
              <img
                src="/images/ksb-logo-emblem.png"
                alt="KNUST School of Business"
                className="h-7 w-auto object-contain brightness-0 invert sm:h-9"
                loading="lazy"
              />
              <span className="text-xs font-bold text-white/90 sm:text-sm">
                KNUST School of Business Students&apos; Association (KSBSA)
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-1 sm:gap-6">
              <a
                href={CONTACT_INFO.whatsappHref}
                target="_blank"
                rel="noreferrer"
                className="inline-flex min-h-[38px] items-center gap-2 text-xs font-bold text-white transition-opacity hover:opacity-80 sm:min-h-[40px] sm:text-sm"
              >
                <WhatsAppIcon className="h-4.5 w-4.5 shrink-0 sm:h-5 sm:w-5" />
                <span className="tabular-nums">{CONTACT_INFO.whatsappDisplay}</span>
              </a>

              <a
                href={CONTACT_INFO.emailHref}
                className="inline-flex min-h-[38px] items-center gap-2 text-xs font-bold text-white transition-opacity hover:opacity-80 sm:min-h-[40px] sm:text-sm"
              >
                <span className="inline-flex h-5 w-5 items-center justify-center rounded bg-white sm:h-6 sm:w-6 sm:rounded-md">
                  <GmailIcon className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" />
                </span>
                <span>{CONTACT_INFO.email}</span>
              </a>

              <button
                type="button"
                onClick={handleScrollTop}
                className="hidden min-h-[40px] cursor-pointer items-center text-sm font-bold text-white/75 transition-colors hover:text-white sm:inline-flex"
              >
                Top
              </button>
            </div>
          </div>

          <div className="mt-2.5 flex items-center justify-start sm:mt-3 sm:justify-end">
            <DeveloperCredit tone="on-blue" align="right" />
          </div>
        </div>
      </footer>
    );
  },
);
