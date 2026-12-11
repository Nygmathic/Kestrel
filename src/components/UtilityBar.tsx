import { Sun, Moon } from 'lucide-react';
import { RouteView, TopicCategory } from '../types/blog';
import { getSectionTheme } from '../utils/sectionTheme';

export type TopicFilter = 'All' | TopicCategory;

interface UtilityBarProps {
  route: RouteView;
  selectedTopic: TopicFilter;
  onSelectTopic: (topic: TopicFilter) => void;
  onNavigate: (route: RouteView) => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
}

const TOPICS: TopicFilter[] = [
  'All',
  'AI Systems',
  'Engineering',
  'Linux',
  'Silicon',
  'Security',
  'Workflows',
];

export function UtilityBar({
  route,
  selectedTopic,
  onSelectTopic,
  onNavigate,
  theme,
  onToggleTheme,
}: UtilityBarProps) {
  const showTopics = route.type === 'home';
  const showArchiveSubnav =
    route.type === 'archive' ||
    route.type === 'series' ||
    route.type === 'lab-gear' ||
    route.type === 'bookmarks' ||
    route.type === 'about' ||
    route.type === 'privacy' ||
    route.type === 'terms';

  return (
    <div className="border-b border-black/[0.09] dark:border-white/[0.08] bg-[#EEEEEC] dark:bg-[#191C23]">
      <div className="max-w-[1160px] mx-auto px-4 sm:px-6 lg:px-8 py-2 flex flex-wrap items-center justify-between gap-3">
        {showTopics ? (
          <div
            role="tablist"
            aria-label="Filter articles by topic"
            className="flex items-center gap-1 overflow-x-auto"
          >
            {TOPICS.map((topic) => {
              const active = selectedTopic === topic;
              const color = topic !== 'All' ? getSectionTheme(topic) : null;
              return (
                <button
                  key={topic}
                  role="tab"
                  aria-selected={active}
                  type="button"
                  onClick={() => onSelectTopic(topic)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1 text-xs font-medium rounded-lg whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D91E4E] cursor-pointer ${
                    active
                      ? 'bg-[#F7F7F5] dark:bg-[#232732] text-[#181A20] dark:text-[#C9D0DC] border border-black/[0.11] dark:border-white/[0.12]'
                      : 'text-[#616572] dark:text-[#7D8596] hover:text-[#181A20] dark:hover:text-[#C9D0DC] border border-transparent'
                  }`}
                >
                  {color && (
                    <span
                      aria-hidden="true"
                      className={`w-1.5 h-1.5 rounded-full ${color.dot}`}
                    />
                  )}
                  <span>{topic}</span>
                </button>
              );
            })}
          </div>
        ) : showArchiveSubnav ? (
          <div className="flex items-center gap-1 overflow-x-auto">
            {(
              [
                { label: 'Chronological', view: { type: 'archive' } as RouteView, active: route.type === 'archive' },
                { label: 'Reading List', view: { type: 'bookmarks' } as RouteView, active: route.type === 'bookmarks' },
                { label: 'Series', view: { type: 'series' } as RouteView, active: route.type === 'series' },
                { label: 'Test Bench', view: { type: 'lab-gear' } as RouteView, active: route.type === 'lab-gear' },
                { label: 'About', view: { type: 'about' } as RouteView, active: route.type === 'about' },
                { label: 'Privacy', view: { type: 'privacy' } as RouteView, active: route.type === 'privacy' },
                { label: 'Terms', view: { type: 'terms' } as RouteView, active: route.type === 'terms' },
              ]
            ).map((tab) => (
              <button
                key={tab.label}
                type="button"
                onClick={() => onNavigate(tab.view)}
                className={`px-3 py-1 text-xs font-medium rounded-lg whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  tab.active
                    ? 'bg-[#F7F7F5] dark:bg-[#232732] text-[#181A20] dark:text-[#C9D0DC] border border-black/[0.11] dark:border-white/[0.12]'
                    : 'text-[#616572] dark:text-[#7D8596] hover:text-[#181A20] dark:hover:text-[#C9D0DC] border border-transparent'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        ) : (
          <div className="flex items-center gap-4 text-xs text-[#616572] dark:text-[#7D8596]">
            <button
              type="button"
              onClick={() => onNavigate({ type: 'bookmarks' })}
              className="hover:text-[#181A20] dark:hover:text-[#C9D0DC] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Reading List
            </button>
            <button
              type="button"
              onClick={() => onNavigate({ type: 'series' })}
              className="hover:text-[#181A20] dark:hover:text-[#C9D0DC] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Series
            </button>
            <button
              type="button"
              onClick={() => onNavigate({ type: 'lab-gear' })}
              className="hover:text-[#181A20] dark:hover:text-[#C9D0DC] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Test Bench
            </button>
            <button
              type="button"
              onClick={() => onNavigate({ type: 'about' })}
              className="hover:text-[#181A20] dark:hover:text-[#C9D0DC] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              About
            </button>
          </div>
        )}

        <div className="flex items-center gap-2 ml-auto shrink-0">
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            className="flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-[#181A20] dark:text-[#C9D0DC] bg-[#F7F7F5] dark:bg-[#232732] border border-black/[0.11] dark:border-white/[0.1] rounded-lg hover:border-black/25 dark:hover:border-white/25 transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D91E4E] cursor-pointer"
          >
            {theme === 'dark' ? (
              <>
                <Sun className="w-3.5 h-3.5 text-[#D9A24B]" />
                <span className="hidden sm:inline">Light</span>
              </>
            ) : (
              <>
                <Moon className="w-3.5 h-3.5 text-[#4F46E5]" />
                <span className="hidden sm:inline">Dark</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
