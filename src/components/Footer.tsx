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
    <footer className="mt-20 border-t border-[#0F1419]/[0.10] dark:border-[#E6EDF5]/[0.10] bg-[#F4F5F7] dark:bg-[#111620]">
      <div className="max-w-[1160px] mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-5 text-xs text-[#5B6573] dark:text-[#7D899B]">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="font-display text-sm font-bold uppercase tracking-[0.12em] text-[#0F1419] dark:text-[#E6EDF5]">
            techjournal
          </span>
          <span aria-hidden="true">·</span>
          <span>Independent Technical Publication</span>
          <span aria-hidden="true">·</span>
          <a
            href="mailto:info@techjournal.com"
            className="font-mono text-[#0F1419] dark:text-[#E6EDF5] hover:text-[#1E40AF] dark:hover:text-[#60A5FA] transition-colors"
          >
            info@techjournal.com
          </a>
        </div>

        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          <button
            type="button"
            onClick={() => onNavigate({ type: 'section', section: 'AI Systems' })}
            className="hover:text-[#0F1419] dark:hover:text-[#E6EDF5] transition-colors cursor-pointer"
          >
            AI Systems
          </button>
          <button
            type="button"
            onClick={() => onNavigate({ type: 'section', section: 'Engineering' })}
            className="hover:text-[#0F1419] dark:hover:text-[#E6EDF5] transition-colors cursor-pointer"
          >
            Engineering
          </button>
          <button
            type="button"
            onClick={() => onNavigate({ type: 'section', section: 'Linux' })}
            className="hover:text-[#0F1419] dark:hover:text-[#E6EDF5] transition-colors cursor-pointer"
          >
            Linux
          </button>
          <button
            type="button"
            onClick={() => onNavigate({ type: 'section', section: 'Security' })}
            className="hover:text-[#0F1419] dark:hover:text-[#E6EDF5] transition-colors cursor-pointer"
          >
            Security
          </button>
          <button
            type="button"
            onClick={() => onNavigate({ type: 'bookmarks' })}
            className="hover:text-[#0F1419] dark:hover:text-[#E6EDF5] transition-colors cursor-pointer"
          >
            Bookmarks
          </button>
          <button
            type="button"
            onClick={() => onNavigate({ type: 'about' })}
            className="hover:text-[#0F1419] dark:hover:text-[#E6EDF5] transition-colors cursor-pointer"
          >
            About
          </button>
          <button
            type="button"
            onClick={() => onNavigate({ type: 'privacy' })}
            className="hover:text-[#0F1419] dark:hover:text-[#E6EDF5] transition-colors cursor-pointer"
          >
            Privacy Policy
          </button>
          <button
            type="button"
            onClick={() => onNavigate({ type: 'terms' })}
            className="hover:text-[#0F1419] dark:hover:text-[#E6EDF5] transition-colors cursor-pointer"
          >
            Terms of Use
          </button>

          {showAuthorTools && (
            <>
              <span aria-hidden="true" className="text-[#0F1419]/20 dark:text-[#E6EDF5]/20">
                |
              </span>
              <button
                type="button"
                onClick={() => onNavigate({ type: 'compose' })}
                className="font-medium text-[#1E40AF] dark:text-[#60A5FA] hover:underline cursor-pointer"
              >
                Write Post
              </button>
              <button
                type="button"
                onClick={onOpenConfig}
                className="hover:text-[#0F1419] dark:hover:text-[#E6EDF5] transition-colors cursor-pointer"
              >
                Run Locally
              </button>
              <button
                type="button"
                onClick={onExitAuthorMode}
                className="hover:text-[#0F1419] dark:hover:text-[#E6EDF5] transition-colors cursor-pointer"
              >
                Consumer View
              </button>
            </>
          )}
        </div>
      </div>
    </footer>
  );
}
