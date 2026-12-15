import { RouteView } from '../types/blog';

interface FooterProps {
  onNavigate: (route: RouteView) => void;
  onOpenConfig: () => void;
  showAuthorTools: boolean;
  onExitAuthorMode: () => void;
}

export function Footer({
  onNavigate,
  onOpenConfig,
  showAuthorTools,
  onExitAuthorMode,
}: FooterProps) {
  return (
    <footer className="mt-14 border-t-2 border-[#0A0A0C] dark:border-[#F3F6FC] bg-[#F5F6F8] dark:bg-[#0D1B33] print:hidden kestrel-no-print">
      <div className="max-w-[1160px] mx-auto px-4 sm:px-8 py-12 sm:py-14">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 md:gap-10 pb-10 border-b border-[#0A0A0C]/15 dark:border-white/[0.16]">
          {/* Colophon Brand Block */}
          <div className="md:col-span-4 space-y-3.5">
            <div className="inline-flex items-baseline gap-0.5">
              <span className="font-display text-base font-extrabold uppercase tracking-[0.16em] text-[#0A0A0C] dark:text-[#F5F5F7]">
                techjournal
              </span>
              <span aria-hidden="true" className="font-display text-base font-extrabold text-[#0052FF] dark:text-[#3B82F6]">
                /
              </span>
            </div>
            <p className="text-sm leading-relaxed text-[#2C2D33] dark:text-[#D4D4D8] max-w-sm">
              Independent engineering monographs, reproducible hardware benchmarks, and systems architecture field guides.
            </p>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs font-mono text-[#5C5E66] dark:text-[#8E9099] pt-1">
              <a
                href="mailto:info@techjournal.com"
                className="font-medium text-[#0A0A0C] dark:text-[#F5F5F7] hover:text-[#0052FF] dark:hover:text-[#3B82F6] transition-colors"
              >
                info@techjournal.com
              </a>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={() =>
                  document
                    .getElementById('newsletter-signup')
                    ?.scrollIntoView({ behavior: 'smooth' })
                }
                className="font-semibold text-[#047857] dark:text-[#34D399] hover:underline underline-offset-4 cursor-pointer"
              >
                Subscribe &rarr;
              </button>
            </div>
          </div>

          {/* 3 Architectural Ruled Columns (2-col mobile -> 3-col desktop) */}
          <div className="md:col-span-8 grid grid-cols-2 sm:grid-cols-3 gap-x-6 gap-y-8 text-xs">
            <div className="border-t border-[#0A0A0C]/25 dark:border-white/25 pt-3">
              <div className="font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-[#0A0A0C] dark:text-[#F5F5F7] mb-3">
                Editorial Desks
              </div>
              <ul className="space-y-1.5 text-[#2C2D33] dark:text-[#D4D4D8]">
                {(
                  ['AI Systems', 'Engineering', 'Linux', 'Silicon', 'Security', 'Workflows'] as const
                ).map((desk) => (
                  <li key={desk}>
                    <button
                      type="button"
                      onClick={() => onNavigate({ type: 'section', section: desk })}
                      className="inline-flex items-center min-h-[28px] hover:text-[#0052FF] dark:hover:text-[#3B82F6] transition-colors cursor-pointer"
                    >
                      {desk}
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            <div className="border-t border-[#0A0A0C]/25 dark:border-white/25 pt-3">
              <div className="font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-[#0A0A0C] dark:text-[#F5F5F7] mb-3">
                Directories
              </div>
              <ul className="space-y-1.5 text-[#2C2D33] dark:text-[#D4D4D8]">
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigate({ type: 'home' })}
                    className="inline-flex items-center min-h-[28px] hover:text-[#0052FF] dark:hover:text-[#3B82F6] transition-colors cursor-pointer"
                  >
                    Front Page
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigate({ type: 'archive' })}
                    className="inline-flex items-center min-h-[28px] hover:text-[#0052FF] dark:hover:text-[#3B82F6] transition-colors cursor-pointer"
                  >
                    Complete Archive
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigate({ type: 'series' })}
                    className="inline-flex items-center min-h-[28px] hover:text-[#0052FF] dark:hover:text-[#3B82F6] transition-colors cursor-pointer"
                  >
                    Research Series
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigate({ type: 'lab-gear' })}
                    className="inline-flex items-center min-h-[28px] hover:text-[#0052FF] dark:hover:text-[#3B82F6] transition-colors cursor-pointer"
                  >
                    Test Bench
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigate({ type: 'bookmarks' })}
                    className="inline-flex items-center min-h-[28px] hover:text-[#0052FF] dark:hover:text-[#3B82F6] transition-colors cursor-pointer"
                  >
                    Reading List
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigate({ type: 'sitemap' })}
                    className="inline-flex items-center min-h-[28px] hover:text-[#0052FF] dark:hover:text-[#3B82F6] transition-colors cursor-pointer"
                  >
                    HTML Sitemap
                  </button>
                </li>
              </ul>
            </div>

            <div className="col-span-2 sm:col-span-1 border-t border-[#0A0A0C]/25 dark:border-white/25 pt-3">
              <div className="font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-[#0A0A0C] dark:text-[#F5F5F7] mb-3">
                Publication &amp; Policy
              </div>
              <ul className="grid grid-cols-2 sm:grid-cols-1 gap-x-6 gap-y-1.5 text-[#2C2D33] dark:text-[#D4D4D8]">
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigate({ type: 'about' })}
                    className="inline-flex items-center min-h-[28px] hover:text-[#0052FF] dark:hover:text-[#3B82F6] transition-colors cursor-pointer"
                  >
                    About &amp; Charter
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() =>
                      document
                        .getElementById('newsletter-signup')
                        ?.scrollIntoView({ behavior: 'smooth' })
                    }
                    className="inline-flex items-center min-h-[28px] hover:text-[#0052FF] dark:hover:text-[#3B82F6] transition-colors cursor-pointer"
                  >
                    Newsletter
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigate({ type: 'privacy' })}
                    className="inline-flex items-center min-h-[28px] hover:text-[#0052FF] dark:hover:text-[#3B82F6] transition-colors cursor-pointer"
                  >
                    Privacy Policy
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigate({ type: 'terms' })}
                    className="inline-flex items-center min-h-[28px] hover:text-[#0052FF] dark:hover:text-[#3B82F6] transition-colors cursor-pointer"
                  >
                    Terms of Use
                  </button>
                </li>
                {showAuthorTools && (
                  <>
                    <li className="col-span-2 sm:col-span-1 pt-2 border-t border-black/[0.10] dark:border-white/[0.10]">
                      <button
                        type="button"
                        onClick={() => onNavigate({ type: 'compose' })}
                        className="font-semibold text-[#0052FF] dark:text-[#3B82F6] hover:underline cursor-pointer"
                      >
                        Author Studio
                      </button>
                    </li>
                    <li>
                      <button
                        type="button"
                        onClick={onOpenConfig}
                        className="hover:text-[#0A0A0C] dark:hover:text-[#F5F5F7] transition-colors cursor-pointer"
                      >
                        Hugo YAML Bundle
                      </button>
                    </li>
                    <li>
                      <button
                        type="button"
                        onClick={onExitAuthorMode}
                        className="hover:text-[#0A0A0C] dark:hover:text-[#F5F5F7] transition-colors cursor-pointer"
                      >
                        Consumer View
                      </button>
                    </li>
                  </>
                )}
              </ul>
            </div>
          </div>
        </div>

        <div className="pt-6 flex flex-wrap items-center justify-between gap-x-6 gap-y-3 text-xs text-[#5C5E66] dark:text-[#8E9099]">
          <span>&copy; 2026 techjournal. Independent Technical Publication.</span>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-[11px] uppercase tracking-[0.06em]">
            <button
              type="button"
              onClick={() => onNavigate({ type: 'archive' })}
              className="hover:text-[#0052FF] dark:hover:text-[#3B82F6] transition-colors cursor-pointer"
            >
              Archive
            </button>
            <span aria-hidden="true">/</span>
            <button
              type="button"
              onClick={() => onNavigate({ type: 'sitemap' })}
              className="hover:text-[#0052FF] dark:hover:text-[#3B82F6] transition-colors cursor-pointer"
            >
              Sitemap
            </button>
            <span aria-hidden="true">/</span>
            <button
              type="button"
              onClick={() => onNavigate({ type: 'privacy' })}
              className="hover:text-[#0052FF] dark:hover:text-[#3B82F6] transition-colors cursor-pointer"
            >
              Privacy
            </button>
            <span aria-hidden="true">/</span>
            <button
              type="button"
              onClick={() => onNavigate({ type: 'terms' })}
              className="hover:text-[#0052FF] dark:hover:text-[#3B82F6] transition-colors cursor-pointer"
            >
              Terms
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
