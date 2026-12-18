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

const DESK_DIRECTORY: {
  section: NavSection;
  blurb: string;
  accentText: string;
  accentBorder: string;
  hoverText: string;
  activeBg: string;
  mobileTile: string;
}[] = [
  {
    section: 'AI Systems',
    blurb: 'Local inference math, quantization limits, and production reliability.',
    accentText: 'text-[#38BDF8]',
    accentBorder: 'border-t-2 border-t-[#38BDF8]',
    hoverText: 'group-hover:text-[#38BDF8]',
    activeBg: 'bg-[#38BDF8]/[0.14]',
    mobileTile: 'border-[#38BDF8]/40 text-[#E0F2FE] hover:bg-[#38BDF8]/20',
  },
  {
    section: 'Engineering',
    blurb: 'Deterministic verification gates, observability, and local-first code.',
    accentText: 'text-[#A78BFA]',
    accentBorder: 'border-t-2 border-t-[#A78BFA]',
    hoverText: 'group-hover:text-[#A78BFA]',
    activeBg: 'bg-[#A78BFA]/[0.14]',
    mobileTile: 'border-[#A78BFA]/40 text-[#EDE9FE] hover:bg-[#A78BFA]/20',
  },
  {
    section: 'Linux',
    blurb: 'Kernel namespaces, sandboxing, Wayland compositors, and workstation craft.',
    accentText: 'text-[#34D399]',
    accentBorder: 'border-t-2 border-t-[#34D399]',
    hoverText: 'group-hover:text-[#34D399]',
    activeBg: 'bg-[#34D399]/[0.14]',
    mobileTile: 'border-[#34D399]/40 text-[#D1FAE5] hover:bg-[#34D399]/20',
  },
  {
    section: 'Silicon',
    blurb: 'Memory bandwidth physics, prefill bottlenecks, and workstation sizing.',
    accentText: 'text-[#FBBF24]',
    accentBorder: 'border-t-2 border-t-[#FBBF24]',
    hoverText: 'group-hover:text-[#FBBF24]',
    activeBg: 'bg-[#FBBF24]/[0.14]',
    mobileTile: 'border-[#FBBF24]/40 text-[#FEF3C7] hover:bg-[#FBBF24]/20',
  },
  {
    section: 'Security',
    blurb: 'Cryptographic provenance, passkey identity, and phishing defense.',
    accentText: 'text-[#FB7185]',
    accentBorder: 'border-t-2 border-t-[#FB7185]',
    hoverText: 'group-hover:text-[#FB7185]',
    activeBg: 'bg-[#FB7185]/[0.14]',
    mobileTile: 'border-[#FB7185]/40 text-[#FFE4E6] hover:bg-[#FB7185]/20',
  },
  {
    section: 'Workflows',
    blurb: 'Durable local-first knowledge tools designed for human judgment.',
    accentText: 'text-[#2DD4BF]',
    accentBorder: 'border-t-2 border-t-[#2DD4BF]',
    hoverText: 'group-hover:text-[#2DD4BF]',
    activeBg: 'bg-[#2DD4BF]/[0.14]',
    mobileTile: 'border-[#2DD4BF]/40 text-[#CCFBF1] hover:bg-[#2DD4BF]/20',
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
      className="sticky top-0 z-40 border-b-2 border-[#F59E0B] bg-[#0F1D3A] dark:bg-[#060D1E] text-[#F8FAFC] shadow-[0_6px_22px_rgba(11,23,48,0.22)] dark:shadow-[0_8px_24px_rgba(0,0,0,0.45)] print:hidden kestrel-no-print"
    >
      <div className="max-w-[1160px] mx-auto px-4 sm:px-8 h-[60px] flex items-center justify-between gap-3 sm:gap-6">
        {/* Zone 1: High-Contrast Editorial Masthead */}
        <button
          type="button"
          onClick={() => go({ type: 'home' })}
          className="inline-flex items-center gap-0.5 whitespace-nowrap shrink-0 min-h-[40px] group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FBBF24] rounded-lg cursor-pointer"
        >
          <span className="font-display text-[15px] sm:text-[17px] leading-none font-extrabold uppercase tracking-[0.14em] sm:tracking-[0.16em] text-white group-hover:text-[#FBBF24] transition-colors duration-150">
            techjournal
          </span>
          <span
            aria-hidden="true"
            className="font-display text-[17px] sm:text-[19px] leading-none font-extrabold text-[#FBBF24]"
          >
            /
          </span>
        </button>

        {/* Zone 2: Chromatic Single-Line Navigation Links */}
        <nav aria-label="Primary navigation" className="hidden lg:flex items-center gap-6 h-full">
          <button
            type="button"
            onClick={() => go({ type: 'home' })}
            className={`relative h-full inline-flex items-center text-[14px] tracking-[-0.01em] whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FBBF24] cursor-pointer ${
              isLatestActive
                ? 'font-bold text-[#FBBF24]'
                : 'font-semibold text-[#FEF3C7] hover:text-[#FBBF24]'
            }`}
          >
            <span>Latest</span>
            {isLatestActive && (
              <span aria-hidden="true" className="absolute inset-x-0 bottom-[-2px] h-[3px] bg-[#FBBF24]" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setTopicsOpen((prev) => !prev)}
            aria-expanded={topicsOpen}
            aria-controls="topics-curtain"
            className={`relative h-full inline-flex items-center gap-1 text-[14px] tracking-[-0.01em] whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#34D399] cursor-pointer ${
              isTopicsActive
                ? 'font-bold text-[#34D399]'
                : 'font-semibold text-[#D1FAE5] hover:text-[#34D399]'
            }`}
          >
            <span>Topics</span>
            <ChevronDown
              className={`w-3.5 h-3.5 transition-transform duration-150 ${
                topicsOpen ? 'rotate-180' : ''
              }`}
            />
            {isTopicsActive && (
              <span aria-hidden="true" className="absolute inset-x-0 bottom-[-2px] h-[3px] bg-[#34D399]" />
            )}
          </button>

          <button
            type="button"
            onClick={() => go({ type: 'series' })}
            className={`relative h-full inline-flex items-center text-[14px] tracking-[-0.01em] whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C4B5FD] cursor-pointer ${
              isSeriesActive
                ? 'font-bold text-[#C4B5FD]'
                : 'font-semibold text-[#EDE9FE] hover:text-[#C4B5FD]'
            }`}
          >
            <span>Series</span>
            {isSeriesActive && (
              <span aria-hidden="true" className="absolute inset-x-0 bottom-[-2px] h-[3px] bg-[#A78BFA]" />
            )}
          </button>

          <button
            type="button"
            onClick={() => go({ type: 'section', section: 'AI Systems' })}
            className={`relative h-full inline-flex items-center text-[14px] tracking-[-0.01em] whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38BDF8] cursor-pointer ${
              isAISystemsActive
                ? 'font-bold text-[#38BDF8]'
                : 'font-semibold text-[#E0F2FE] hover:text-[#38BDF8]'
            }`}
          >
            <span>AI Systems</span>
            {isAISystemsActive && (
              <span aria-hidden="true" className="absolute inset-x-0 bottom-[-2px] h-[3px] bg-[#38BDF8]" />
            )}
          </button>

          <button
            type="button"
            onClick={() => go({ type: 'archive' })}
            className={`relative h-full inline-flex items-center text-[14px] tracking-[-0.01em] whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FDBA74] cursor-pointer ${
              isArchiveActive
                ? 'font-bold text-[#FDBA74]'
                : 'font-semibold text-[#FFEDD5] hover:text-[#FDBA74]'
            }`}
          >
            <span>Archive</span>
            {isArchiveActive && (
              <span aria-hidden="true" className="absolute inset-x-0 bottom-[-2px] h-[3px] bg-[#FB923C]" />
            )}
          </button>

          <button
            type="button"
            onClick={() => go({ type: 'lab-gear' })}
            className={`relative h-full inline-flex items-center text-[14px] tracking-[-0.01em] whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FDA4AF] cursor-pointer ${
              isBenchActive
                ? 'font-bold text-[#FB7185]'
                : 'font-semibold text-[#FFE4E6] hover:text-[#FB7185]'
            }`}
          >
            <span>Test Bench</span>
            {isBenchActive && (
              <span aria-hidden="true" className="absolute inset-x-0 bottom-[-2px] h-[3px] bg-[#FB7185]" />
            )}
          </button>
        </nav>

        {/* Zone 3: Crisp High-Contrast Utility Controls */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={() => go({ type: 'bookmarks' })}
            aria-label="Open saved reading list"
            title="Reading List"
            className={`inline-flex items-center justify-center gap-1.5 min-w-[40px] min-h-[40px] px-2.5 rounded-xl border text-xs font-semibold whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FBBF24] cursor-pointer ${
              route.type === 'bookmarks'
                ? 'border-[#FBBF24] bg-[#FBBF24]/18 text-[#FBBF24]'
                : 'border-white/[0.14] text-[#DCE7FB] hover:text-[#FBBF24] hover:bg-white/[0.10] hover:border-[#FBBF24]/45'
            }`}
          >
            <Bookmark
              className={`w-4 h-4 sm:w-3.5 sm:h-3.5 ${
                bookmarkCount > 0 || route.type === 'bookmarks'
                  ? 'fill-current text-[#FBBF24]'
                  : ''
              }`}
            />
            {bookmarkCount > 0 && (
              <span className="font-mono text-[11px] tabular-nums text-[#FDE68A]">{bookmarkCount}</span>
            )}
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            className="inline-flex items-center justify-center min-w-[40px] min-h-[40px] p-2 rounded-xl border border-white/[0.14] text-[#DCE7FB] hover:text-[#FBBF24] hover:bg-white/[0.10] hover:border-[#FBBF24]/45 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FBBF24] cursor-pointer"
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
            className="inline-flex items-center justify-center gap-2 min-w-[40px] min-h-[40px] px-2.5 sm:px-3 text-xs font-semibold rounded-xl border border-white/[0.22] bg-white/[0.10] text-white hover:bg-white/[0.18] hover:border-[#38BDF8] whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38BDF8] cursor-pointer"
          >
            <Search className="w-4 h-4 sm:w-3.5 sm:h-3.5 text-[#FBBF24]" />
            <span className="hidden sm:inline">Search</span>
            <kbd className="hidden md:inline-block px-1.5 py-0.5 border border-white/[0.20] rounded-md bg-[#071122]/80 font-mono text-[10px] leading-none text-[#FDE68A]">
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
            className="hidden sm:inline-flex items-center gap-1.5 min-h-[40px] px-3.5 text-xs font-bold rounded-xl bg-[#10B981] hover:bg-[#34D399] text-[#04251B] whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#34D399] cursor-pointer"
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
            className="lg:hidden inline-flex items-center justify-center min-w-[40px] min-h-[40px] p-2 rounded-xl border border-white/[0.25] bg-white/[0.10] text-white hover:border-[#FBBF24] hover:text-[#FBBF24] transition-colors cursor-pointer"
          >
            {mobileOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Desktop Color-Coded Topics Grid Curtain */}
      {topicsOpen && (
        <div
          id="topics-curtain"
          className="hidden lg:block border-t border-white/[0.12] border-b-2 border-b-[#F59E0B] bg-[#09142B] text-[#F3F6FC] shadow-[0_18px_40px_rgba(3,9,20,0.55)]"
        >
          <div className="max-w-[1160px] mx-auto px-5 sm:px-8 py-7">
            <div className="grid grid-cols-3 gap-3.5">
              {DESK_DIRECTORY.map((desk, dIdx) => {
                const isSelected = route.type === 'section' && route.section === desk.section;
                return (
                  <button
                    key={desk.section}
                    type="button"
                    onClick={() => go({ type: 'section', section: desk.section })}
                    className={`group text-left p-5 rounded-xl border border-white/[0.12] ${desk.accentBorder} transition-colors cursor-pointer ${
                      isSelected ? desk.activeBg : 'bg-white/[0.03] hover:bg-white/[0.07]'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1.5">
                      <div className="flex items-center gap-2">
                        <span className={`font-mono text-[10px] font-bold tabular-nums ${desk.accentText}`}>
                          {String(dIdx + 1).padStart(2, '0')}
                        </span>
                        <span
                          className={`font-display text-[15px] font-bold transition-colors ${
                            isSelected ? desk.accentText : `text-white ${desk.hoverText}`
                          }`}
                        >
                          {desk.section}
                        </span>
                      </div>
                      <ArrowUpRight className={`w-3.5 h-3.5 opacity-0 group-hover:opacity-100 transition-opacity ${desk.accentText}`} />
                    </div>
                    <p className="text-xs leading-relaxed text-[#CBD5E1]">
                      {desk.blurb}
                    </p>
                  </button>
                );
              })}
            </div>

            <div className="mt-5 flex items-center justify-between text-xs text-[#CBD5E1]">
              <div className="flex items-center gap-6">
                <button
                  type="button"
                  onClick={() => go({ type: 'archive' })}
                  className="font-semibold text-[#FDBA74] hover:text-white transition-colors cursor-pointer"
                >
                  Complete Archive &rarr;
                </button>
                <button
                  type="button"
                  onClick={() => go({ type: 'lab-gear' })}
                  className="font-semibold text-[#FDA4AF] hover:text-white transition-colors cursor-pointer"
                >
                  Test Bench Hardware &rarr;
                </button>
                <button
                  type="button"
                  onClick={() => go({ type: 'sitemap' })}
                  className="font-semibold text-[#38BDF8] hover:text-white transition-colors cursor-pointer"
                >
                  Publication Sitemap &rarr;
                </button>
                <button
                  type="button"
                  onClick={() => go({ type: 'bookmarks' })}
                  className="font-semibold text-[#FDE68A] hover:text-white transition-colors cursor-pointer"
                >
                  Reading List ({bookmarkCount}) &rarr;
                </button>
              </div>
              <span className="font-mono text-[11px] text-[#94A3B8]">ESC TO DISMISS</span>
            </div>
          </div>
        </div>
      )}

      {/* Mobile Matching Navy Drawer */}
      {mobileOpen && (
        <div
          id="mobile-nav-drawer"
          className="lg:hidden border-t border-white/[0.14] bg-[#0B1730] dark:bg-[#050C1B] max-h-[82vh] overflow-y-auto"
        >
          <div className="px-4 sm:px-6 py-5 space-y-6">
            <div className="flex flex-col divide-y divide-white/[0.10]">
              {[
                { label: 'Latest', view: { type: 'home' } as RouteView, active: isLatestActive, activeColor: 'text-[#FBBF24]', idleColor: 'text-[#FEF3C7]' },
                { label: 'Archive', view: { type: 'archive' } as RouteView, active: isArchiveActive, activeColor: 'text-[#FDBA74]', idleColor: 'text-[#FFEDD5]' },
                { label: 'Series', view: { type: 'series' } as RouteView, active: isSeriesActive, activeColor: 'text-[#C4B5FD]', idleColor: 'text-[#EDE9FE]' },
                { label: 'Test Bench', view: { type: 'lab-gear' } as RouteView, active: isBenchActive, activeColor: 'text-[#FB7185]', idleColor: 'text-[#FFE4E6]' },
                { label: 'Reading List', view: { type: 'bookmarks' } as RouteView, active: route.type === 'bookmarks', activeColor: 'text-[#FBBF24]', idleColor: 'text-[#E2E8F0]' },
                { label: 'Sitemap', view: { type: 'sitemap' } as RouteView, active: route.type === 'sitemap', activeColor: 'text-[#38BDF8]', idleColor: 'text-[#E2E8F0]' },
                { label: 'About', view: { type: 'about' } as RouteView, active: route.type === 'about', activeColor: 'text-[#34D399]', idleColor: 'text-[#E2E8F0]' },
              ].map((item) => (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => go(item.view)}
                  className={`min-h-[44px] py-2.5 text-left text-base font-display font-bold cursor-pointer ${
                    item.active ? item.activeColor : `${item.idleColor} hover:text-white`
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <div>
              <div className="text-[11px] font-mono font-bold uppercase tracking-[0.12em] text-[#FBBF24] mb-2.5">
                Editorial Desks
              </div>
              <div className="grid grid-cols-2 gap-2">
                {DESK_DIRECTORY.map((desk) => (
                  <button
                    key={desk.section}
                    type="button"
                    onClick={() => go({ type: 'section', section: desk.section })}
                    className={`min-h-[44px] px-3.5 py-2.5 rounded-xl border text-left text-xs font-bold transition-colors cursor-pointer ${
                      route.type === 'section' && route.section === desk.section
                        ? `${desk.activeBg} ${desk.accentText} border-current`
                        : `bg-white/[0.04] ${desk.mobileTile}`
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
              className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-[#10B981] hover:bg-[#34D399] text-[#04251B] text-xs font-bold cursor-pointer"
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
