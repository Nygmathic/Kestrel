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
      <div className="max-w-[1160px] mx-auto px-5 sm:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-12 border-b border-[#0A0A0C]/15 dark:border-white/[0.16]">
          {/* Colophon Brand Block */}
          <div className="md:col-span-5 space-y-4">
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
            <div className="text-xs font-mono text-[#5C5E66] dark:text-[#8E9099]">
              <a
                href="mailto:info@techjournal.com"
                className="font-medium text-[#0A0A0C] dark:text-[#F5F5F7] hover:text-[#0052FF] dark:hover:text-[#3B82F6] transition-colors"
              >
                info@techjournal.com
              </a>
            </div>
          </div>

          {/* 3 Editorial Link Columns */}
          <div className="md:col-span-7 grid grid-cols-2 sm:grid-cols-3 gap-8 text-xs">
            <div>
              <div className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-[#5C5E66] dark:text-[#8E9099] mb-3.5">
                Editorial Desks
              </div>
              <ul className="space-y-2.5 text-[#2C2D33] dark:text-[#D4D4D8]">
                {(
                  ['AI Systems', 'Engineering', 'Linux', 'Silicon', 'Security', 'Workflows'] as const
                ).map((desk) => (
                  <li key={desk}>
                    <button
                      type="button"
                      onClick={() => onNavigate({ type: 'section', section: desk })}
                      className="hover:text-[#0052FF] dark:hover:text-[#3B82F6] transition-colors cursor-pointer"
                    >
                      {desk}
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <div className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-[#5C5E66] dark:text-[#8E9099] mb-3.5">
                Directories
              </div>
              <ul className="space-y-2.5 text-[#2C2D33] dark:text-[#D4D4D8]">
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigate({ type: 'home' })}
                    className="hover:text-[#0052FF] dark:hover:text-[#3B82F6] transition-colors cursor-pointer"
                  >
                    Front Page
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigate({ type: 'series' })}
                    className="hover:text-[#0052FF] dark:hover:text-[#3B82F6] transition-colors cursor-pointer"
                  >
                    Research Series
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigate({ type: 'archive' })}
                    className="hover:text-[#0052FF] dark:hover:text-[#3B82F6] transition-colors cursor-pointer"
                  >
                    Archive
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigate({ type: 'lab-gear' })}
                    className="hover:text-[#0052FF] dark:hover:text-[#3B82F6] transition-colors cursor-pointer"
                  >
                    Test Bench Hardware
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigate({ type: 'bookmarks' })}
                    className="hover:text-[#0052FF] dark:hover:text-[#3B82F6] transition-colors cursor-pointer"
                  >
                    Saved Reading List
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigate({ type: 'sitemap' })}
                    className="hover:text-[#0052FF] dark:hover:text-[#3B82F6] transition-colors cursor-pointer"
                  >
                    Sitemap
                  </button>
                </li>
              </ul>
            </div>

            <div>
              <div className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-[#5C5E66] dark:text-[#8E9099] mb-3.5">
                Publication
              </div>
              <ul className="space-y-2.5 text-[#2C2D33] dark:text-[#D4D4D8]">
                <li>
                  <button
                    type="button"
                    onClick={() =>
                      document
                        .getElementById('newsletter-signup')
                        ?.scrollIntoView({ behavior: 'smooth' })
                    }
                    className="hover:text-[#0052FF] dark:hover:text-[#3B82F6] transition-colors cursor-pointer"
                  >
                    Newsletter
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigate({ type: 'about' })}
                    className="hover:text-[#0052FF] dark:hover:text-[#3B82F6] transition-colors cursor-pointer"
                  >
                    About
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigate({ type: 'privacy' })}
                    className="hover:text-[#0052FF] dark:hover:text-[#3B82F6] transition-colors cursor-pointer"
                  >
                    Privacy Policy
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigate({ type: 'terms' })}
                    className="hover:text-[#0052FF] dark:hover:text-[#3B82F6] transition-colors cursor-pointer"
                  >
                    Terms of Use
                  </button>
                </li>
                {showAuthorTools && (
                  <>
                    <li className="pt-2 border-t border-black/[0.10] dark:border-white/[0.10]">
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
                        Run Locally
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

        <div className="pt-6 flex flex-wrap items-center justify-between gap-4 text-xs text-[#5C5E66] dark:text-[#8E9099]">
          <span>&copy; 2026 techjournal. Independent Technical Publication.</span>
          <span className="font-mono text-[11px] uppercase tracking-[0.06em]">
            Zero trackers · Offline PDF editions
          </span>
        </div>
      </div>
    </footer>
  );
}
