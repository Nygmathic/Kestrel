import { ArrowRight, Bookmark, FileDown, Trash2 } from 'lucide-react';
import { Post } from '../types/blog';
import { computeReadingTimeMinutes, formatDisplayDate } from '../utils/hugoMarkdown';
import { downloadArticlePdf } from '../utils/pdfExport';
import { getSectionTheme } from '../utils/sectionTheme';
import { ResilientImage } from './ResilientImage';

interface BookmarksViewProps {
  posts: Post[];
  bookmarkedSlugs: string[];
  onToggleBookmark: (slug: string) => void;
  onClearBookmarks: () => void;
  onOpenArticle: (slug: string) => void;
  onBrowseAll: () => void;
}

export function BookmarksView({
  posts,
  bookmarkedSlugs,
  onToggleBookmark,
  onClearBookmarks,
  onOpenArticle,
  onBrowseAll,
}: BookmarksViewProps) {
  const savedPosts = bookmarkedSlugs
    .map((slug) => posts.find((p) => p.slug === slug))
    .filter((p): p is Post => Boolean(p));

  const totalMinutes = savedPosts.reduce(
    (sum, post) => sum + computeReadingTimeMinutes(post.body),
    0
  );

  return (
    <div className="space-y-10">
      <header className="pb-8 border-b border-[#0F1419]/[0.14] dark:border-[#E6EDF5]/[0.12] flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-2xl">
          <p className="text-xs font-mono font-semibold uppercase tracking-[0.08em] text-[#1E40AF] dark:text-[#60A5FA] mb-2 tabular-nums">
            Reading Queue · {savedPosts.length} {savedPosts.length === 1 ? 'study' : 'studies'} saved · {totalMinutes} min total
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-[-0.025em] text-[#0F1419] dark:text-[#E6EDF5] mb-3">
            Saved for Later
          </h1>
          <p className="text-base text-[#27303A] dark:text-[#B8C3D1]">
            Your private local reading queue stored directly on this device—open deep dives later or export any saved guide as a PDF for offline reference.
          </p>
        </div>

        {savedPosts.length > 0 && (
          <button
            type="button"
            onClick={onClearBookmarks}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-[4px] border border-[#0F1419]/[0.12] dark:border-[#E6EDF5]/[0.12] bg-[#F4F5F7] dark:bg-[#111620] text-[#5B6573] dark:text-[#7D899B] hover:text-[#1E40AF] dark:hover:text-[#60A5FA] hover:border-[#1E40AF]/50 transition-colors cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Clear Reading List</span>
          </button>
        )}
      </header>

      {savedPosts.length === 0 ? (
        <div className="py-16 px-6 text-center rounded-[4px] border border-[#0F1419]/[0.10] dark:border-[#E6EDF5]/[0.10] bg-[#F4F5F7] dark:bg-[#111620] space-y-4">
          <div className="w-11 h-11 rounded-[4px] mx-auto flex items-center justify-center bg-[#FAFAFB] dark:bg-[#0B0E14] border border-[#0F1419]/[0.10] dark:border-[#E6EDF5]/[0.10] text-[#1E40AF] dark:text-[#60A5FA]">
            <Bookmark className="w-5 h-5" />
          </div>
          <h2 className="font-display text-xl font-semibold text-[#0F1419] dark:text-[#E6EDF5]">
            Your reading list is empty
          </h2>
          <p className="text-sm text-[#27303A] dark:text-[#B8C3D1] max-w-md mx-auto">
            Tap the bookmark button on any monograph or benchmark study to keep an offline queue on this device.
          </p>
          <button
            type="button"
            onClick={onBrowseAll}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold rounded-[4px] bg-[#0F1419] text-[#FAFAFB] hover:bg-[#1E40AF] dark:bg-[#E6EDF5] dark:text-[#0B0E14] dark:hover:bg-[#60A5FA] transition-colors cursor-pointer"
          >
            <span>Browse Research Index</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      ) : (
        <div className="divide-y divide-[#0F1419]/[0.10] dark:divide-[#E6EDF5]/[0.08] border-b border-[#0F1419]/[0.10] dark:border-[#E6EDF5]/[0.08]">
          {savedPosts.map((post) => {
            const color = getSectionTheme(post.section);
            return (
              <article
                key={post.id}
                className="py-6 flex flex-col md:flex-row gap-6 items-start md:items-center justify-between"
              >
                <div className="flex items-start gap-5 flex-1 min-w-0">
                  {post.coverImage && (
                    <button
                      type="button"
                      onClick={() => onOpenArticle(post.slug)}
                      className="hidden sm:block w-32 aspect-[4/3] rounded-[4px] overflow-hidden shrink-0 border border-[#0F1419]/[0.10] dark:border-[#E6EDF5]/[0.10] bg-[#EAECEF] dark:bg-[#111620] cursor-pointer"
                    >
                      <ResilientImage
                        src={post.coverImage}
                        alt={post.coverAlt || post.title}
                        fallbackLabel={post.section}
                        className="w-full h-full object-cover"
                      />
                    </button>
                  )}

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-[#5B6573] dark:text-[#7D899B] tabular-nums mb-2">
                      <span className={`font-semibold uppercase tracking-[0.04em] ${color.text}`}>
                        {post.section}
                      </span>
                      <span aria-hidden="true">/</span>
                      <time dateTime={post.date}>{formatDisplayDate(post.date)}</time>
                      <span aria-hidden="true">/</span>
                      <span>{computeReadingTimeMinutes(post.body)} min read</span>
                    </div>

                    <h2 className="font-display text-lg sm:text-xl font-semibold text-[#0F1419] dark:text-[#E6EDF5] mb-1.5">
                      <button
                        type="button"
                        onClick={() => onOpenArticle(post.slug)}
                        className="text-left hover:text-[#1E40AF] dark:hover:text-[#60A5FA] transition-colors cursor-pointer"
                      >
                        {post.title}
                      </button>
                    </h2>

                    <p className="text-sm leading-relaxed text-[#27303A] dark:text-[#B8C3D1] line-clamp-2">
                      {post.summary}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0 w-full md:w-auto justify-end pt-3 md:pt-0 border-t md:border-t-0 border-[#0F1419]/[0.08] dark:border-[#E6EDF5]/[0.08]">
                  <button
                    type="button"
                    onClick={() => downloadArticlePdf(post)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-[4px] border border-[#0F1419]/[0.12] dark:border-[#E6EDF5]/[0.12] bg-[#F4F5F7] dark:bg-[#111620] text-[#0F1419] dark:text-[#E6EDF5] hover:border-[#0F1419]/35 dark:hover:border-[#E6EDF5]/35 transition-colors cursor-pointer"
                  >
                    <FileDown className="w-3.5 h-3.5" />
                    <span>PDF</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onToggleBookmark(post.slug)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-[4px] border border-[#0F1419]/[0.12] dark:border-[#E6EDF5]/[0.12] bg-[#F4F5F7] dark:bg-[#111620] text-[#5B6573] dark:text-[#7D899B] hover:text-[#1E40AF] dark:hover:text-[#60A5FA] transition-colors cursor-pointer"
                  >
                    <Bookmark className="w-3.5 h-3.5 fill-current text-[#1E40AF] dark:text-[#60A5FA]" />
                    <span>Remove</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onOpenArticle(post.slug)}
                    className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold rounded-[4px] bg-[#0F1419] text-[#FAFAFB] hover:bg-[#1E40AF] dark:bg-[#E6EDF5] dark:text-[#0B0E14] dark:hover:bg-[#60A5FA] transition-colors cursor-pointer"
                  >
                    <span>Read</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
