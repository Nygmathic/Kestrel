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
      aria-label="Search research monographs"
      className="fixed inset-0 z-50 flex items-start justify-center pt-16 sm:pt-24 px-4 bg-[#0B0E14]/60 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl rounded-[4px] border border-[#0F1419]/[0.14] dark:border-[#E6EDF5]/[0.14] bg-[#FAFAFB] dark:bg-[#111620] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-[#0F1419]/[0.10] dark:border-[#E6EDF5]/[0.10]">
          <Search className="w-4 h-4 text-[#5B6573] dark:text-[#7D899B] shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search local AI, agent sandboxing, verification, bandwidth, security, or tags..."
            className="flex-1 bg-transparent text-sm text-[#0F1419] dark:text-[#E6EDF5] placeholder:text-[#7D899B] focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close search"
            className="p-1 text-[#5B6573] dark:text-[#7D899B] hover:text-[#0F1419] dark:hover:text-[#E6EDF5] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-[420px] overflow-y-auto divide-y divide-[#0F1419]/[0.08] dark:divide-[#E6EDF5]/[0.08]">
          {results.length === 0 ? (
            <div className="py-12 px-6 text-center text-sm text-[#5B6573] dark:text-[#7D899B]">
              No studies matched “{query}”.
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
                className="w-full text-left px-5 py-4 hover:bg-[#F4F5F7] dark:hover:bg-[#181F2C] transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-2 text-xs text-[#5B6573] dark:text-[#7D899B] tabular-nums mb-1">
                  <span className={`font-mono font-semibold uppercase tracking-[0.04em] ${getSectionTheme(post.section).text}`}>
                    {post.section}
                  </span>
                  <span aria-hidden="true">/</span>
                  <span>{formatDisplayDate(post.date)}</span>
                  <span aria-hidden="true">/</span>
                  <span>{computeReadingTimeMinutes(post.body)} min read</span>
                </div>
                <div className="font-display text-base font-semibold text-[#0F1419] dark:text-[#E6EDF5] mb-0.5">
                  {post.title}
                </div>
                <p className="text-xs text-[#5B6573] dark:text-[#7D899B] line-clamp-1">
                  {post.summary}
                </p>
              </button>
            ))
          )}
        </div>

        <div className="px-4 py-2.5 border-t border-[#0F1419]/[0.10] dark:border-[#E6EDF5]/[0.08] bg-[#F4F5F7] dark:bg-[#0B0E14] flex items-center justify-between text-[11px] font-mono text-[#5B6573] dark:text-[#7D899B]">
          <span>{posts.length} entries indexed</span>
          <span>ESC to close</span>
        </div>
      </div>
    </div>
  );
}
