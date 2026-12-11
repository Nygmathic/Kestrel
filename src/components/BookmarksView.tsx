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
      <header className="pb-8 border-b border-black/[0.11] dark:border-white/[0.09] flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-2xl">
          <p className="text-xs font-mono font-semibold text-[#D91E4E] dark:text-[#DF748E] mb-2 tabular-nums">
            Reading List · {savedPosts.length} {savedPosts.length === 1 ? 'article' : 'articles'} saved · {totalMinutes} min total
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-[-0.03em] text-[#181A20] dark:text-[#C9D0DC] mb-3">
            Saved for Later
          </h1>
          <p className="text-base text-[#494D58] dark:text-[#AAB2C2]">
            Your private local reading queue stored directly on this device—open deep dives later or export any saved guide as a PDF for offline reference.
          </p>
        </div>

        {savedPosts.length > 0 && (
          <button
            type="button"
            onClick={onClearBookmarks}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-xl border border-black/[0.1] dark:border-white/[0.1] bg-[#F7F7F5] dark:bg-[#191C23] text-[#616572] dark:text-[#98A0B0] hover:text-red-700 dark:hover:text-red-400 hover:border-red-500/40 transition-colors cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Clear Reading List</span>
          </button>
        )}
      </header>

      {savedPosts.length === 0 ? (
        <div className="py-16 px-6 text-center rounded-2xl border border-black/[0.09] dark:border-white/[0.08] bg-[#F7F7F5] dark:bg-[#191C23] space-y-4">
          <div className="w-11 h-11 rounded-2xl mx-auto flex items-center justify-center bg-[#EEEEEC] dark:bg-[#232732] border border-black/[0.08] dark:border-white/[0.08] text-[#D91E4E] dark:text-[#DF748E]">
            <Bookmark className="w-5 h-5" />
          </div>
          <h2 className="font-display text-xl font-bold text-[#181A20] dark:text-[#C9D0DC]">
            Your reading list is empty
          </h2>
          <p className="text-sm text-[#494D58] dark:text-[#AAB2C2] max-w-md mx-auto">
            Tap the bookmark button on any dispatch or article page to save engineering playbooks and field guides for later reading.
          </p>
          <button
            type="button"
            onClick={onBrowseAll}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold rounded-xl bg-[#181A20] text-[#FFFFFF] hover:bg-[#D91E4E] dark:bg-[#232734] dark:text-[#E2E8F2] dark:border dark:border-[#8E98E6]/35 dark:hover:border-[#DF748E] dark:hover:text-[#DF748E] transition-colors cursor-pointer"
          >
            <span>Explore Latest Guides</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {savedPosts.map((post) => {
            const color = getSectionTheme(post.section);
            return (
              <article
                key={post.id}
                className="p-5 sm:p-6 rounded-2xl border border-black/[0.1] dark:border-white/[0.09] bg-[#F7F7F5]/95 dark:bg-[#191C23]/95 flex flex-col md:flex-row gap-6 items-start md:items-center justify-between"
              >
                <div className="flex items-start gap-5 flex-1 min-w-0">
                  {post.coverImage && (
                    <button
                      type="button"
                      onClick={() => onOpenArticle(post.slug)}
                      className="hidden sm:block w-32 aspect-[4/3] rounded-xl overflow-hidden shrink-0 border border-black/[0.08] dark:border-white/[0.08] bg-[#EEEEEC] dark:bg-[#13151A] cursor-pointer"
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
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#616572] dark:text-[#7D8596] tabular-nums mb-2">
                      <span className={`font-mono font-semibold uppercase tracking-[0.05em] ${color.text}`}>
                        {post.section}
                      </span>
                      <span aria-hidden="true">/</span>
                      <time dateTime={post.date}>{formatDisplayDate(post.date)}</time>
                      <span aria-hidden="true">/</span>
                      <span>{computeReadingTimeMinutes(post.body)} min read</span>
                    </div>

                    <h2 className="font-display text-lg sm:text-xl font-bold tracking-[-0.02em] text-[#181A20] dark:text-[#C9D0DC] mb-1.5">
                      <button
                        type="button"
                        onClick={() => onOpenArticle(post.slug)}
                        className="text-left hover:text-[#D91E4E] dark:hover:text-[#DF748E] transition-colors cursor-pointer"
                      >
                        {post.title}
                      </button>
                    </h2>

                    <p className="text-sm leading-relaxed text-[#494D58] dark:text-[#AAB2C2] line-clamp-2">
                      {post.summary}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0 w-full md:w-auto justify-end pt-3 md:pt-0 border-t md:border-t-0 border-black/[0.07] dark:border-white/[0.07]">
                  <button
                    type="button"
                    onClick={() => downloadArticlePdf(post)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-black/[0.1] dark:border-white/[0.1] bg-[#EEEEEC] dark:bg-[#232732] text-[#181A20] dark:text-[#C9D0DC] hover:border-[#4F46E5]/50 dark:hover:border-[#8E98E6]/50 transition-colors cursor-pointer"
                  >
                    <FileDown className="w-3.5 h-3.5" />
                    <span>PDF</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onToggleBookmark(post.slug)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-black/[0.1] dark:border-white/[0.1] bg-[#EEEEEC] dark:bg-[#232732] text-[#616572] dark:text-[#98A0B0] hover:text-[#D91E4E] dark:hover:text-[#DF748E] transition-colors cursor-pointer"
                  >
                    <Bookmark className="w-3.5 h-3.5 fill-current text-[#D91E4E] dark:text-[#DF748E]" />
                    <span>Remove</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onOpenArticle(post.slug)}
                    className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold rounded-lg bg-[#181A20] text-[#FFFFFF] hover:bg-[#D91E4E] dark:bg-[#232734] dark:text-[#E2E8F2] dark:border dark:border-[#8E98E6]/35 dark:hover:border-[#DF748E] transition-colors cursor-pointer"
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
