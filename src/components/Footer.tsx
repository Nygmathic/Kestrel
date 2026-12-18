import { RouteView } from '../types/blog';

interface FooterProps {
  onNavigate: (route: RouteView) => void;
  onOpenConfig: () => void;
  onSubscribeClick: () => void;
  showAuthorTools: boolean;
  onExitAuthorMode: () => void;
}

export function Footer({
  onNavigate,
  onOpenConfig,
  onSubscribeClick,
  showAuthorTools,
  onExitAuthorMode,
}: FooterProps) {
  return (
    <footer className="cv-auto mt-14 border-t-[3px] border-[#F59E0B] bg-[#0F1D3A] dark:bg-[#060D1E] text-[#DCE7FB] print:hidden kestrel-no-print">
      <div className="max-w-[1160px] mx-auto px-4 sm:px-8 py-12 sm:py-14">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 md:gap-10 pb-10 border-b border-white/[0.14]">
          {/* Colophon Brand Block */}
          <div className="md:col-span-4 space-y-3.5">
            <div className="inline-flex items-baseline gap-0.5">
              <span className="font-display text-base font-extrabold uppercase tracking-[0.16em] text-white">
                techjournal
              </span>
              <span aria-hidden="true" className="font-display text-lg font-extrabold text-[#FBBF24]">
                /
              </span>
            </div>
            <p className="text-sm leading-relaxed text-[#CBD5E1] max-w-sm">
              Independent engineering monographs, reproducible hardware benchmarks, and systems field guides.
            </p>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs font-mono text-[#94A3B8] pt-1">
              <a
                href="mailto:info@techjournal.dev"
                className="font-medium text-white hover:text-[#FBBF24] transition-colors"
              >
                info@techjournal.dev
              </a>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={onSubscribeClick}
                className="font-semibold text-[#34D399] hover:underline underline-offset-4 cursor-pointer"
              >
                Subscribe &rarr;
              </button>
            </div>
          </div>

          {/* 3 Architectural Ruled Columns (2-col mobile -> 3-col desktop) */}
          <div className="md:col-span-8 grid grid-cols-2 sm:grid-cols-3 gap-x-6 gap-y-8 text-xs">
            <div className="border-t border-[#38BDF8]/45 pt-3">
              <div className="font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-[#38BDF8] mb-3">
                Editorial Desks
              </div>
              <ul className="space-y-1.5 text-[#DCE7FB]">
                {(
                  [
                    { label: 'AI Systems', hover: 'hover:text-[#38BDF8]' },
                    { label: 'Engineering', hover: 'hover:text-[#A78BFA]' },
                    { label: 'Linux', hover: 'hover:text-[#34D399]' },
                    { label: 'Silicon', hover: 'hover:text-[#FBBF24]' },
                    { label: 'Security', hover: 'hover:text-[#FB7185]' },
                    { label: 'Workflows', hover: 'hover:text-[#2DD4BF]' },
                  ] as const
                ).map((desk) => (
                  <li key={desk.label}>
                    <button
                      type="button"
                      onClick={() => onNavigate({ type: 'section', section: desk.label })}
                      className={`inline-flex items-center min-h-[28px] transition-colors cursor-pointer ${desk.hover}`}
                    >
                      {desk.label}
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            <div className="border-t border-[#FBBF24]/45 pt-3">
              <div className="font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-[#FBBF24] mb-3">
                Directories
              </div>
              <ul className="space-y-1.5 text-[#DCE7FB]">
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigate({ type: 'home' })}
                    className="inline-flex items-center min-h-[28px] hover:text-[#FBBF24] transition-colors cursor-pointer"
                  >
                    Front Page
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigate({ type: 'archive' })}
                    className="inline-flex items-center min-h-[28px] hover:text-[#FBBF24] transition-colors cursor-pointer"
                  >
                    Complete Archive
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigate({ type: 'series' })}
                    className="inline-flex items-center min-h-[28px] hover:text-[#FBBF24] transition-colors cursor-pointer"
                  >
                    Research Series
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigate({ type: 'lab-gear' })}
                    className="inline-flex items-center min-h-[28px] hover:text-[#FBBF24] transition-colors cursor-pointer"
                  >
                    Test Bench
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigate({ type: 'bookmarks' })}
                    className="inline-flex items-center min-h-[28px] hover:text-[#FBBF24] transition-colors cursor-pointer"
                  >
                    Reading List
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigate({ type: 'sitemap' })}
                    className="inline-flex items-center min-h-[28px] hover:text-[#FBBF24] transition-colors cursor-pointer"
                  >
                    HTML Sitemap
                  </button>
                </li>
              </ul>
            </div>

            <div className="col-span-2 sm:col-span-1 border-t border-[#34D399]/45 pt-3">
              <div className="font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-[#34D399] mb-3">
                Publication &amp; Policy
              </div>
              <ul className="grid grid-cols-2 sm:grid-cols-1 gap-x-6 gap-y-1.5 text-[#DCE7FB]">
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigate({ type: 'about' })}
                    className="inline-flex items-center min-h-[28px] hover:text-[#34D399] transition-colors cursor-pointer"
                  >
                    About &amp; Charter
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={onSubscribeClick}
                    className="inline-flex items-center min-h-[28px] hover:text-[#34D399] transition-colors cursor-pointer"
                  >
                    Newsletter
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigate({ type: 'privacy' })}
                    className="inline-flex items-center min-h-[28px] hover:text-[#34D399] transition-colors cursor-pointer"
                  >
                    Privacy Policy
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigate({ type: 'terms' })}
                    className="inline-flex items-center min-h-[28px] hover:text-[#34D399] transition-colors cursor-pointer"
                  >
                    Terms of Use
                  </button>
                </li>
                {showAuthorTools && (
                  <>
                    <li className="col-span-2 sm:col-span-1 pt-2 border-t border-white/[0.12]">
                      <button
                        type="button"
                        onClick={() => onNavigate({ type: 'compose' })}
                        className="font-semibold text-[#FBBF24] hover:underline cursor-pointer"
                      >
                        Author Studio
                      </button>
                    </li>
                    <li>
                      <button
                        type="button"
                        onClick={onOpenConfig}
                        className="hover:text-white transition-colors cursor-pointer"
                      >
                        Hugo YAML Bundle
                      </button>
                    </li>
                    <li>
                      <button
                        type="button"
                        onClick={onExitAuthorMode}
                        className="hover:text-white transition-colors cursor-pointer"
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

        <div className="pt-6 flex flex-wrap items-center justify-between gap-x-6 gap-y-3 text-xs text-[#94A3B8]">
          <span>&copy; 2026 techjournal. Independent Technical Publication.</span>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-[11px] uppercase tracking-[0.06em]">
            <button
              type="button"
              onClick={() => onNavigate({ type: 'archive' })}
              className="text-[#DCE7FB] hover:text-[#FDBA74] transition-colors cursor-pointer"
            >
              Archive
            </button>
            <span aria-hidden="true">/</span>
            <button
              type="button"
              onClick={() => onNavigate({ type: 'sitemap' })}
              className="text-[#DCE7FB] hover:text-[#38BDF8] transition-colors cursor-pointer"
            >
              Sitemap
            </button>
            <span aria-hidden="true">/</span>
            <button
              type="button"
              onClick={() => onNavigate({ type: 'privacy' })}
              className="text-[#DCE7FB] hover:text-[#34D399] transition-colors cursor-pointer"
            >
              Privacy
            </button>
            <span aria-hidden="true">/</span>
            <button
              type="button"
              onClick={() => onNavigate({ type: 'terms' })}
              className="text-[#DCE7FB] hover:text-[#FBBF24] transition-colors cursor-pointer"
            >
              Terms
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
