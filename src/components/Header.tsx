import { Bookmark, Search } from 'lucide-react';
import { NavSection, RouteView } from '../types/blog';
import { getSectionTheme } from '../utils/sectionTheme';

interface HeaderProps {
  route: RouteView;
  bookmarkCount: number;
  onNavigate: (route: RouteView) => void;
  onOpenSearch: () => void;
}

export function Header({ route, bookmarkCount, onNavigate, onOpenSearch }: HeaderProps) {
  const navItems: {
    label: string;
    view: RouteView;
    isActive: boolean;
    underlineClass: string;
  }[] = [
    {
      label: 'Latest',
      view: { type: 'home' },
      isActive: route.type === 'home' || route.type === 'article',
      underlineClass: 'bg-[#D91E4E] dark:bg-[#DF748E]',
    },
    ...(['AI Systems', 'Engineering', 'Linux', 'Silicon', 'Security'] as NavSection[]).map(
      (section) => ({
        label: section,
        view: { type: 'section', section } as RouteView,
        isActive: route.type === 'section' && route.section === section,
        underlineClass: getSectionTheme(section).underline,
      })
    ),
    {
      label: 'Archive',
      view: { type: 'archive' },
      isActive:
        route.type === 'archive' ||
        route.type === 'series' ||
        route.type === 'lab-gear' ||
        route.type === 'about' ||
        route.type === 'privacy' ||
        route.type === 'terms',
      underlineClass: 'bg-[#181A20] dark:bg-[#C9D0DC]',
    },
  ];

  return (
    <header className="sticky top-0 z-30 border-b border-black/[0.09] dark:border-white/[0.09] bg-[#FFFFFF]/88 dark:bg-[#13151A]/88 backdrop-blur-xl">
      <div className="max-w-[1160px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        {/* Zone 1: Brand Wordmark */}
        <button
          type="button"
          onClick={() => onNavigate({ type: 'home' })}
          className="inline-flex items-center gap-1 whitespace-nowrap shrink-0 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D91E4E] rounded-md cursor-pointer"
        >
          <span className="font-display text-xl sm:text-[1.45rem] leading-none font-extrabold uppercase tracking-[0.055em] text-[#181A20] dark:text-[#C9D0DC] group-hover:text-[#D91E4E] dark:group-hover:text-[#DF748E] transition-colors duration-150">
            techjournal
          </span>
          <span
            aria-hidden="true"
            className="font-display text-xl sm:text-[1.45rem] leading-none font-extrabold text-[#D91E4E] dark:text-[#DF748E]"
          >
            /
          </span>
        </button>

        {/* Zone 2: Clean single-line editorial sections */}
        <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-5 lg:gap-6">
          {navItems.map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={() => onNavigate(item.view)}
              className={`relative py-1 text-[13px] font-semibold tracking-[-0.01em] whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D91E4E] rounded-sm cursor-pointer ${
                item.isActive
                  ? 'text-[#181A20] dark:text-[#D6DCE8]'
                  : 'text-[#616572] dark:text-[#7D8596] hover:text-[#181A20] dark:hover:text-[#C9D0DC]'
              }`}
            >
              {item.label}
              {item.isActive && (
                <span
                  aria-hidden="true"
                  className="absolute inset-x-0 -bottom-[2px] h-[2px] bg-gradient-to-r from-[#D91E4E] via-[#4F46E5] to-[#0E7490] dark:from-[#DF748E] dark:via-[#8E98E6] dark:to-[#54B4C7]"
                />
              )}
            </button>
          ))}
        </nav>

        {/* Zone 3: Reading List Bookmark button + Search trigger */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate({ type: 'bookmarks' })}
            aria-label="Open saved reading list"
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg border whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D91E4E] cursor-pointer ${
              route.type === 'bookmarks'
                ? 'border-[#D91E4E] dark:border-[#DF748E] bg-[#D91E4E]/[0.08] dark:bg-[#DF748E]/[0.12] text-[#D91E4E] dark:text-[#DF748E]'
                : 'border-black/[0.11] dark:border-white/[0.11] bg-[#F7F7F5]/90 dark:bg-[#191C23]/90 text-[#181A20] dark:text-[#C9D0DC] hover:border-[#D91E4E]/50 dark:hover:border-[#DF748E]/50'
            }`}
          >
            <Bookmark
              className={`w-3.5 h-3.5 ${
                bookmarkCount > 0 || route.type === 'bookmarks'
                  ? 'fill-current text-[#D91E4E] dark:text-[#DF748E]'
                  : 'text-[#616572] dark:text-[#7D8596]'
              }`}
            />
            <span className="hidden sm:inline">Bookmarks</span>
            {bookmarkCount > 0 && (
              <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-[#EEEEEC] dark:bg-[#232732] text-[#181A20] dark:text-[#C9D0DC] tabular-nums">
                {bookmarkCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={onOpenSearch}
            className="inline-flex items-center gap-2 px-3 py-1.5 text-xs font-medium rounded-lg border border-black/[0.11] dark:border-white/[0.11] bg-[#F7F7F5]/90 dark:bg-[#191C23]/90 text-[#181A20] dark:text-[#C9D0DC] hover:border-[#4F46E5]/50 dark:hover:border-[#8E98E6]/50 whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D91E4E] cursor-pointer"
          >
            <Search className="w-3.5 h-3.5 text-[#616572] dark:text-[#7D8596]" />
            <span className="hidden sm:inline">Search</span>
            <kbd className="hidden sm:inline-block font-mono text-[10px] px-1.5 py-0.5 rounded bg-[#EEEEEC] dark:bg-[#232732] border border-black/[0.08] dark:border-white/[0.08] text-[#616572] dark:text-[#98A0B0]">
              ⌘K
            </kbd>
          </button>
        </div>
      </div>

      {/* Compact mobile nav row below md */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden border-t border-black/[0.08] dark:border-white/[0.08] px-4 py-2 flex items-center gap-5 overflow-x-auto"
      >
        {navItems.map((item) => (
          <button
            key={item.label}
            type="button"
            onClick={() => onNavigate(item.view)}
            className={`text-xs font-semibold whitespace-nowrap shrink-0 py-1 cursor-pointer ${
              item.isActive
                ? 'text-[#D91E4E] dark:text-[#DF748E]'
                : 'text-[#616572] dark:text-[#7D8596]'
            }`}
          >
            {item.label}
          </button>
        ))}
      </nav>
    </header>
  );
}
