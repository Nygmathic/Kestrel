import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Bookmark,
  Eye,
  FileDown,
  Mail,
  Pencil,
  Printer,
  Trash2,
} from 'lucide-react';
import { LAB_GEAR_STACK } from '../data/labGear';
import { Post } from '../types/blog';
import {
  buildGardenConnections,
  getEffectiveGrowthStage,
  getGrowthStageMeta,
  getLastTendedDate,
} from '../utils/gardenGraph';
import {
  computeReadingTimeMinutes,
  formatDisplayDate,
  parseHugoMarkdown,
} from '../utils/hugoMarkdown';
import { getSectionTheme } from '../utils/sectionTheme';
import { CommentsSection } from './CommentsSection';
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
  onOpenBench?: () => void;
  onEditPost: (slug: string) => void;
  onDeletePost: (id: string) => void;
  onJumpToNewsletter?: () => void;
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
  onOpenBench,
  onEditPost,
  onDeletePost,
  onJumpToNewsletter,
}: ArticleViewProps) {
  const [scrollProgress, setScrollProgress] = useState(0);
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [printStatus, setPrintStatus] = useState<'idle' | 'printing' | 'saved'>('idle');

  const handleDownloadPdf = async () => {
    if (isExportingPdf) return;
    setIsExportingPdf(true);
    try {
      const { downloadArticlePdf } = await import('../utils/pdfExport');
      await downloadArticlePdf(post);
    } finally {
      setIsExportingPdf(false);
    }
  };

  const handlePrint = async () => {
    if (printStatus === 'printing') return;
    setPrintStatus('printing');
    try {
      const { printArticle } = await import('../utils/pdfExport');
      const outcome = await printArticle(post);
      if (outcome === 'downloaded-fallback') {
        setPrintStatus('saved');
        window.setTimeout(() => setPrintStatus('idle'), 2600);
        return;
      }
      setPrintStatus('idle');
    } catch {
      setPrintStatus('idle');
    }
  };

  const readMinutes = useMemo(() => computeReadingTimeMinutes(post.body), [post.body]);
  const sectionColor = getSectionTheme(post.section);
  const growthStage = getEffectiveGrowthStage(post);
  const stageMeta = getGrowthStageMeta(growthStage);
  const updatedDate = getLastTendedDate(post);

  const garden = useMemo(
    () => buildGardenConnections(post, allPosts, LAB_GEAR_STACK),
    [post, allPosts]
  );

  const chapters = useMemo(() => {
    return parseHugoMarkdown(post.body).filter(
      (block): block is { type: 'heading'; level: 2 | 3; text: string; id: string } =>
        block.type === 'heading' && block.level === 2
    );
  }, [post.body]);

  const currentIdx = allPosts.findIndex((p) => p.slug === post.slug);
  const prevPost = currentIdx > 0 ? allPosts[currentIdx - 1] : null;
  const nextPost =
    currentIdx >= 0 && currentIdx < allPosts.length - 1 ? allPosts[currentIdx + 1] : null;

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' as ScrollBehavior });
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

  const jumpToHeading = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <article className={`relative mx-auto pt-1 min-w-0 max-w-full overflow-x-clip ${focusMode ? 'max-w-[700px]' : 'max-w-[1080px]'} print:max-w-full`}>
      <div
        aria-hidden="true"
        className="fixed top-0 left-0 right-0 h-[2px] z-50 bg-transparent pointer-events-none print:hidden kestrel-no-print"
      >
        <div
          className="h-full bg-[#0052FF] dark:bg-[#3B82F6] transition-[width] duration-100"
          style={{ width: `${scrollProgress}%` }}
        />
      </div>

      {/* Print-Only Publication Masthead */}
      <div className="hidden print:flex kestrel-print-only items-baseline justify-between pb-3 mb-7 border-b-2 border-[#0A0A0C]">
        <div className="font-display text-sm font-bold uppercase tracking-[0.14em] text-[#0A0A0C]">
          techjournal<span className="text-[#0052FF]">/</span>
        </div>
        <div className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#5C5E66]">
          Independent Technical Monograph
        </div>
      </div>

      {/* Top Action Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-10 pb-4 border-b border-black/[0.10] dark:border-white/[0.12] print:hidden kestrel-no-print">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl border border-[#0052FF]/25 bg-[#F4F7FF] text-xs font-mono font-medium uppercase tracking-[0.06em] text-[#0041CC] hover:bg-[#E6EEFF] hover:border-[#0052FF]/50 dark:border-white/[0.16] dark:bg-[#0D1B33] dark:text-[#D4DFEE] dark:hover:bg-[#132645] dark:hover:text-white dark:hover:border-[#3B82F6] transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Front Page</span>
        </button>

        <div className="flex flex-wrap items-center gap-2">
          {!focusMode && authorMode && post.isUserCreated && (
            <>
              <button
                type="button"
                onClick={() => onEditPost(post.slug)}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium rounded-xl border border-[#0052FF]/25 bg-[#F4F7FF] text-[#0041CC] hover:bg-[#E6EEFF] hover:border-[#0052FF]/50 dark:border-white/[0.16] dark:bg-[#0D1B33] dark:text-[#D4DFEE] dark:hover:bg-[#132645] dark:hover:text-white dark:hover:border-[#3B82F6] transition-colors cursor-pointer"
              >
                <Pencil className="w-3.5 h-3.5" />
                <span>Edit</span>
              </button>
              <button
                type="button"
                onClick={() => onDeletePost(post.id)}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium rounded-xl border border-[#E12D1B]/35 bg-[#FFF5F4] text-[#C82313] hover:bg-[#FFE8E6] dark:border-[#FF5A47]/35 dark:bg-[#0D1B33] dark:text-[#FF8A7A] dark:hover:bg-[#E12D1B]/20 dark:hover:text-[#FCA5A5] transition-colors cursor-pointer"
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
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium rounded-xl border transition-colors cursor-pointer ${
                  isBookmarked
                    ? 'border-[#0052FF] bg-[#0052FF] text-white hover:bg-[#0041CC] dark:border-[#3B82F6]/60 dark:bg-[#3B82F6]/20 dark:text-[#93C5FD] dark:hover:bg-[#3B82F6]/30'
                    : 'border-[#0052FF]/25 bg-[#F4F7FF] text-[#0041CC] hover:bg-[#E6EEFF] hover:border-[#0052FF]/50 dark:border-white/[0.16] dark:bg-[#0D1B33] dark:text-[#D4DFEE] dark:hover:bg-[#132645] dark:hover:text-white dark:hover:border-[#3B82F6]'
                }`}
              >
                <Bookmark className={`w-3.5 h-3.5 ${isBookmarked ? 'fill-current' : ''}`} />
                <span>{isBookmarked ? 'Saved' : 'Save'}</span>
              </button>

              <button
                type="button"
                onClick={() => void handlePrint()}
                disabled={printStatus === 'printing'}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium rounded-xl border border-[#0052FF]/25 bg-[#F4F7FF] text-[#0041CC] hover:bg-[#E6EEFF] hover:border-[#0052FF]/50 dark:border-white/[0.16] dark:bg-[#0D1B33] dark:text-[#D4DFEE] dark:hover:bg-[#132645] dark:hover:text-white dark:hover:border-[#3B82F6] disabled:opacity-60 transition-colors cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>
                  {printStatus === 'printing'
                    ? 'Preparing...'
                    : printStatus === 'saved'
                      ? 'Saved PDF'
                      : 'Print'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => void handleDownloadPdf()}
                disabled={isExportingPdf}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium rounded-xl border border-[#0052FF]/25 bg-[#F4F7FF] text-[#0041CC] hover:bg-[#E6EEFF] hover:border-[#0052FF]/50 dark:border-white/[0.16] dark:bg-[#0D1B33] dark:text-[#D4DFEE] dark:hover:bg-[#132645] dark:hover:text-white dark:hover:border-[#3B82F6] disabled:opacity-60 transition-colors cursor-pointer"
              >
                <FileDown className="w-3.5 h-3.5" />
                <span>{isExportingPdf ? 'Exporting...' : 'PDF'}</span>
              </button>
            </>
          )}

          <button
            type="button"
            onClick={onToggleFocusMode}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium rounded-xl border transition-colors cursor-pointer ${
              focusMode
                ? 'border-[#0052FF] bg-[#0052FF] text-white hover:bg-[#0041CC] dark:border-[#3B82F6] dark:bg-[#3B82F6] dark:hover:bg-[#2563EB] dark:text-white'
                : 'border-[#0052FF]/25 bg-[#F4F7FF] text-[#0041CC] hover:bg-[#E6EEFF] hover:border-[#0052FF]/50 dark:border-white/[0.16] dark:bg-[#0D1B33] dark:text-[#D4DFEE] dark:hover:bg-[#132645] dark:hover:text-white dark:hover:border-[#3B82F6]'
            }`}
          >
            <Eye className="w-3.5 h-3.5" />
            <span>{focusMode ? 'Exit Focus' : 'Focus'}</span>
          </button>
        </div>
      </div>

      {/* Monumental Monograph Masthead */}
      <header className="pb-10 border-b border-[#0A0A0C]/16 dark:border-white/[0.16] print:border-black/20 mb-10 max-w-4xl print:max-w-full print:pb-6 print:mb-7">
        <div className="flex flex-wrap items-center gap-2.5 text-xs font-mono text-[#5C5E66] dark:text-[#8E9099] print:text-[#5C5E66] tabular-nums mb-5">
          <span
            title={stageMeta.description}
            aria-label={stageMeta.description}
            className={`inline-block w-6 h-[3px] shrink-0 ${stageMeta.barClass}`}
          />
          <span className={`font-semibold uppercase tracking-[0.08em] ${sectionColor.text} print:text-[#0052FF]`}>
            {post.section}
          </span>
          <span aria-hidden="true">/</span>
          <time dateTime={updatedDate}>Updated {formatDisplayDate(updatedDate)}</time>
          {post.lastmod && post.lastmod !== post.date && (
            <>
              <span aria-hidden="true">/</span>
              <span className="text-[#8E9099] dark:text-[#636366]">Published {formatDisplayDate(post.date)}</span>
            </>
          )}
          <span aria-hidden="true">/</span>
          <span>{readMinutes} min read</span>
          {post.desk && (
            <>
              <span aria-hidden="true">/</span>
              <span>{post.desk}</span>
            </>
          )}
        </div>

        <h1 className="font-display text-[34px] sm:text-[46px] lg:text-[54px] print:text-[26pt] font-extrabold leading-[1.03] tracking-[-0.04em] text-[#0A0A0C] dark:text-[#F5F7FB] print:text-[#0A0A0C] mb-5">
          {post.title}
        </h1>

        <p className="font-serif text-[18px] sm:text-[21px] print:text-[12pt] leading-[1.56] tracking-[-0.005em] text-[#232429] dark:text-[#DCE4F0] print:text-[#2C2D33] max-w-3xl print:max-w-full">
          {post.summary}
        </p>

        {post.corePrinciple && (
          <div className="mt-7 p-5 rounded-xl border border-[#0A0A0C]/18 dark:border-white/[0.18] border-t-2 border-t-[#0052FF] dark:border-t-[#3B82F6] bg-[#F6F7FA] dark:bg-[#0C1930] print:bg-[#F4F4F6] print:border-black/20 max-w-3xl print:max-w-full">
            <div className="text-[11px] font-mono font-semibold uppercase tracking-[0.12em] text-[#0052FF] dark:text-[#3B82F6] print:text-[#0052FF] mb-1.5">
              Architectural Principle
            </div>
            <p className="text-sm sm:text-[15px] leading-[1.6] font-medium text-[#0A0A0C] dark:text-[#F5F7FB] print:text-[#0A0A0C]">
              {post.corePrinciple}
            </p>
          </div>
        )}
      </header>

      {/* Framed Architectural Cover Visual */}
      {post.coverImage && (
        <figure className="mb-14 print:mb-8 print-avoid-break">
          <div className="aspect-[16/9] w-full overflow-hidden rounded-[2px] border border-[#0A0A0C]/18 dark:border-white/[0.18] bg-[#F6F7F9] dark:bg-[#0D1B33] ring-1 ring-inset ring-black/10 dark:ring-white/10">
            <ResilientImage
              src={post.coverImage}
              alt={post.coverAlt || post.title}
              variant="hero"
              priority
              fallbackLabel={post.section}
              className="w-full h-full object-cover print:max-h-[3.3in]"
            />
          </div>
          {post.coverCaption && (
            <figcaption className="mt-3 text-xs font-mono text-[#5C5E66] dark:text-[#8E9099] print:text-[#5C5E66]">
              {post.coverCaption}
            </figcaption>
          )}
        </figure>
      )}

      {/* Asymmetric Reading Grid: Main Essay + Sticky Chapter Rail */}
      <div className={focusMode ? '' : 'grid grid-cols-1 lg:grid-cols-12 print:block gap-10 lg:gap-12 items-start'}>
        <div className={focusMode ? 'min-w-0 w-full max-w-full overflow-x-clip break-words py-2 kestrel-article-prose' : 'lg:col-span-8 min-w-0 w-full max-w-full lg:max-w-[680px] overflow-x-clip break-words print:max-w-full py-2 kestrel-article-prose'}>
          {!focusMode && chapters.length > 0 && (
            <details className="lg:hidden mb-8 rounded-2xl border border-black/[0.12] dark:border-white/[0.16] bg-[#F4F6FA] dark:bg-[#0D1B33] px-4 py-3 print:hidden kestrel-no-print">
              <summary className="cursor-pointer font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-[#0052FF] dark:text-[#3B82F6] flex items-center justify-between">
                <span>In This Study ({chapters.length} sections)</span>
                <span className="tabular-nums text-[#5C5E66] dark:text-[#8E9099]">{Math.round(scrollProgress)}%</span>
              </summary>
              <nav aria-label="Mobile study sections" className="mt-3 pt-3 border-t border-black/[0.08] dark:border-white/[0.12] space-y-2">
                {chapters.map((ch) => (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => jumpToHeading(ch.id)}
                    className="block w-full text-left text-xs py-1 font-medium text-[#2C2D33] dark:text-[#D4D4D8] hover:text-[#0052FF] dark:hover:text-[#3B82F6] transition-colors cursor-pointer"
                  >
                    {ch.text}
                  </button>
                ))}
              </nav>
            </details>
          )}

          <MarkdownRenderer markdown={post.body} onNavigateArticle={onOpenArticle} />

          {post.pullQuote && (
            <blockquote className="my-12 py-7 border-y border-black/[0.14] dark:border-white/[0.14] print:border-black/20 font-serif italic text-xl sm:text-[24px] font-medium leading-[1.42] tracking-[-0.01em] text-[#0A0A0C] dark:text-[#F5F5F7] print:text-[#0A0A0C] print-avoid-break">
              “{post.pullQuote}”
            </blockquote>
          )}

          {((post.specs && post.specs.length > 0) || (post.revisions && post.revisions.length > 0)) && !focusMode && (
            <section
              id="tested-configuration"
              aria-label="Tested configuration and revision ledger"
              className="scroll-mt-24 mt-14 pt-8 border-t border-black/[0.14] dark:border-white/[0.14] print:border-black/20 print-avoid-break space-y-10"
            >
              {post.specs && post.specs.length > 0 && (
                <div>
                  <div className="flex items-center justify-between mb-5">
                    <h2 className="text-xs font-mono font-semibold uppercase tracking-[0.1em] text-[#0A0A0C] dark:text-[#F5F5F7] print:text-[#0A0A0C]">
                      Verified Baseline · Version-Pinned Specs
                    </h2>
                    <span className="text-xs font-mono text-[#5C5E66] dark:text-[#8E9099] print:text-[#5C5E66] tabular-nums">
                      {post.specs.length} specs
                    </span>
                  </div>
                  <dl className="grid grid-cols-1 sm:grid-cols-2 border border-black/[0.12] dark:border-white/[0.16] print:border-black/15 rounded-2xl overflow-hidden text-sm bg-[#F4F4F6] dark:bg-[#0D1B33]">
                    {post.specs.map((spec, idx) => (
                      <div
                        key={spec.label}
                        className={`p-4 border-b border-black/[0.08] dark:border-white/[0.10] print:border-black/10 ${
                          idx % 2 === 0 ? 'sm:border-r' : ''
                        }`}
                      >
                        <dt className="text-[11px] font-mono uppercase tracking-[0.06em] text-[#5C5E66] dark:text-[#8E9099] print:text-[#5C5E66] mb-1">
                          {spec.label}
                        </dt>
                        <dd className="font-medium text-[#0A0A0C] dark:text-[#F5F5F7] print:text-[#0A0A0C] tabular-nums">
                          {spec.value}
                        </dd>
                      </div>
                    ))}
                  </dl>
                </div>
              )}

              {post.revisions && post.revisions.length > 0 && (
                <div>
                  <div className="flex items-center justify-between pb-3 border-b border-black/[0.12] dark:border-white/[0.14]">
                    <h3 className="text-xs font-mono font-semibold uppercase tracking-[0.1em] text-[#0A0A0C] dark:text-[#F5F5F7] print:text-[#0A0A0C]">
                      Revision Ledger
                    </h3>
                    <span
                      title={stageMeta.description}
                      aria-label={stageMeta.description}
                      className={`inline-block w-6 h-[3px] ${stageMeta.barClass}`}
                    />
                  </div>
                  <ol className="list-none pl-0 m-0 divide-y divide-black/[0.08] dark:divide-white/[0.10] print:divide-black/15 text-xs">
                    {post.revisions.map((rev, rIdx) => (
                      <li key={`${rev.date}-${rIdx}`} className="py-3 grid grid-cols-1 sm:grid-cols-12 gap-2 sm:gap-4">
                        <time
                          dateTime={rev.date}
                          className="sm:col-span-3 font-mono text-[#5C5E66] dark:text-[#8E9099] print:text-[#5C5E66] tabular-nums"
                        >
                          {formatDisplayDate(rev.date)}
                        </time>
                        <span className="sm:col-span-9 text-[#2C2D33] dark:text-[#D4D4D8] print:text-[#0A0A0C] leading-relaxed">
                          {rev.note}
                        </span>
                      </li>
                    ))}
                  </ol>
                </div>
              )}
            </section>
          )}

          {(garden.backlinks.length > 0 || garden.outgoing.length > 0 || garden.benchRigs.length > 0) && !focusMode && (
            <section
              id="garden-connections"
              aria-label="Cross-referenced studies and bench rigs"
              className="scroll-mt-24 mt-14 pt-8 border-t border-black/[0.14] dark:border-white/[0.14] print:hidden kestrel-no-print space-y-8"
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="text-xs font-mono font-semibold uppercase tracking-[0.1em] text-[#0A0A0C] dark:text-[#F5F5F7]">
                  Cross-Referenced Studies
                </h2>
                <span className="text-xs font-mono text-[#5C5E66] dark:text-[#8E9099] tabular-nums">
                  {garden.backlinks.length} incoming · {garden.outgoing.length} outgoing
                </span>
              </div>

              {garden.backlinks.length > 0 && (
                <div>
                  <h3 className="text-[11px] font-mono uppercase tracking-[0.1em] text-[#0052FF] dark:text-[#3B82F6] mb-3">
                    Referenced By ({garden.backlinks.length})
                  </h3>
                  <ul className="list-none pl-0 m-0 divide-y divide-black/[0.08] dark:divide-white/[0.10] border-y border-black/[0.08] dark:border-white/[0.10]">
                    {garden.backlinks.map((refPost) => {
                      const refStage = getGrowthStageMeta(getEffectiveGrowthStage(refPost));
                      return (
                        <li key={refPost.id} className="py-3.5">
                          <button
                            type="button"
                            onClick={() => onOpenArticle(refPost.slug)}
                            className="group w-full text-left cursor-pointer"
                          >
                            <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono text-[#5C5E66] dark:text-[#8E9099] tabular-nums mb-1">
                              <span
                                title={refStage.description}
                                aria-label={refStage.description}
                                className={`inline-block w-4 h-[3px] shrink-0 ${refStage.barClass}`}
                              />
                              <span className={getSectionTheme(refPost.section).text}>{refPost.section}</span>
                              <span aria-hidden="true">/</span>
                              <span>Updated {formatDisplayDate(getLastTendedDate(refPost))}</span>
                            </div>
                            <div className="font-display text-sm sm:text-base font-semibold text-[#0A0A0C] dark:text-[#F5F5F7] group-hover:text-[#0052FF] dark:group-hover:text-[#3B82F6] transition-colors">
                              {refPost.title}
                            </div>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}

              {garden.outgoing.length > 0 && (
                <div>
                  <h3 className="text-[11px] font-mono uppercase tracking-[0.1em] text-[#5C5E66] dark:text-[#8E9099] mb-3">
                    Builds Upon ({garden.outgoing.length})
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 border border-black/[0.10] dark:border-white/[0.12] rounded-2xl overflow-hidden">
                    {garden.outgoing.map((outPost, idx) => (
                      <button
                        key={outPost.id}
                        type="button"
                        onClick={() => onOpenArticle(outPost.slug)}
                        className={`group text-left p-4 border-b border-black/[0.08] dark:border-white/[0.12] hover:bg-[#F4F4F6] dark:hover:bg-[#132645] transition-colors cursor-pointer ${
                          idx % 2 === 0 ? 'sm:border-r' : ''
                        }`}
                      >
                        <div className={`text-[11px] font-mono uppercase tracking-[0.06em] mb-1 ${getSectionTheme(outPost.section).text}`}>
                          {outPost.section}
                        </div>
                        <div className="font-display text-sm font-semibold text-[#0A0A0C] dark:text-[#F5F5F7] group-hover:text-[#0052FF] dark:group-hover:text-[#3B82F6] transition-colors leading-snug">
                          {outPost.title}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {garden.benchRigs.length > 0 && (
                <div>
                  <div className="flex items-baseline justify-between mb-3">
                    <h3 className="text-[11px] font-mono uppercase tracking-[0.1em] text-[#5C5E66] dark:text-[#8E9099]">
                      Bench Hardware Used ({garden.benchRigs.length})
                    </h3>
                    {onOpenBench && (
                      <button
                        type="button"
                        onClick={onOpenBench}
                        className="inline-flex items-center gap-1 text-[11px] font-mono text-[#0052FF] dark:text-[#3B82F6] hover:underline cursor-pointer"
                      >
                        <span>Full Test Bench</span>
                        <ArrowUpRight className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {garden.benchRigs.map((rig) => (
                      <div
                        key={rig.id}
                        className="p-3.5 rounded-2xl border border-black/[0.10] dark:border-white/[0.14] bg-[#F4F4F6] dark:bg-[#0D1B33]"
                      >
                        <div className="text-xs font-semibold text-[#0A0A0C] dark:text-[#F5F5F7]">
                          {rig.name}
                        </div>
                        <div className="text-[11px] font-mono text-[#5C5E66] dark:text-[#8E9099] mt-0.5">
                          {rig.specs}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </section>
          )}

          {post.footnotes && post.footnotes.length > 0 && (
            <section
              aria-label="Footnotes"
              className="mt-12 pt-6 border-t border-black/[0.12] dark:border-white/[0.14] print:border-black/20 print-avoid-break"
            >
              <ol className="list-none pl-0 m-0 space-y-2 text-xs leading-relaxed text-[#5C5E66] dark:text-[#8E9099] print:text-[#2C2D33]">
                {post.footnotes.map((fn) => (
                  <li key={fn.id} className="flex gap-3">
                    <span className="font-mono opacity-80 tabular-nums shrink-0">[{fn.number}]</span>
                    <span>{fn.text}</span>
                  </li>
                ))}
              </ol>
            </section>
          )}

          {!focusMode && (
            <CommentsSection
              slug={post.slug}
              authorMode={authorMode}
              onJumpToNewsletter={onJumpToNewsletter}
            />
          )}
        </div>

        {/* Right 4-Column Sticky Chapter & Spec Rail */}
        {!focusMode && (
          <aside className="hidden lg:block print:hidden kestrel-no-print lg:col-span-4 lg:sticky lg:top-24 rounded-2xl border border-[#0A0A0C]/16 dark:border-white/[0.16] border-t-2 border-t-[#0052FF] dark:border-t-[#3B82F6] bg-[#F4F6FA] dark:bg-[#0D1B33] p-5 space-y-6">
            <div className="pb-5 border-b border-black/[0.08] dark:border-white/[0.10]">
              <div className="flex items-center justify-between text-[11px] font-mono uppercase tracking-[0.12em] text-[#5C5E66] dark:text-[#8E9099] mb-2.5">
                <span>Revision Depth</span>
                <span
                  title={stageMeta.description}
                  aria-label={stageMeta.description}
                  className={`inline-block w-8 h-[3px] ${stageMeta.barClass}`}
                />
              </div>
              <p className="text-xs leading-relaxed text-[#5C5E66] dark:text-[#A1A1AA]">
                {stageMeta.description}
              </p>
              <div className="mt-2.5 text-[11px] font-mono text-[#5C5E66] dark:text-[#8E9099] tabular-nums">
                Updated {formatDisplayDate(updatedDate)}
              </div>
            </div>

            {chapters.length > 0 && (
              <div>
                <div className="flex items-center justify-between text-[11px] font-mono uppercase tracking-[0.12em] text-[#5C5E66] dark:text-[#8E9099] mb-3.5">
                  <span>In This Study</span>
                  <span className="tabular-nums font-semibold text-[#0052FF] dark:text-[#3B82F6]">
                    {Math.round(scrollProgress)}%
                  </span>
                </div>
                <nav aria-label="Study sections" className="space-y-2.5">
                  {chapters.map((ch) => (
                    <button
                      key={ch.id}
                      type="button"
                      onClick={() => jumpToHeading(ch.id)}
                      className="block w-full text-left text-xs leading-snug font-medium text-[#42444C] dark:text-[#A1A1AA] hover:text-[#0A0A0C] dark:hover:text-[#F5F5F7] transition-colors cursor-pointer"
                    >
                      {ch.text}
                    </button>
                  ))}
                  {post.specs && post.specs.length > 0 && (
                    <button
                      type="button"
                      onClick={() => jumpToHeading('tested-configuration')}
                      className="block w-full text-left text-xs leading-snug font-medium text-[#5C5E66] dark:text-[#8E9099] hover:text-[#0052FF] dark:hover:text-[#3B82F6] transition-colors pt-1 cursor-pointer"
                    >
                      Verified Baseline &amp; Revisions
                    </button>
                  )}
                  {(garden.backlinks.length > 0 || garden.outgoing.length > 0) && (
                    <button
                      type="button"
                      onClick={() => jumpToHeading('garden-connections')}
                      className="block w-full text-left text-xs leading-snug font-medium text-[#5C5E66] dark:text-[#8E9099] hover:text-[#0052FF] dark:hover:text-[#3B82F6] transition-colors cursor-pointer tabular-nums"
                    >
                      Cross-References ({garden.backlinks.length})
                    </button>
                  )}
                </nav>
              </div>
            )}

            {post.series && (
              <div className="pt-5 border-t border-black/[0.08] dark:border-white/[0.10]">
                <div className="text-[11px] font-mono uppercase tracking-[0.12em] text-[#5C5E66] dark:text-[#8E9099] mb-1.5">
                  Research Track
                </div>
                <div className="font-display text-sm font-semibold text-[#0A0A0C] dark:text-[#F5F5F7]">
                  {post.series}
                </div>
              </div>
            )}

            <div className="pt-5 border-t border-black/[0.08] dark:border-white/[0.10] space-y-1.5 text-xs">
              <button
                type="button"
                onClick={() => onToggleBookmark(post.slug)}
                className="flex items-center justify-between w-full py-1.5 font-medium text-[#42444C] dark:text-[#D4D4D8] hover:text-[#0052FF] dark:hover:text-[#3B82F6] transition-colors cursor-pointer"
              >
                <span>{isBookmarked ? 'Saved in Reading List' : 'Save to Reading List'}</span>
                <Bookmark className={`w-3.5 h-3.5 ${isBookmarked ? 'fill-current text-[#0052FF] dark:text-[#3B82F6]' : ''}`} />
              </button>
              <button
                type="button"
                onClick={() => void handlePrint()}
                disabled={printStatus === 'printing'}
                className="flex items-center justify-between w-full py-1.5 font-medium text-[#42444C] dark:text-[#D4D4D8] hover:text-[#0052FF] dark:hover:text-[#3B82F6] disabled:opacity-60 transition-colors cursor-pointer"
              >
                <span>
                  {printStatus === 'printing'
                    ? 'Preparing Print...'
                    : printStatus === 'saved'
                      ? 'Downloaded Print PDF'
                      : 'Print Monograph'}
                </span>
                <Printer className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => void handleDownloadPdf()}
                disabled={isExportingPdf}
                className="flex items-center justify-between w-full py-1.5 font-medium text-[#42444C] dark:text-[#D4D4D8] hover:text-[#0052FF] dark:hover:text-[#3B82F6] disabled:opacity-60 transition-colors cursor-pointer"
              >
                <span>{isExportingPdf ? 'Generating PDF...' : 'Download Offline PDF'}</span>
                <FileDown className="w-3.5 h-3.5" />
              </button>
            </div>

            {onJumpToNewsletter && (
              <div className="pt-5 border-t border-black/[0.08] dark:border-white/[0.10] space-y-2.5">
                <div className="text-[11px] font-mono uppercase tracking-[0.12em] text-[#047857] dark:text-[#34D399] font-semibold">
                  Field Dispatch
                </div>
                <p className="text-xs leading-relaxed text-[#5C5E66] dark:text-[#A1A1AA]">
                  Receive new monographs &amp; hardware test notes by email.
                </p>
                <button
                  type="button"
                  onClick={onJumpToNewsletter}
                  className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-[#047857] hover:bg-[#065F46] text-white dark:bg-[#10B981] dark:hover:bg-[#34D399] dark:text-[#052E16] text-xs font-bold transition-colors cursor-pointer"
                >
                  <Mail className="w-3.5 h-3.5" />
                  <span>Subscribe</span>
                </button>
              </div>
            )}
          </aside>
        )}
      </div>

      {/* Footer & Pager */}
      <footer className={`cv-auto mt-16 pt-8 border-t border-[#0A0A0C]/16 dark:border-white/[0.16] print:border-black/20 space-y-8 ${focusMode ? '' : 'max-w-[680px] print:max-w-full'}`}>
        <div className="flex flex-wrap items-center justify-between gap-4 text-xs text-[#4B4D56] dark:text-[#98ABC9] print:text-[#5C5E66]">
          <div>
            <span className="font-semibold text-[#0A0A0C] dark:text-[#F5F7FB] print:text-[#0A0A0C]">
              techjournal
            </span>
            <span className="mx-2" aria-hidden="true">/</span>
            <span>{post.tags.slice(0, 4).join(' · ')}</span>
          </div>

          {!focusMode && (
            <div className="flex items-center gap-5 print:hidden kestrel-no-print">
              <button
                type="button"
                onClick={() => onToggleBookmark(post.slug)}
                className="inline-flex items-center gap-1.5 text-xs hover:text-[#0052FF] dark:hover:text-[#3B82F6] transition-colors cursor-pointer"
              >
                <Bookmark className={`w-3.5 h-3.5 ${isBookmarked ? 'fill-current text-[#0052FF] dark:text-[#3B82F6]' : ''}`} />
                <span>{isBookmarked ? 'Saved' : 'Bookmark'}</span>
              </button>
              <button
                type="button"
                onClick={() => void handlePrint()}
                disabled={printStatus === 'printing'}
                className="inline-flex items-center gap-1.5 text-xs hover:text-[#0052FF] dark:hover:text-[#3B82F6] disabled:opacity-60 transition-colors cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>{printStatus === 'saved' ? 'Saved PDF' : 'Print'}</span>
              </button>
              <button
                type="button"
                onClick={() => void handleDownloadPdf()}
                disabled={isExportingPdf}
                className="inline-flex items-center gap-1.5 text-xs hover:text-[#0052FF] dark:hover:text-[#3B82F6] disabled:opacity-60 transition-colors cursor-pointer"
              >
                <FileDown className="w-3.5 h-3.5" />
                <span>{isExportingPdf ? 'Exporting...' : 'Download PDF'}</span>
              </button>
            </div>
          )}
        </div>

        {(prevPost || nextPost) && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-6 border-t border-black/[0.10] dark:border-white/[0.12] print:hidden kestrel-no-print">
            {prevPost ? (
              <button
                type="button"
                onClick={() => onOpenArticle(prevPost.slug)}
                className="text-left group cursor-pointer"
              >
                <div className="flex items-center gap-1.5 text-xs font-mono text-[#5C5E66] dark:text-[#8E9099] mb-1">
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Newer Study</span>
                </div>
                <div className="font-display text-sm sm:text-base font-semibold text-[#0A0A0C] dark:text-[#F5F5F7] group-hover:text-[#0052FF] dark:group-hover:text-[#3B82F6] transition-colors">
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
                <div className="flex items-center sm:justify-end gap-1.5 text-xs font-mono text-[#5C5E66] dark:text-[#8E9099] mb-1">
                  <span>Older Study</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </div>
                <div className="font-display text-sm sm:text-base font-semibold text-[#0A0A0C] dark:text-[#F5F5F7] group-hover:text-[#0052FF] dark:group-hover:text-[#3B82F6] transition-colors">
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
