import { ArrowRight, Bookmark, FileDown, Trash2 } from 'lucide-react';
import { Post } from '../types/blog';
import { getEffectiveGrowthStage, getGrowthStageMeta, getLastTendedDate } from '../utils/gardenGraph';
import { computeReadingTimeMinutes, formatDisplayDate } from '../utils/hugoMarkdown';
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
    <div className="space-y-12">
      <header className="pb-10 border-b border-black/[0.12] dark:border-white/[0.14] flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-2xl">
          <p className="text-xs font-mono font-semibold uppercase tracking-[0.12em] text-[#0052FF] dark:text-[#3B82F6] mb-2.5 tabular-nums">
            Reading Queue · {savedPosts.length} {savedPosts.length === 1 ? 'study' : 'studies'} saved · {totalMinutes} min total
          </p>
          <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-[-0.04em] text-[#0A0A0C] dark:text-[#F5F5F7] mb-3.5">
            Saved for Later
          </h1>
          <p className="text-base sm:text-[17px] text-[#2C2D33] dark:text-[#D4D4D8]">
            Your private local reading queue stored directly on this device—open deep dives later or export any saved guide as a PDF for offline reference.
          </p>
        </div>

        {savedPosts.length > 0 && (
          <button
            type="button"
            onClick={onClearBookmarks}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-xl border border-[#E12D1B]/25 bg-[#FFF5F4] text-[#C82313] hover:bg-[#FFE8E6] hover:border-[#E12D1B]/50 dark:border-[#FF5A47]/30 dark:bg-[#0D1B33] dark:text-[#FF8A7A] dark:hover:bg-[#E12D1B]/20 dark:hover:text-[#FCA5A5] transition-colors cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Clear List</span>
          </button>
        )}
      </header>

      {savedPosts.length === 0 ? (
        <div className="py-20 px-6 text-center rounded-2xl border border-black/[0.12] dark:border-white/[0.16] bg-[#F4F4F6] dark:bg-[#0D1B33] space-y-4">
          <div className="w-12 h-12 rounded-xl border border-black/[0.12] dark:border-white/[0.16] mx-auto flex items-center justify-center bg-white dark:bg-[#071122] text-[#0052FF] dark:text-[#3B82F6]">
            <Bookmark className="w-5 h-5" />
          </div>
          <h2 className="font-display text-xl font-semibold text-[#0A0A0C] dark:text-[#F5F5F7]">
            Your reading list is empty
          </h2>
          <p className="text-sm text-[#2C2D33] dark:text-[#D4D4D8] max-w-md mx-auto">
            Tap the bookmark button on any study or benchmark report to keep an offline queue on this device.
          </p>
          <button
            type="button"
            onClick={onBrowseAll}
            className="inline-flex items-center gap-2 px-6 py-2.5 text-xs font-semibold rounded-xl bg-[#0052FF] hover:bg-[#0041CC] text-white dark:bg-[#3B82F6] dark:hover:bg-[#2563EB] dark:text-white transition-colors cursor-pointer"
          >
            <span>Browse Research Index</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      ) : (
        <div className="divide-y divide-black/[0.10] dark:divide-white/[0.12] border-b border-black/[0.10] dark:border-white/[0.12]">
          {savedPosts.map((post) => {
            const color = getSectionTheme(post.section);
            const stageMeta = getGrowthStageMeta(getEffectiveGrowthStage(post));
            const updatedDate = getLastTendedDate(post);
            return (
              <article
                key={post.id}
                className="py-7 flex flex-col md:flex-row gap-6 items-start md:items-center justify-between"
              >
                <div className="flex items-start gap-6 flex-1 min-w-0">
                  {post.coverImage && (
                    <button
                      type="button"
                      onClick={() => onOpenArticle(post.slug)}
                      className="hidden sm:block w-36 aspect-[16/10] rounded-[3px] border border-black/[0.12] dark:border-white/[0.16] overflow-hidden shrink-0 bg-[#F4F4F6] dark:bg-[#0D1B33] cursor-pointer"
                    >
                      <ResilientImage
                        src={post.coverImage}
                        alt={post.coverAlt || post.title}
                        variant="thumb"
                        fallbackLabel={post.section}
                        className="w-full h-full object-cover"
                      />
                    </button>
                  )}

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-[#5C5E66] dark:text-[#8E9099] tabular-nums mb-2">
                      <span
                        title={stageMeta.description}
                        aria-label={stageMeta.description}
                        className={`inline-block w-4 h-[3px] shrink-0 ${stageMeta.barClass}`}
                      />
                      <span className={`font-semibold uppercase tracking-[0.06em] ${color.text}`}>
                        {post.section}
                      </span>
                      <span aria-hidden="true">/</span>
                      <time dateTime={updatedDate}>Updated {formatDisplayDate(updatedDate)}</time>
                      <span aria-hidden="true">/</span>
                      <span>{computeReadingTimeMinutes(post.body)} min read</span>
                    </div>

                    <h2 className="font-display text-lg sm:text-xl font-semibold text-[#0A0A0C] dark:text-[#F5F5F7] mb-1.5">
                      <button
                        type="button"
                        onClick={() => onOpenArticle(post.slug)}
                        className="text-left hover:text-[#0052FF] dark:hover:text-[#3B82F6] transition-colors cursor-pointer"
                      >
                        {post.title}
                      </button>
                    </h2>

                    <p className="font-serif text-[14.5px] leading-[1.58] text-[#2C2D33] dark:text-[#D4D4D8] line-clamp-2">
                      {post.summary}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 shrink-0 w-full md:w-auto justify-end pt-3 md:pt-0 border-t md:border-t-0 border-black/[0.08] dark:border-white/[0.10]">
                  <button
                    type="button"
                    onClick={() => {
                      void import('../utils/pdfExport').then(({ downloadArticlePdf }) =>
                        downloadArticlePdf(post)
                      );
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium rounded-xl border border-[#0052FF]/25 bg-[#F4F7FF] text-[#0041CC] hover:bg-[#E6EEFF] hover:border-[#0052FF]/50 dark:border-white/[0.16] dark:bg-[#0D1B33] dark:text-[#D4DFEE] dark:hover:bg-[#132645] dark:hover:text-white dark:hover:border-[#3B82F6] transition-colors cursor-pointer"
                  >
                    <FileDown className="w-3.5 h-3.5" />
                    <span>PDF</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onToggleBookmark(post.slug)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium rounded-xl border border-[#E12D1B]/25 bg-[#FFF5F4] text-[#C82313] hover:bg-[#FFE8E6] hover:border-[#E12D1B]/50 dark:border-[#FF5A47]/30 dark:bg-[#0D1B33] dark:text-[#FF8A7A] dark:hover:bg-[#E12D1B]/20 dark:hover:text-[#FCA5A5] transition-colors cursor-pointer"
                  >
                    <Bookmark className="w-3.5 h-3.5 fill-current text-[#E12D1B] dark:text-[#FF8A7A]" />
                    <span>Remove</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onOpenArticle(post.slug)}
                    className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold rounded-xl bg-[#0052FF] hover:bg-[#0041CC] text-white dark:bg-[#3B82F6] dark:hover:bg-[#2563EB] dark:text-white transition-colors cursor-pointer"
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
