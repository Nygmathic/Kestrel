import { useEffect, useMemo, useRef, useState } from 'react';
import { Search, X } from 'lucide-react';
import { Post } from '../types/blog';
import { computeReadingTimeMinutes, formatDisplayDate } from '../utils/hugoMarkdown';
import { getSectionTheme } from '../utils/sectionTheme';

interface SearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  posts: Post[];
  onSelectArticle: (slug: string) => void;
}

export function SearchModal({ isOpen, onClose, posts, onSelectArticle }: SearchModalProps) {
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return posts.slice(0, 6);
    return posts.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        p.summary.toLowerCase().includes(q) ||
        p.section.toLowerCase().includes(q) ||
        p.tags.some((t) => t.toLowerCase().includes(q)) ||
        p.body.toLowerCase().includes(q)
    );
  }, [query, posts]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Search stories"
      className="fixed inset-0 z-50 flex items-start justify-center pt-16 sm:pt-24 px-4 bg-black/55 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl rounded-2xl border border-black/[0.11] dark:border-white/[0.11] bg-[#F7F7F5] dark:bg-[#191C23] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-black/[0.08] dark:border-white/[0.08]">
          <Search className="w-4 h-4 text-[#616572] dark:text-[#7D8596] shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search local AI, agent sandboxing, verification, bandwidth, security, or tags..."
            className="flex-1 bg-transparent text-sm text-[#181A20] dark:text-[#C9D0DC] placeholder:text-[#778092] focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close search"
            className="p-1 text-[#616572] dark:text-[#7D8596] hover:text-[#181A20] dark:hover:text-[#C9D0DC] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-[420px] overflow-y-auto divide-y divide-black/[0.07] dark:divide-white/[0.07]">
          {results.length === 0 ? (
            <div className="py-12 px-6 text-center text-sm text-[#616572] dark:text-[#7D8596]">
              No stories matched “{query}”.
            </div>
          ) : (
            results.map((post) => (
              <button
                key={post.id}
                type="button"
                onClick={() => {
                  onSelectArticle(post.slug);
                  onClose();
                }}
                className="w-full text-left px-5 py-4 hover:bg-[#EEEEEC] dark:hover:bg-[#1E222B] transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-2 text-xs text-[#616572] dark:text-[#7D8596] tabular-nums mb-1">
                  <span className={`font-mono font-semibold ${getSectionTheme(post.section).text}`}>
                    {post.section}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{formatDisplayDate(post.date)}</span>
                  <span aria-hidden="true">·</span>
                  <span>{computeReadingTimeMinutes(post.body)} min read</span>
                </div>
                <div className="font-display text-base font-bold tracking-[-0.015em] text-[#181A20] dark:text-[#C9D0DC] mb-0.5">
                  {post.title}
                </div>
                <p className="text-xs text-[#616572] dark:text-[#98A0B0] line-clamp-1">
                  {post.summary}
                </p>
              </button>
            ))
          )}
        </div>

        <div className="px-4 py-2.5 border-t border-black/[0.08] dark:border-white/[0.08] bg-[#EEEEEC] dark:bg-[#15181F] flex items-center justify-between text-[11px] font-mono text-[#616572] dark:text-[#7D8596]">
          <span>{posts.length} stories indexed</span>
          <span>ESC to close</span>
        </div>
      </div>
    </div>
  );
}
