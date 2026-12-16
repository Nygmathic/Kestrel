import { useEffect, useMemo, useRef, useState } from 'react';
import { Search, X } from 'lucide-react';
import { Post } from '../types/blog';
import { getEffectiveGrowthStage, getGrowthStageMeta, getLastTendedDate } from '../utils/gardenGraph';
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
      setTimeout(() => inputRef.current?.focus({ preventScroll: true }), 20);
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
      aria-label="Search research studies"
      className="fixed inset-0 z-50 flex items-start justify-center pt-16 sm:pt-24 px-4 bg-[#030914]/65 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl rounded-2xl border border-black/[0.16] dark:border-white/[0.18] bg-white dark:bg-[#0D1B33] shadow-[0_24px_70px_rgba(3,9,20,0.45)] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 px-5 py-4 border-b border-black/[0.10] dark:border-white/[0.12]">
          <Search className="w-4 h-4 text-[#5C5E66] dark:text-[#8E9099] shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search local AI, agent sandboxing, verification, bandwidth, security, or tags..."
            className="flex-1 bg-transparent text-sm text-[#0A0A0C] dark:text-[#F5F5F7] placeholder:text-[#8E9099] focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close search"
            className="p-1.5 rounded-lg text-[#5C5E66] dark:text-[#8E9099] hover:text-[#0A0A0C] hover:bg-[#F4F4F6] dark:hover:text-[#F5F5F7] dark:hover:bg-[#132645] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-[420px] overflow-y-auto divide-y divide-black/[0.08] dark:divide-white/[0.10]">
          {results.length === 0 ? (
            <div className="py-12 px-6 text-center text-sm text-[#5C5E66] dark:text-[#8E9099]">
              No studies matched “{query}”.
            </div>
          ) : (
            results.map((post) => {
              const stageMeta = getGrowthStageMeta(getEffectiveGrowthStage(post));
              const updatedDate = getLastTendedDate(post);
              return (
                <button
                  key={post.id}
                  type="button"
                  onClick={() => {
                    onSelectArticle(post.slug);
                    onClose();
                  }}
                  className="w-full text-left px-5 py-4 hover:bg-[#F4F4F6] dark:hover:bg-[#132645] transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-2 text-xs font-mono text-[#5C5E66] dark:text-[#8E9099] tabular-nums mb-1">
                    <span
                      title={stageMeta.description}
                      aria-label={stageMeta.description}
                      className={`inline-block w-3.5 h-[3px] shrink-0 ${stageMeta.barClass}`}
                    />
                    <span className={`font-semibold uppercase tracking-[0.06em] ${getSectionTheme(post.section).text}`}>
                      {post.section}
                    </span>
                    <span aria-hidden="true">/</span>
                    <span>Updated {formatDisplayDate(updatedDate)}</span>
                    <span aria-hidden="true">/</span>
                    <span>{computeReadingTimeMinutes(post.body)} min read</span>
                  </div>
                  <div className="font-display text-base font-semibold text-[#0A0A0C] dark:text-[#F5F5F7] mb-0.5">
                    {post.title}
                  </div>
                  <p className="font-serif text-[13px] text-[#5C5E66] dark:text-[#9CA3AF] line-clamp-1">
                    {post.summary}
                  </p>
                </button>
              );
            })
          )}
        </div>

        <div className="px-5 py-3 border-t border-black/[0.10] dark:border-white/[0.14] bg-[#F4F4F6] dark:bg-[#071122] flex items-center justify-between text-[11px] font-mono text-[#5C5E66] dark:text-[#93A6C6]">
          <span>{posts.length} entries indexed</span>
          <span>ESC to close</span>
        </div>
      </div>
    </div>
  );
}
