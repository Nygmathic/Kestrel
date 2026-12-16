import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, Bookmark, ChevronDown, Mail, Menu, Moon, Search, Sun, X } from 'lucide-react';
import { NavSection, RouteView } from '../types/blog';
import { getSectionTheme } from '../utils/sectionTheme';

interface HeaderProps {
  route: RouteView;
  bookmarkCount: number;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onNavigate: (route: RouteView) => void;
  onOpenSearch: () => void;
  onSubscribeClick: () => void;
}

const DESK_DIRECTORY: { section: NavSection; blurb: string }[] = [
  {
    section: 'AI Systems',
    blurb: 'Local inference math, quantization limits, and production reliability.',
  },
  {
    section: 'Engineering',
    blurb: 'Deterministic verification gates, observability, and local-first code.',
  },
  {
    section: 'Linux',
    blurb: 'Kernel namespaces, sandboxing, Wayland compositors, and workstation craft.',
  },
  {
    section: 'Silicon',
    blurb: 'Memory bandwidth physics, prefill bottlenecks, and workstation sizing.',
  },
  {
    section: 'Security',
    blurb: 'Cryptographic provenance, passkey identity, and phishing defense.',
  },
  {
    section: 'Workflows',
    blurb: 'Durable local-first knowledge tools designed for human judgment.',
  },
];

export function Header({
  route,
  bookmarkCount,
  theme,
  onToggleTheme,
  onNavigate,
  onOpenSearch,
  onSubscribeClick,
}: HeaderProps) {
  const [topicsOpen, setTopicsOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const headerRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setTopicsOpen(false);
        setMobileOpen(false);
      }
    };
    const onPointerDown = (e: MouseEvent) => {
      if (headerRef.current && !headerRef.current.contains(e.target as Node)) {
        setTopicsOpen(false);
        setMobileOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    document.addEventListener('mousedown', onPointerDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('mousedown', onPointerDown);
    };
  }, []);

  const go = (next: RouteView) => {
    setTopicsOpen(false);
    setMobileOpen(false);
    onNavigate(next);
  };

  const isLatestActive = route.type === 'home' || route.type === 'article';
  const isAISystemsActive = route.type === 'section' && route.section === 'AI Systems';
  const isTopicsActive =
    (route.type === 'section' && route.section !== 'AI Systems') || topicsOpen;
  const isSeriesActive = route.type === 'series';
  const isArchiveActive = route.type === 'archive';
  const isBenchActive = route.type === 'lab-gear';

  return (
    <header
      ref={headerRef}
      className="sticky top-0 z-40 border-b border-[#0A0A0C]/16 dark:border-white/[0.16] bg-white/97 dark:bg-[#071122]/97 backdrop-blur-md print:hidden kestrel-no-print"
    >
      <div className="max-w-[1160px] mx-auto px-4 sm:px-8 h-14 flex items-center justify-between gap-3 sm:gap-6">
        {/* Zone 1: Brand */}
        <button
          type="button"
          onClick={() => go({ type: 'home' })}
          className="inline-flex items-baseline gap-0.5 whitespace-nowrap shrink-0 min-h-[40px] items-center group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0052FF] dark:focus-visible:ring-[#3B82F6] rounded-lg cursor-pointer"
        >
          <span className="font-display text-[15px] sm:text-[16px] leading-none font-extrabold uppercase tracking-[0.14em] sm:tracking-[0.16em] text-[#0A0A0C] dark:text-[#F5F5F7] group-hover:text-[#0052FF] dark:group-hover:text-[#3B82F6] transition-colors duration-150">
            techjournal
          </span>
          <span
            aria-hidden="true"
            className="font-display text-[16px] sm:text-[17px] leading-none font-extrabold text-[#0052FF] dark:text-[#3B82F6]"
          >
            /
          </span>
        </button>

        {/* Zone 2: Clean Single-Line Content Navigation Links */}
        <nav aria-label="Primary navigation" className="hidden lg:flex items-center gap-6 h-full">
          <button
            type="button"
            onClick={() => go({ type: 'home' })}
            className={`relative h-full inline-flex items-center text-[13px] tracking-[-0.01em] whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0052FF] dark:focus-visible:ring-[#3B82F6] cursor-pointer ${
              isLatestActive
                ? 'font-semibold text-[#0A0A0C] dark:text-[#F5F5F7]'
                : 'font-medium text-[#5C5E66] dark:text-[#8E9099] hover:text-[#0A0A0C] dark:hover:text-[#F5F5F7]'
            }`}
          >
            <span>Latest</span>
            {isLatestActive && (
              <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-[2px] bg-[#0052FF] dark:bg-[#3B82F6]" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setTopicsOpen((prev) => !prev)}
            aria-expanded={topicsOpen}
            aria-controls="topics-curtain"
            className={`relative h-full inline-flex items-center gap-1 text-[13px] tracking-[-0.01em] whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0052FF] dark:focus-visible:ring-[#3B82F6] cursor-pointer ${
              isTopicsActive
                ? 'font-semibold text-[#0052FF] dark:text-[#3B82F6]'
                : 'font-medium text-[#5C5E66] dark:text-[#8E9099] hover:text-[#0A0A0C] dark:hover:text-[#F5F5F7]'
            }`}
          >
            <span>Topics</span>
            <ChevronDown
              className={`w-3.5 h-3.5 transition-transform duration-150 ${
                topicsOpen ? 'rotate-180' : ''
              }`}
            />
            {isTopicsActive && (
              <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-[2px] bg-[#0052FF] dark:bg-[#3B82F6]" />
            )}
          </button>

          <button
            type="button"
            onClick={() => go({ type: 'series' })}
            className={`relative h-full inline-flex items-center text-[13px] tracking-[-0.01em] whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0052FF] dark:focus-visible:ring-[#3B82F6] cursor-pointer ${
              isSeriesActive
                ? 'font-semibold text-[#0A0A0C] dark:text-[#F5F5F7]'
                : 'font-medium text-[#5C5E66] dark:text-[#8E9099] hover:text-[#0A0A0C] dark:hover:text-[#F5F5F7]'
            }`}
          >
            <span>Series</span>
            {isSeriesActive && (
              <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-[2px] bg-[#0052FF] dark:bg-[#3B82F6]" />
            )}
          </button>

          <button
            type="button"
            onClick={() => go({ type: 'section', section: 'AI Systems' })}
            className={`relative h-full inline-flex items-center text-[13px] tracking-[-0.01em] whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0052FF] dark:focus-visible:ring-[#3B82F6] cursor-pointer ${
              isAISystemsActive
                ? 'font-semibold text-[#0A0A0C] dark:text-[#F5F5F7]'
                : 'font-medium text-[#5C5E66] dark:text-[#8E9099] hover:text-[#0A0A0C] dark:hover:text-[#F5F5F7]'
            }`}
          >
            <span>AI Systems</span>
            {isAISystemsActive && (
              <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-[2px] bg-[#0052FF] dark:bg-[#3B82F6]" />
            )}
          </button>

          <button
            type="button"
            onClick={() => go({ type: 'archive' })}
            className={`relative h-full inline-flex items-center text-[13px] tracking-[-0.01em] whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0052FF] dark:focus-visible:ring-[#3B82F6] cursor-pointer ${
              isArchiveActive
                ? 'font-semibold text-[#0A0A0C] dark:text-[#F5F5F7]'
                : 'font-medium text-[#5C5E66] dark:text-[#8E9099] hover:text-[#0A0A0C] dark:hover:text-[#F5F5F7]'
            }`}
          >
            <span>Archive</span>
            {isArchiveActive && (
              <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-[2px] bg-[#0052FF] dark:bg-[#3B82F6]" />
            )}
          </button>

          <button
            type="button"
            onClick={() => go({ type: 'lab-gear' })}
            className={`relative h-full inline-flex items-center text-[13px] tracking-[-0.01em] whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0052FF] dark:focus-visible:ring-[#3B82F6] cursor-pointer ${
              isBenchActive
                ? 'font-semibold text-[#0A0A0C] dark:text-[#F5F5F7]'
                : 'font-medium text-[#5C5E66] dark:text-[#8E9099] hover:text-[#0A0A0C] dark:hover:text-[#F5F5F7]'
            }`}
          >
            <span>Test Bench</span>
            {isBenchActive && (
              <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-[2px] bg-[#0052FF] dark:bg-[#3B82F6]" />
            )}
          </button>
        </nav>

        {/* Zone 3: Crisp Swiss Utility Controls */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={() => go({ type: 'bookmarks' })}
            aria-label="Open saved reading list"
            title="Reading List"
            className={`inline-flex items-center justify-center gap-1.5 min-w-[40px] min-h-[40px] px-2.5 rounded-xl border text-xs font-medium whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0052FF] dark:focus-visible:ring-[#3B82F6] cursor-pointer ${
              route.type === 'bookmarks'
                ? 'border-[#0052FF] bg-[#E6EEFF] text-[#0041CC] dark:border-[#3B82F6] dark:text-[#60A5FA] dark:bg-[#0D1B33]'
                : 'border-transparent text-[#5C5E66] hover:text-[#0041CC] hover:bg-[#F4F7FF] hover:border-[#0052FF]/25 dark:text-[#8E9099] dark:hover:text-[#F5F5F7] dark:hover:bg-[#132645] dark:hover:border-white/[0.14]'
            }`}
          >
            <Bookmark
              className={`w-4 h-4 sm:w-3.5 sm:h-3.5 ${
                bookmarkCount > 0 || route.type === 'bookmarks'
                  ? 'fill-current text-[#0052FF] dark:text-[#3B82F6]'
                  : ''
              }`}
            />
            {bookmarkCount > 0 && (
              <span className="font-mono text-[11px] tabular-nums">{bookmarkCount}</span>
            )}
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            className="inline-flex items-center justify-center min-w-[40px] min-h-[40px] p-2 rounded-xl border border-transparent text-[#5C5E66] hover:text-[#0041CC] hover:bg-[#F4F7FF] hover:border-[#0052FF]/25 dark:text-[#8E9099] dark:hover:text-[#F5F5F7] dark:hover:bg-[#132645] dark:hover:border-white/[0.14] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0052FF] dark:focus-visible:ring-[#3B82F6] cursor-pointer"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4 sm:w-3.5 sm:h-3.5" /> : <Moon className="w-4 h-4 sm:w-3.5 sm:h-3.5" />}
          </button>

          <button
            type="button"
            onClick={() => {
              setTopicsOpen(false);
              setMobileOpen(false);
              onOpenSearch();
            }}
            aria-label="Search articles"
            className="inline-flex items-center justify-center gap-2 min-w-[40px] min-h-[40px] px-2.5 sm:px-3 text-xs font-medium rounded-xl border border-[#0052FF]/25 bg-[#F4F7FF] text-[#0041CC] hover:bg-[#E6EEFF] hover:border-[#0052FF]/50 dark:border-white/[0.16] dark:bg-[#0D1B33] dark:text-[#F3F6FC] dark:hover:bg-[#132645] dark:hover:border-[#3B82F6] dark:hover:text-white whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0052FF] dark:focus-visible:ring-[#3B82F6] cursor-pointer"
          >
            <Search className="w-4 h-4 sm:w-3.5 sm:h-3.5 text-[#0052FF] dark:text-[#93A6C6]" />
            <span className="hidden sm:inline">Search</span>
            <kbd className="hidden md:inline-block px-1.5 py-0.5 border border-[#0052FF]/20 dark:border-white/[0.16] rounded-md bg-white dark:bg-[#071122] font-mono text-[10px] leading-none text-[#0041CC] dark:text-[#93A6C6]">
              ⌘K
            </kbd>
          </button>

          <button
            type="button"
            onClick={() => {
              setTopicsOpen(false);
              setMobileOpen(false);
              onSubscribeClick();
            }}
            className="hidden sm:inline-flex items-center gap-1.5 min-h-[40px] px-3.5 text-xs font-bold rounded-xl bg-[#047857] hover:bg-[#065F46] text-white dark:bg-[#10B981] dark:hover:bg-[#34D399] dark:text-[#052E16] whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#047857] dark:focus-visible:ring-[#10B981] cursor-pointer"
          >
            <Mail className="w-3.5 h-3.5" />
            <span>Subscribe</span>
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            aria-controls="mobile-nav-drawer"
            className="lg:hidden inline-flex items-center justify-center min-w-[40px] min-h-[40px] p-2 rounded-xl border border-[#0052FF]/30 bg-[#F4F7FF] text-[#0041CC] hover:bg-[#E6EEFF] dark:border-white/[0.16] dark:bg-transparent dark:text-[#F3F6FC] dark:hover:bg-[#132645] dark:hover:text-white transition-colors cursor-pointer"
          >
            {mobileOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Desktop Swiss Architectural Topics Grid Curtain */}
      {topicsOpen && (
        <div
          id="topics-curtain"
          className="hidden lg:block border-t border-[#0A0A0C]/20 dark:border-white/[0.16] border-b-2 border-b-[#0052FF] dark:border-b-[#3B82F6] bg-[#0B182E] dark:bg-[#10203B] text-[#F3F6FC] shadow-[0_14px_32px_rgba(7,17,34,0.28)] dark:shadow-[0_18px_40px_rgba(3,9,20,0.75)]"
        >
          <div className="max-w-[1160px] mx-auto px-5 sm:px-8 py-7">
            <div className="grid grid-cols-3 border border-white/[0.18] divide-x divide-y divide-white/[0.14] rounded-2xl overflow-hidden">
              {DESK_DIRECTORY.map((desk, dIdx) => {
                const isSelected = route.type === 'section' && route.section === desk.section;
                return (
                  <button
                    key={desk.section}
                    type="button"
                    onClick={() => go({ type: 'section', section: desk.section })}
                    className={`group text-left p-5 transition-colors cursor-pointer ${
                      isSelected ? 'bg-white/[0.08]' : 'hover:bg-white/[0.06]'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1.5">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[10px] font-semibold text-[#60A5FA] tabular-nums">
                          {String(dIdx + 1).padStart(2, '0')}
                        </span>
                        <span
                          className={`font-display text-[15px] font-bold transition-colors ${
                            isSelected
                              ? 'text-[#60A5FA]'
                              : 'text-[#F5F5F7] group-hover:text-[#60A5FA]'
                          }`}
                        >
                          {desk.section}
                        </span>
                      </div>
                      <ArrowUpRight className="w-3.5 h-3.5 text-[#9CA3AF] opacity-0 group-hover:opacity-100 group-hover:text-[#60A5FA] transition-opacity" />
                    </div>
                    <p className="text-xs leading-relaxed text-[#A1A1AA]">
                      {desk.blurb}
                    </p>
                  </button>
                );
              })}
            </div>

            <div className="mt-5 flex items-center justify-between text-xs text-[#A1A1AA]">
              <div className="flex items-center gap-6">
                <button
                  type="button"
                  onClick={() => go({ type: 'archive' })}
                  className="font-semibold text-[#F5F5F7] hover:text-[#60A5FA] transition-colors cursor-pointer"
                >
                  Complete Archive &rarr;
                </button>
                <button
                  type="button"
                  onClick={() => go({ type: 'lab-gear' })}
                  className="font-semibold text-[#F5F5F7] hover:text-[#60A5FA] transition-colors cursor-pointer"
                >
                  Test Bench Hardware &rarr;
                </button>
                <button
                  type="button"
                  onClick={() => go({ type: 'sitemap' })}
                  className="font-semibold text-[#F5F5F7] hover:text-[#60A5FA] transition-colors cursor-pointer"
                >
                  Publication Sitemap &rarr;
                </button>
                <button
                  type="button"
                  onClick={() => go({ type: 'bookmarks' })}
                  className="font-semibold text-[#F5F5F7] hover:text-[#60A5FA] transition-colors cursor-pointer"
                >
                  Reading List ({bookmarkCount}) &rarr;
                </button>
              </div>
              <span className="font-mono text-[11px] text-[#8E9099]">ESC TO DISMISS</span>
            </div>
          </div>
        </div>
      )}

      {/* Mobile Clean Drawer */}
      {mobileOpen && (
        <div
          id="mobile-nav-drawer"
          className="lg:hidden border-t border-black/[0.12] dark:border-white/[0.16] bg-white/98 dark:bg-[#071122]/98 backdrop-blur-xl max-h-[82vh] overflow-y-auto"
        >
          <div className="px-4 sm:px-6 py-5 space-y-6">
            <div className="flex flex-col divide-y divide-black/[0.10] dark:divide-white/[0.12]">
              {[
                { label: 'Latest', view: { type: 'home' } as RouteView, active: isLatestActive },
                { label: 'Archive', view: { type: 'archive' } as RouteView, active: isArchiveActive },
                { label: 'Series', view: { type: 'series' } as RouteView, active: isSeriesActive },
                { label: 'Test Bench', view: { type: 'lab-gear' } as RouteView, active: isBenchActive },
                { label: 'Reading List', view: { type: 'bookmarks' } as RouteView, active: route.type === 'bookmarks' },
                { label: 'Sitemap', view: { type: 'sitemap' } as RouteView, active: route.type === 'sitemap' },
                { label: 'About', view: { type: 'about' } as RouteView, active: route.type === 'about' },
              ].map((item) => (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => go(item.view)}
                  className={`min-h-[44px] py-2.5 text-left text-base font-display font-bold cursor-pointer ${
                    item.active
                      ? 'text-[#0052FF] dark:text-[#3B82F6]'
                      : 'text-[#0A0A0C] dark:text-[#F5F5F7]'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <div>
              <div className="text-[11px] font-mono uppercase tracking-[0.12em] text-[#5C5E66] dark:text-[#8E9099] mb-2.5">
                Editorial Desks
              </div>
              <div className="grid grid-cols-2 gap-2">
                {DESK_DIRECTORY.map((desk) => (
                  <button
                    key={desk.section}
                    type="button"
                    onClick={() => go({ type: 'section', section: desk.section })}
                    className={`min-h-[44px] px-3.5 py-2.5 rounded-xl border text-left text-xs font-semibold transition-colors cursor-pointer ${
                      route.type === 'section' && route.section === desk.section
                        ? 'bg-[#0052FF] border-[#0052FF] text-white dark:bg-[#3B82F6] dark:border-[#3B82F6] dark:text-white'
                        : 'bg-[#F4F4F6] dark:bg-[#0D1B33] border-black/[0.10] dark:border-white/[0.14] text-[#0A0A0C] dark:text-[#F3F6FC] hover:bg-[#E6EEFF] hover:text-[#0041CC] dark:hover:bg-[#132645] dark:hover:text-white'
                    }`}
                  >
                    {desk.section}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                onSubscribeClick();
              }}
              className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-[#047857] hover:bg-[#065F46] text-white dark:bg-[#10B981] dark:hover:bg-[#34D399] dark:text-[#052E16] text-xs font-bold cursor-pointer"
            >
              <Mail className="w-3.5 h-3.5" />
              <span>Subscribe to Dispatch</span>
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
