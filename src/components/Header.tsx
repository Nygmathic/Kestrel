import { Bookmark, Search } from 'lucide-react';
import { NavSection, RouteView } from '../types/blog';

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
  }[] = [
    {
      label: 'Index',
      view: { type: 'home' },
      isActive: route.type === 'home' || route.type === 'article',
    },
    ...(['AI Systems', 'Engineering', 'Linux', 'Silicon', 'Security'] as NavSection[]).map(
      (section) => ({
        label: section,
        view: { type: 'section', section } as RouteView,
        isActive: route.type === 'section' && route.section === section,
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
    },
  ];

  return (
    <header className="sticky top-0 z-30 border-b border-[#0F1419]/[0.10] dark:border-[#E6EDF5]/[0.10] bg-[#FAFAFB]/95 dark:bg-[#0B0E14]/95 backdrop-blur-md">
      <div className="max-w-[1160px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Architectural Engineering Wordmark */}
        <button
          type="button"
          onClick={() => onNavigate({ type: 'home' })}
          className="inline-flex items-baseline gap-0.5 whitespace-nowrap shrink-0 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E40AF] dark:focus-visible:ring-[#60A5FA] rounded-[4px] cursor-pointer"
        >
          <span className="font-display text-xl sm:text-[1.45rem] leading-none font-bold uppercase tracking-[0.11em] text-[#0F1419] dark:text-[#E6EDF5] group-hover:text-[#1E40AF] dark:group-hover:text-[#60A5FA] transition-colors duration-150">
            techjournal
          </span>
          <span
            aria-hidden="true"
            className="font-display text-xl sm:text-[1.45rem] leading-none font-bold text-[#1E40AF] dark:text-[#60A5FA]"
          >
            /
          </span>
        </button>

        {/* Zone 2: Clean single-line engineering domains */}
        <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-6">
          {navItems.map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={() => onNavigate(item.view)}
              className={`relative py-1.5 text-[13px] font-medium tracking-[-0.005em] whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E40AF] dark:focus-visible:ring-[#60A5FA] rounded-[2px] cursor-pointer ${
                item.isActive
                  ? 'text-[#0F1419] dark:text-[#E6EDF5] font-semibold'
                  : 'text-[#5B6573] dark:text-[#7D899B] hover:text-[#0F1419] dark:hover:text-[#E6EDF5]'
              }`}
            >
              {item.label}
              {item.isActive && (
                <span
                  aria-hidden="true"
                  className="absolute inset-x-0 -bottom-[1px] h-[2px] bg-[#1E40AF] dark:bg-[#60A5FA]"
                />
              )}
            </button>
          ))}
        </nav>

        {/* Zone 3: Reading Queue + Search */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate({ type: 'bookmarks' })}
            aria-label="Open saved reading list"
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-[4px] border whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E40AF] dark:focus-visible:ring-[#60A5FA] cursor-pointer ${
              route.type === 'bookmarks'
                ? 'border-[#1E40AF] dark:border-[#60A5FA] bg-[#F4F5F7] dark:bg-[#111620] text-[#1E40AF] dark:text-[#60A5FA]'
                : 'border-[#0F1419]/[0.12] dark:border-[#E6EDF5]/[0.12] bg-transparent text-[#27303A] dark:text-[#B8C3D1] hover:border-[#0F1419]/30 dark:hover:border-[#E6EDF5]/30'
            }`}
          >
            <Bookmark
              className={`w-3.5 h-3.5 ${
                bookmarkCount > 0 || route.type === 'bookmarks'
                  ? 'fill-current text-[#1E40AF] dark:text-[#60A5FA]'
                  : 'text-[#5B6573] dark:text-[#7D899B]'
              }`}
            />
            <span className="hidden sm:inline">Bookmarks</span>
            {bookmarkCount > 0 && (
              <span className="font-mono text-[11px] text-[#5B6573] dark:text-[#7D899B] tabular-nums">
                ({bookmarkCount})
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={onOpenSearch}
            className="inline-flex items-center gap-2 px-3 py-1.5 text-xs font-medium rounded-[4px] border border-[#0F1419]/[0.12] dark:border-[#E6EDF5]/[0.12] bg-[#F4F5F7] dark:bg-[#111620] text-[#0F1419] dark:text-[#E6EDF5] hover:border-[#0F1419]/30 dark:hover:border-[#E6EDF5]/30 whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E40AF] dark:focus-visible:ring-[#60A5FA] cursor-pointer"
          >
            <Search className="w-3.5 h-3.5 text-[#5B6573] dark:text-[#7D899B]" />
            <span className="hidden sm:inline">Search</span>
            <kbd className="hidden sm:inline-block font-mono text-[10px] text-[#5B6573] dark:text-[#7D899B]">
              ⌘K
            </kbd>
          </button>
        </div>
      </div>

      {/* Compact mobile nav row below md */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden border-t border-[#0F1419]/[0.08] dark:border-[#E6EDF5]/[0.08] px-4 py-2 flex items-center gap-5 overflow-x-auto"
      >
        {navItems.map((item) => (
          <button
            key={item.label}
            type="button"
            onClick={() => onNavigate(item.view)}
            className={`text-xs font-medium whitespace-nowrap shrink-0 py-1 cursor-pointer ${
              item.isActive
                ? 'text-[#1E40AF] dark:text-[#60A5FA] font-semibold'
                : 'text-[#5B6573] dark:text-[#7D899B]'
            }`}
          >
            {item.label}
          </button>
        ))}
      </nav>
    </header>
  );
}
