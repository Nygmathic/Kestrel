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
    <footer className="mt-20 border-t border-black/[0.11] dark:border-white/[0.09] bg-[#EEEEEC] dark:bg-[#171A21]">
      <div className="max-w-[1160px] mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-5 text-xs text-[#616572] dark:text-[#778092]">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-display text-sm font-extrabold uppercase tracking-[0.06em] text-[#181A20] dark:text-[#C9D0DC]">
            techjournal
          </span>
          <span aria-hidden="true" className="text-sm text-[#D91E4E] dark:text-[#DF748E] font-extrabold">
            /
          </span>
          <span>Independent Technical Publication</span>
          <span aria-hidden="true">·</span>
          <a
            href="mailto:info@techjournal.com"
            className="font-mono text-[#181A20] dark:text-[#C9D0DC] hover:text-[#D91E4E] dark:hover:text-[#DF748E] transition-colors"
          >
            info@techjournal.com
          </a>
        </div>

        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          <button
            type="button"
            onClick={() => onNavigate({ type: 'section', section: 'AI Systems' })}
            className="hover:text-[#D91E4E] dark:hover:text-[#DF748E] transition-colors cursor-pointer"
          >
            AI Systems
          </button>
          <button
            type="button"
            onClick={() => onNavigate({ type: 'section', section: 'Engineering' })}
            className="hover:text-[#4F46E5] dark:hover:text-[#8E98E6] transition-colors cursor-pointer"
          >
            Engineering
          </button>
          <button
            type="button"
            onClick={() => onNavigate({ type: 'section', section: 'Linux' })}
            className="hover:text-[#0D8A5F] dark:hover:text-[#55B890] transition-colors cursor-pointer"
          >
            Linux
          </button>
          <button
            type="button"
            onClick={() => onNavigate({ type: 'section', section: 'Security' })}
            className="hover:text-[#0E7490] dark:hover:text-[#54B4C7] transition-colors cursor-pointer"
          >
            Security
          </button>
          <button
            type="button"
            onClick={() => onNavigate({ type: 'bookmarks' })}
            className="hover:text-[#181A20] dark:hover:text-[#C9D0DC] transition-colors cursor-pointer"
          >
            Bookmarks
          </button>
          <button
            type="button"
            onClick={() => onNavigate({ type: 'about' })}
            className="hover:text-[#181A20] dark:hover:text-[#C9D0DC] transition-colors cursor-pointer"
          >
            About
          </button>
          <button
            type="button"
            onClick={() => onNavigate({ type: 'privacy' })}
            className="hover:text-[#181A20] dark:hover:text-[#C9D0DC] transition-colors cursor-pointer"
          >
            Privacy Policy
          </button>
          <button
            type="button"
            onClick={() => onNavigate({ type: 'terms' })}
            className="hover:text-[#181A20] dark:hover:text-[#C9D0DC] transition-colors cursor-pointer"
          >
            Terms of Use
          </button>

          {showAuthorTools && (
            <>
              <span aria-hidden="true" className="text-black/20 dark:text-white/20">
                |
              </span>
              <button
                type="button"
                onClick={() => onNavigate({ type: 'compose' })}
                className="font-medium text-[#D91E4E] dark:text-[#DF748E] hover:underline cursor-pointer"
              >
                Write Post
              </button>
              <button
                type="button"
                onClick={onOpenConfig}
                className="hover:text-[#0D8A5F] dark:hover:text-[#55B890] transition-colors cursor-pointer"
              >
                Run Locally
              </button>
              <button
                type="button"
                onClick={onExitAuthorMode}
                className="hover:text-[#181A20] dark:hover:text-[#C9D0DC] transition-colors cursor-pointer"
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
