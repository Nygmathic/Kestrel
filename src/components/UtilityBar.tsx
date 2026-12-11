import { Sun, Moon } from 'lucide-react';
import { RouteView, TopicCategory } from '../types/blog';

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
    <div className="border-b border-[#0F1419]/[0.10] dark:border-[#E6EDF5]/[0.08] bg-[#F4F5F7] dark:bg-[#111620]">
      <div className="max-w-[1160px] mx-auto px-4 sm:px-6 lg:px-8 py-2 flex flex-wrap items-center justify-between gap-3">
        {showTopics ? (
          <div
            role="tablist"
            aria-label="Filter monographs by topic"
            className="flex items-center gap-1 overflow-x-auto"
          >
            {TOPICS.map((topic) => {
              const active = selectedTopic === topic;
              return (
                <button
                  key={topic}
                  role="tab"
                  aria-selected={active}
                  type="button"
                  onClick={() => onSelectTopic(topic)}
                  className={`px-3 py-1 text-xs font-medium rounded-[4px] whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E40AF] dark:focus-visible:ring-[#60A5FA] cursor-pointer ${
                    active
                      ? 'bg-[#FAFAFB] dark:bg-[#0B0E14] text-[#0F1419] dark:text-[#E6EDF5] border border-[#0F1419]/[0.14] dark:border-[#E6EDF5]/[0.14]'
                      : 'text-[#5B6573] dark:text-[#7D899B] hover:text-[#0F1419] dark:hover:text-[#E6EDF5] border border-transparent'
                  }`}
                >
                  {topic}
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
                className={`px-3 py-1 text-xs font-medium rounded-[4px] whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  tab.active
                    ? 'bg-[#FAFAFB] dark:bg-[#0B0E14] text-[#0F1419] dark:text-[#E6EDF5] border border-[#0F1419]/[0.14] dark:border-[#E6EDF5]/[0.14]'
                    : 'text-[#5B6573] dark:text-[#7D899B] hover:text-[#0F1419] dark:hover:text-[#E6EDF5] border border-transparent'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        ) : (
          <div className="flex items-center gap-5 text-xs text-[#5B6573] dark:text-[#7D899B]">
            <button
              type="button"
              onClick={() => onNavigate({ type: 'bookmarks' })}
              className="hover:text-[#0F1419] dark:hover:text-[#E6EDF5] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Reading List
            </button>
            <button
              type="button"
              onClick={() => onNavigate({ type: 'series' })}
              className="hover:text-[#0F1419] dark:hover:text-[#E6EDF5] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Series
            </button>
            <button
              type="button"
              onClick={() => onNavigate({ type: 'lab-gear' })}
              className="hover:text-[#0F1419] dark:hover:text-[#E6EDF5] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Test Bench
            </button>
            <button
              type="button"
              onClick={() => onNavigate({ type: 'about' })}
              className="hover:text-[#0F1419] dark:hover:text-[#E6EDF5] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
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
            className="flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-[#27303A] dark:text-[#B8C3D1] bg-[#FAFAFB] dark:bg-[#0B0E14] border border-[#0F1419]/[0.12] dark:border-[#E6EDF5]/[0.14] rounded-[4px] hover:border-[#0F1419]/30 dark:hover:border-[#E6EDF5]/30 transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E40AF] dark:focus-visible:ring-[#60A5FA] cursor-pointer"
          >
            {theme === 'dark' ? (
              <>
                <Sun className="w-3.5 h-3.5 text-[#7D899B]" />
                <span className="hidden sm:inline">Light</span>
              </>
            ) : (
              <>
                <Moon className="w-3.5 h-3.5 text-[#5B6573]" />
                <span className="hidden sm:inline">Dark</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
