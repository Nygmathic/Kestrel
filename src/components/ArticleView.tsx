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
    <article className="relative max-w-[680px] mx-auto">
      <div
        aria-hidden="true"
        className="fixed top-0 left-0 right-0 h-[2px] z-40 bg-transparent pointer-events-none"
      >
        <div
          className="h-full bg-[#1E40AF] dark:bg-[#60A5FA] transition-[width] duration-100"
          style={{ width: `${scrollProgress}%` }}
        />
      </div>

      {/* Top Navigation */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-10">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-xs font-medium text-[#5B6573] dark:text-[#7D899B] hover:text-[#0F1419] dark:hover:text-[#E6EDF5] transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Research Index</span>
        </button>

        <div className="flex flex-wrap items-center gap-2">
          {!focusMode && authorMode && post.isUserCreated && (
            <>
              <button
                type="button"
                onClick={() => onEditPost(post.slug)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-[4px] text-[#5B6573] dark:text-[#7D899B] hover:text-[#0F1419] dark:hover:text-[#E6EDF5] transition-colors cursor-pointer"
              >
                <Pencil className="w-3.5 h-3.5" />
                <span>Edit</span>
              </button>
              <button
                type="button"
                onClick={() => onDeletePost(post.id)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-[4px] text-[#1E40AF] dark:text-[#60A5FA] hover:bg-[#1E40AF]/10 transition-colors cursor-pointer"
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
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-[4px] border transition-colors cursor-pointer ${
                  isBookmarked
                    ? 'border-[#1E40AF] dark:border-[#60A5FA] bg-[#F4F5F7] dark:bg-[#111620] text-[#1E40AF] dark:text-[#60A5FA]'
                    : 'border-[#0F1419]/[0.12] dark:border-[#E6EDF5]/[0.12] text-[#5B6573] dark:text-[#7D899B] hover:text-[#0F1419] dark:hover:text-[#E6EDF5]'
                }`}
              >
                <Bookmark className={`w-3.5 h-3.5 ${isBookmarked ? 'fill-current' : ''}`} />
                <span>{isBookmarked ? 'Saved' : 'Save'}</span>
              </button>

              <button
                type="button"
                onClick={() => downloadArticlePdf(post)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-[4px] border border-[#0F1419]/[0.12] dark:border-[#E6EDF5]/[0.12] text-[#5B6573] dark:text-[#7D899B] hover:text-[#0F1419] dark:hover:text-[#E6EDF5] hover:border-[#0F1419]/30 dark:hover:border-[#E6EDF5]/30 transition-colors cursor-pointer"
              >
                <FileDown className="w-3.5 h-3.5" />
                <span>Download PDF</span>
              </button>
            </>
          )}

          <button
            type="button"
            onClick={onToggleFocusMode}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-[4px] transition-colors cursor-pointer ${
              focusMode
                ? 'bg-[#0F1419] text-[#FAFAFB] dark:bg-[#E6EDF5] dark:text-[#0B0E14]'
                : 'text-[#5B6573] dark:text-[#7D899B] hover:text-[#0F1419] dark:hover:text-[#E6EDF5]'
            }`}
          >
            <Eye className="w-3.5 h-3.5" />
            <span>{focusMode ? 'Exit Focus' : 'Focus Mode'}</span>
          </button>
        </div>
      </div>

      {/* Technical Monograph Masthead */}
      <header className="pb-8 border-b border-[#0F1419]/[0.14] dark:border-[#E6EDF5]/[0.12] mb-10">
        <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-[#5B6573] dark:text-[#7D899B] tabular-nums mb-4">
          <span className={`font-semibold uppercase tracking-[0.06em] ${sectionColor.text}`}>
            {post.section}
          </span>
          <span aria-hidden="true">/</span>
          <time dateTime={post.date}>{formatDisplayDate(post.date)}</time>
          <span aria-hidden="true">/</span>
          <span>{readMinutes} min read</span>
        </div>

        <h1 className="font-display text-[30px] sm:text-[38px] font-semibold leading-[1.12] tracking-[-0.025em] text-[#0F1419] dark:text-[#E6EDF5] mb-4">
          {post.title}
        </h1>

        <p className="font-sans text-[17px] leading-[1.64] text-[#27303A] dark:text-[#B8C3D1]">
          {post.summary}
        </p>

        {post.desk && (
          <p className="mt-5 text-xs font-mono text-[#5B6573] dark:text-[#7D899B]">
            techjournal · {post.desk}
          </p>
        )}
      </header>

      {/* Cover Visual */}
      {post.coverImage && (
        <figure className="mb-12">
          <div className="aspect-[16/9] w-full overflow-hidden rounded-[4px] border border-[#0F1419]/[0.10] dark:border-[#E6EDF5]/[0.10] bg-[#EAECEF] dark:bg-[#111620]">
            <ResilientImage
              src={post.coverImage}
              alt={post.coverAlt || post.title}
              fallbackLabel={post.section}
              className="w-full h-full object-cover"
            />
          </div>
          {post.coverCaption && (
            <figcaption className="mt-3 text-xs font-mono text-[#5B6573] dark:text-[#7D899B]">
              {post.coverCaption}
            </figcaption>
          )}
        </figure>
      )}

      {/* Technical Monograph Body */}
      <div className="py-2">
        <MarkdownRenderer markdown={post.body} />

        {post.pullQuote && (
          <blockquote className="my-12 py-6 border-y border-[#0F1419]/[0.12] dark:border-[#E6EDF5]/[0.12] font-display text-lg sm:text-[21px] font-medium leading-[1.48] tracking-[-0.015em] text-[#0F1419] dark:text-[#E6EDF5]">
            “{post.pullQuote}”
          </blockquote>
        )}

        {post.specs && post.specs.length > 0 && !focusMode && (
          <section
            aria-label="Tested configuration"
            className="mt-12 rounded-[4px] border border-[#0F1419]/[0.10] dark:border-[#E6EDF5]/[0.10] bg-[#F4F5F7] dark:bg-[#111620] overflow-hidden"
          >
            <div className="px-5 py-3 border-b border-[#0F1419]/[0.08] dark:border-[#E6EDF5]/[0.08] bg-[#EAECEF]/70 dark:bg-[#181F2C] flex items-center justify-between">
              <h2 className="text-[11px] font-mono font-semibold uppercase tracking-[0.08em] text-[#5B6573] dark:text-[#7D899B]">
                Tested Configuration
              </h2>
              <span className="text-[11px] font-mono text-[#5B6573] dark:text-[#7D899B] tabular-nums">
                {post.specs.length} specs
              </span>
            </div>
            <dl className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:gap-px bg-[#0F1419]/[0.08] dark:bg-[#E6EDF5]/[0.08] text-sm">
              {post.specs.map((spec) => (
                <div key={spec.label} className="p-4 bg-[#F4F5F7] dark:bg-[#111620] flex flex-col gap-0.5">
                  <dt className="text-[11px] font-mono text-[#5B6573] dark:text-[#7D899B]">
                    {spec.label}
                  </dt>
                  <dd className="font-medium text-[#0F1419] dark:text-[#E6EDF5] tabular-nums">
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
            className="mt-10 pt-6 border-t border-[#0F1419]/[0.12] dark:border-[#E6EDF5]/[0.10]"
          >
            <ol className="space-y-2 text-xs leading-relaxed text-[#5B6573] dark:text-[#7D899B]">
              {post.footnotes.map((fn) => (
                <li key={fn.id} className="flex gap-3">
                  <span className="font-mono opacity-75 tabular-nums shrink-0">[{fn.number}]</span>
                  <span>{fn.text}</span>
                </li>
              ))}
            </ol>
          </section>
        )}
      </div>

      {/* Footer & Pager */}
      <footer className="mt-16 pt-8 border-t border-[#0F1419]/[0.12] dark:border-[#E6EDF5]/[0.10] space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-4 text-xs text-[#5B6573] dark:text-[#7D899B]">
          <div>
            <span className="font-semibold text-[#0F1419] dark:text-[#E6EDF5]">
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
                className="inline-flex items-center gap-1.5 text-xs hover:text-[#1E40AF] dark:hover:text-[#60A5FA] transition-colors cursor-pointer"
              >
                <Bookmark className={`w-3.5 h-3.5 ${isBookmarked ? 'fill-current text-[#1E40AF] dark:text-[#60A5FA]' : ''}`} />
                <span>{isBookmarked ? 'Saved to Reading List' : 'Bookmark'}</span>
              </button>
              <button
                type="button"
                onClick={() => downloadArticlePdf(post)}
                className="inline-flex items-center gap-1.5 text-xs hover:text-[#1E40AF] dark:hover:text-[#60A5FA] transition-colors cursor-pointer"
              >
                <FileDown className="w-3.5 h-3.5" />
                <span>Download PDF</span>
              </button>
            </div>
          )}
        </div>

        {(prevPost || nextPost) && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-6 border-t border-[#0F1419]/[0.08] dark:border-[#E6EDF5]/[0.08]">
            {prevPost ? (
              <button
                type="button"
                onClick={() => onOpenArticle(prevPost.slug)}
                className="text-left group cursor-pointer"
              >
                <div className="flex items-center gap-1.5 text-xs font-mono text-[#5B6573] dark:text-[#7D899B] mb-1">
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Newer Study</span>
                </div>
                <div className="font-display text-sm sm:text-base font-semibold text-[#0F1419] dark:text-[#E6EDF5] group-hover:text-[#1E40AF] dark:group-hover:text-[#60A5FA] transition-colors">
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
                <div className="flex items-center sm:justify-end gap-1.5 text-xs font-mono text-[#5B6573] dark:text-[#7D899B] mb-1">
                  <span>Older Study</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </div>
                <div className="font-display text-sm sm:text-base font-semibold text-[#0F1419] dark:text-[#E6EDF5] group-hover:text-[#1E40AF] dark:group-hover:text-[#60A5FA] transition-colors">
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
