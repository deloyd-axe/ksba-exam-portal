import { ArrowUpRight } from 'lucide-react';

interface DeveloperCreditProps {
  tone?: 'on-blue' | 'on-light';
  align?: 'left' | 'right' | 'center';
  className?: string;
}

const DEVELOPER_URL = 'https://www.garailabs.tech/projects/ksbsa';

export function DeveloperCredit({
  tone = 'on-blue',
  align = 'right',
  className = '',
}: DeveloperCreditProps) {
  const isOnBlue = tone === 'on-blue';

  const alignClasses =
    align === 'left'
      ? 'left-0'
      : align === 'center'
        ? 'left-1/2 -translate-x-1/2'
        : 'right-0';

  return (
    <p
      className={`inline-flex flex-wrap items-center gap-x-1 gap-y-0.5 text-[11px] font-semibold sm:text-xs ${className}`}
    >
      <span className={isOnBlue ? 'text-white/55' : 'text-[#6e6c64]/75'}>
        Developed &amp; maintained by
      </span>

      <span className="group/dev relative inline-flex items-center">
        <a
          href={DEVELOPER_URL}
          target="_blank"
          rel="noopener"
          className={`inline-flex items-center gap-0.5 font-bold underline underline-offset-2 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 ${
            isOnBlue
              ? 'text-white/80 decoration-white/35 hover:text-white hover:decoration-white focus-visible:outline-white'
              : 'text-[#4e4c47] decoration-[#4e4c47]/35 hover:text-[#1a1917] hover:decoration-[#1a1917] focus-visible:outline-[#004aad]'
          }`}
        >
          <span>Ewoke Lenny Bryan · Gar AI Labs</span>
          <ArrowUpRight className="h-3 w-3 shrink-0 opacity-75" strokeWidth={2.25} />
        </a>

        {/* Desktop-only hover preview card (strictly hidden on touch/mobile via CSS media query) */}
        <span
          aria-hidden="true"
          className={`dev-preview-card pointer-events-none absolute bottom-full z-50 mb-3 w-[304px] overflow-hidden rounded-2xl border border-black/10 bg-white shadow-[0_24px_60px_-14px_rgba(10,20,40,0.42)] transition-all duration-200 ease-out opacity-0 translate-y-2 scale-[0.97] group-hover/dev:opacity-100 group-hover/dev:translate-y-0 group-hover/dev:scale-100 group-focus-within/dev:opacity-100 group-focus-within/dev:translate-y-0 group-focus-within/dev:scale-100 ${alignClasses}`}
        >
          <span className="block aspect-[720/412] w-full overflow-hidden bg-white">
            <img
              src="/images/garailabs-preview.jpg"
              alt=""
              loading="lazy"
              className="h-full w-full object-cover object-top"
            />
          </span>
          <span className="flex items-center justify-between border-t border-black/[0.07] bg-white px-3.5 py-2.5 text-left">
            <span className="min-w-0">
              <span className="block truncate text-xs font-black tracking-tight text-[#1a1917]">
                Ewoke Lenny Bryan · Gar AI Labs
              </span>
              <span className="block truncate text-[11px] font-semibold text-[#6e6c64]">
                garailabs.tech/projects/ksbsa
              </span>
            </span>
            <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-[#1a1917]" strokeWidth={2.25} />
          </span>
        </span>
      </span>
    </p>
  );
}
