import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  Eye,
  FileDown,
  Pencil,
  Trash2,
} from 'lucide-react';
import { AUTHOR_PROFILE } from '../data/posts';
import { Post } from '../types/blog';
import { computeReadingTimeMinutes, formatDisplayDate } from '../utils/hugoMarkdown';
import { downloadArticlePdf } from '../utils/pdfExport';
import { getSectionTheme } from '../utils/sectionTheme';
import { MarkdownRenderer } from './MarkdownRenderer';
import { ResilientImage } from './ResilientImage';

interface ArticleViewProps {
  post: Post;
  allPosts: Post[];
  focusMode: boolean;
  authorMode?: boolean;
  isBookmarked: boolean;
  onToggleBookmark: (slug: string) => void;
  onToggleFocusMode: () => void;
  onBack: () => void;
  onOpenArticle: (slug: string) => void;
  onEditPost: (slug: string) => void;
  onDeletePost: (id: string) => void;
}

export function ArticleView({
  post,
  allPosts,
  focusMode,
  authorMode = false,
  isBookmarked,
  onToggleBookmark,
  onToggleFocusMode,
  onBack,
  onOpenArticle,
  onEditPost,
  onDeletePost,
}: ArticleViewProps) {
  const [scrollProgress, setScrollProgress] = useState(0);

  const readMinutes = useMemo(() => computeReadingTimeMinutes(post.body), [post.body]);
  const sectionColor = getSectionTheme(post.section);

  const currentIdx = allPosts.findIndex((p) => p.slug === post.slug);
  const prevPost = currentIdx > 0 ? allPosts[currentIdx - 1] : null;
  const nextPost = currentIdx >= 0 && currentIdx < allPosts.length - 1 ? allPosts[currentIdx + 1] : null;

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [post.slug]);

  useEffect(() => {
    const handleScroll = () => {
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      if (docHeight <= 0) {
        setScrollProgress(0);
        return;
      }
      const ratio = Math.min(100, Math.max(0, (window.scrollY / docHeight) * 100));
      setScrollProgress(ratio);
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <article className="relative max-w-[580px] mx-auto">
      <div
        aria-hidden="true"
        className="fixed top-0 left-0 right-0 h-[2px] z-40 bg-transparent pointer-events-none"
      >
        <div
          className="h-full bg-[#D91E4E] dark:bg-[#DF748E] transition-[width] duration-100"
          style={{ width: `${scrollProgress}%` }}
        />
      </div>

      {/* Quiet Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-10">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-xs font-medium text-[#616572] dark:text-[#7D8596] hover:text-[#181A20] dark:hover:text-[#C9D0DC] transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>All Stories</span>
        </button>

        <div className="flex flex-wrap items-center gap-2">
          {!focusMode && authorMode && post.isUserCreated && (
            <>
              <button
                type="button"
                onClick={() => onEditPost(post.slug)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg text-[#616572] dark:text-[#98A0B0] hover:text-[#181A20] dark:hover:text-[#C9D0DC] transition-colors cursor-pointer"
              >
                <Pencil className="w-3.5 h-3.5" />
                <span>Edit</span>
              </button>
              <button
                type="button"
                onClick={() => onDeletePost(post.id)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg text-red-700 dark:text-red-400 hover:bg-red-500/10 transition-colors cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete</span>
              </button>
            </>
          )}

          {!focusMode && (
            <>
              <button
                type="button"
                onClick={() => onToggleBookmark(post.slug)}
                aria-pressed={isBookmarked}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                  isBookmarked
                    ? 'border-[#D91E4E]/50 dark:border-[#DF748E]/50 bg-[#D91E4E]/[0.08] dark:bg-[#DF748E]/[0.12] text-[#D91E4E] dark:text-[#DF748E]'
                    : 'border-black/[0.09] dark:border-white/[0.1] text-[#616572] dark:text-[#98A0B0] hover:text-[#181A20] dark:hover:text-[#C9D0DC]'
                }`}
              >
                <Bookmark className={`w-3.5 h-3.5 ${isBookmarked ? 'fill-current' : ''}`} />
                <span>{isBookmarked ? 'Saved' : 'Save'}</span>
              </button>

              <button
                type="button"
                onClick={() => downloadArticlePdf(post)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-black/[0.09] dark:border-white/[0.1] text-[#616572] dark:text-[#98A0B0] hover:text-[#181A20] dark:hover:text-[#C9D0DC] hover:border-[#4F46E5]/50 dark:hover:border-[#8E98E6]/50 transition-colors cursor-pointer"
              >
                <FileDown className="w-3.5 h-3.5" />
                <span>Download PDF</span>
              </button>
            </>
          )}

          <button
            type="button"
            onClick={onToggleFocusMode}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg transition-colors cursor-pointer ${
              focusMode
                ? 'bg-[#D91E4E] text-[#FFFFFF] dark:bg-[#242834] dark:text-[#DF748E] dark:border dark:border-[#DF748E]/40'
                : 'text-[#616572] dark:text-[#98A0B0] hover:text-[#181A20] dark:hover:text-[#C9D0DC]'
            }`}
          >
            <Eye className="w-3.5 h-3.5" />
            <span>{focusMode ? 'Exit Focus' : 'Focus Mode'}</span>
          </button>
        </div>
      </div>

      {/* Article Masthead */}
      <header className="pb-8 border-b border-black/[0.11] dark:border-white/[0.09] mb-10">
        <div className="flex flex-wrap items-center gap-2 text-xs text-[#616572] dark:text-[#7D8596] tabular-nums mb-4">
          <span className={`font-mono font-semibold uppercase tracking-[0.04em] ${sectionColor.text}`}>
            {post.section}
          </span>
          <span aria-hidden="true">/</span>
          <time dateTime={post.date}>{formatDisplayDate(post.date)}</time>
          <span aria-hidden="true">/</span>
          <span>{readMinutes} min read</span>
        </div>

        <h1 className="font-display text-[30px] sm:text-[36px] font-extrabold leading-[1.1] tracking-[-0.028em] text-[#181A20] dark:text-[#CFD6E2] mb-4">
          {post.title}
        </h1>

        <p className="font-sans text-[16.5px] leading-[1.58] [font-weight:430] text-[#494D58] dark:text-[#AAB2C2]">
          {post.summary}
        </p>

        {post.desk && (
          <p className="mt-5 text-xs font-mono text-[#616572] dark:text-[#7D8596]">
            techjournal · {post.desk}
          </p>
        )}
      </header>

      {/* Cover Image */}
      {post.coverImage && (
        <figure className="mb-12">
          <div className="aspect-[16/9] w-full overflow-hidden rounded-2xl border border-black/[0.09] dark:border-white/[0.08] bg-[#EEEEEC] dark:bg-[#191C23]">
            <ResilientImage
              src={post.coverImage}
              alt={post.coverAlt || post.title}
              fallbackLabel={post.section}
              className="w-full h-full object-cover"
            />
          </div>
          {post.coverCaption && (
            <figcaption className="mt-3 text-xs text-[#616572] dark:text-[#7D8596]">
              {post.coverCaption}
            </figcaption>
          )}
        </figure>
      )}

      {/* Spacious Single-Column Reading Body */}
      <div className="py-2">
        <MarkdownRenderer markdown={post.body} />

        {post.pullQuote && (
          <blockquote className="my-12 py-6 border-y border-black/[0.11] dark:border-white/[0.09] font-display text-xl sm:text-2xl font-semibold tracking-[-0.022em] leading-[1.38] text-[#181A20] dark:text-[#CFD6E2]">
            “{post.pullQuote}”
          </blockquote>
        )}

        {post.specs && post.specs.length > 0 && !focusMode && (
          <section
            aria-label="Tested configuration"
            className="mt-12 rounded-2xl border border-black/[0.1] dark:border-white/[0.1] bg-[#F7F7F5]/90 dark:bg-[#191C23]/95 overflow-hidden"
          >
            <div className="px-5 py-3 border-b border-black/[0.08] dark:border-white/[0.08] bg-[#EEEEEC]/75 dark:bg-[#1D212A]/80 flex items-center justify-between">
              <h2 className="text-[11px] font-mono font-semibold uppercase tracking-[0.06em] text-[#616572] dark:text-[#8E96A8]">
                Tested Configuration
              </h2>
              <span className="text-[11px] font-mono text-[#616572] dark:text-[#7D8596] tabular-nums">
                {post.specs.length} specs
              </span>
            </div>
            <dl className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:gap-px bg-black/[0.07] dark:bg-white/[0.07] text-sm">
              {post.specs.map((spec) => (
                <div key={spec.label} className="p-4 bg-[#F7F7F5] dark:bg-[#191C23] flex flex-col gap-0.5">
                  <dt className="text-[11px] font-mono uppercase tracking-[0.04em] text-[#616572] dark:text-[#7D8596]">
                    {spec.label}
                  </dt>
                  <dd className="font-medium text-[#181A20] dark:text-[#CFD6E2] tabular-nums">
                    {spec.value}
                  </dd>
                </div>
              ))}
            </dl>
          </section>
        )}

        {post.footnotes && post.footnotes.length > 0 && (
          <section
            aria-label="Footnotes"
            className="mt-10 pt-6 border-t border-black/[0.11] dark:border-white/[0.09]"
          >
            <ol className="space-y-2 text-xs leading-relaxed text-[#616572] dark:text-[#98A0B0]">
              {post.footnotes.map((fn) => (
                <li key={fn.id} className="flex gap-3">
                  <span className="font-mono opacity-70 tabular-nums shrink-0">[{fn.number}]</span>
                  <span>{fn.text}</span>
                </li>
              ))}
            </ol>
          </section>
        )}
      </div>

      {/* Quiet Footer & Story Navigation */}
      <footer className="mt-16 pt-8 border-t border-black/[0.11] dark:border-white/[0.09] space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-4 text-xs text-[#616572] dark:text-[#7D8596]">
          <div>
            <span className="font-semibold text-[#181A20] dark:text-[#C9D0DC]">
              {AUTHOR_PROFILE.name}
            </span>
            <span className="mx-2" aria-hidden="true">·</span>
            <span>{post.tags.slice(0, 4).join(' · ')}</span>
          </div>

          {!focusMode && (
            <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={() => onToggleBookmark(post.slug)}
                className="inline-flex items-center gap-1.5 text-xs hover:text-[#D91E4E] dark:hover:text-[#DF748E] transition-colors cursor-pointer"
              >
                <Bookmark className={`w-3.5 h-3.5 ${isBookmarked ? 'fill-current text-[#D91E4E] dark:text-[#DF748E]' : ''}`} />
                <span>{isBookmarked ? 'Saved to Reading List' : 'Bookmark'}</span>
              </button>
              <button
                type="button"
                onClick={() => downloadArticlePdf(post)}
                className="inline-flex items-center gap-1.5 text-xs hover:text-[#D91E4E] dark:hover:text-[#DF748E] transition-colors cursor-pointer"
              >
                <FileDown className="w-3.5 h-3.5" />
                <span>Download PDF</span>
              </button>
            </div>
          )}
        </div>

        {(prevPost || nextPost) && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-6 border-t border-black/[0.08] dark:border-white/[0.08]">
            {prevPost ? (
              <button
                type="button"
                onClick={() => onOpenArticle(prevPost.slug)}
                className="text-left group cursor-pointer"
              >
                <div className="flex items-center gap-1.5 text-xs text-[#616572] dark:text-[#7D8596] mb-1">
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Newer Story</span>
                </div>
                <div className="font-display text-sm sm:text-base font-bold tracking-[-0.015em] text-[#181A20] dark:text-[#C9D0DC] group-hover:text-[#D91E4E] dark:group-hover:text-[#DF748E] transition-colors">
                  {prevPost.title}
                </div>
              </button>
            ) : (
              <div />
            )}

            {nextPost && (
              <button
                type="button"
                onClick={() => onOpenArticle(nextPost.slug)}
                className="text-left sm:text-right group cursor-pointer"
              >
                <div className="flex items-center sm:justify-end gap-1.5 text-xs text-[#616572] dark:text-[#7D8596] mb-1">
                  <span>Older Story</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </div>
                <div className="font-display text-sm sm:text-base font-bold tracking-[-0.015em] text-[#181A20] dark:text-[#C9D0DC] group-hover:text-[#D91E4E] dark:group-hover:text-[#DF748E] transition-colors">
                  {nextPost.title}
                </div>
              </button>
            )}
          </div>
        )}
      </footer>
    </article>
  );
}
