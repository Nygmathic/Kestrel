import { ReactNode } from 'react';
import { ArrowRight, ArrowUpRight, Bookmark, Cpu, Mail } from 'lucide-react';
import { LAB_GEAR_STACK } from '../data/labGear';
import { NavSection, Post, RouteView, TopicFilter } from '../types/blog';
import {
  DESK_MOC_CONFIG,
  getEffectiveGrowthStage,
  getGrowthStageMeta,
  getLastTendedDate,
} from '../utils/gardenGraph';
import { computeReadingTimeMinutes, formatDisplayDate } from '../utils/hugoMarkdown';
import { getSectionTheme } from '../utils/sectionTheme';
import { ResilientImage } from './ResilientImage';

const INLINE_TOPICS: TopicFilter[] = [
  'All',
  'AI Systems',
  'Engineering',
  'Linux',
  'Silicon',
  'Security',
  'Workflows',
];

interface HomeViewProps {
  posts: Post[];
  selectedTopic: TopicFilter;
  sectionOverride?: NavSection;
  bookmarkedSlugs: string[];
  onToggleBookmark: (slug: string) => void;
  onResetTopic: () => void;
  onOpenArticle: (slug: string) => void;
  onSelectTopic: (topic: TopicFilter) => void;
  onNavigate?: (route: RouteView) => void;
  newsletterSlot?: ReactNode;
  onJumpToNewsletter?: () => void;
}

const SECTION_DESCRIPTIONS: Record<string, string> = {
  'AI Systems':
    'Practical local inference math, LLM-assisted production reliability, and solving the real cost and latency bottlenecks of AI workloads.',
  Engineering:
    'Deterministic code verification gates, root-cause observability, and local-first software architecture built to outlast brittle cloud dependencies.',
  Linux:
    'OS-level containment for autonomous agents, kernel namespaces, Wayland compositor design, and workstation hygiene.',
  Silicon:
    'Memory bandwidth physics, prefill vs decode limits, and realistic hardware sizing beyond inflated NPU TOPS claims.',
  Security:
    'Cryptographic content provenance, passkey identity architecture, and defenses against synthetic phishing and deepfakes.',
  Workflows:
    'Resilient personal and team systems designed so human judgment stays sharp alongside modern AI tools.',
};

const DARK_ACCENT_TEXT: Record<string, string> = {
  'AI Systems': 'text-[#60A5FA]',
  Engineering: 'text-[#A5B4FC]',
  Linux: 'text-[#34D399]',
  Silicon: 'text-[#C084FC]',
  Security: 'text-[#E4E4E7]',
  Workflows: 'text-[#38BDF8]',
};

export function HomeView({
  posts,
  selectedTopic,
  sectionOverride,
  bookmarkedSlugs,
  onToggleBookmark,
  onResetTopic,
  onOpenArticle,
  onSelectTopic,
  onNavigate,
  newsletterSlot,
  onJumpToNewsletter,
}: HomeViewProps) {
  // Dedicated Desk Map of Content (MOC) portal when navigated via Topics menu / hash route
  if (sectionOverride) {
    const filteredPosts =
      sectionOverride === 'Security'
        ? posts.filter((p) => p.section === 'Security' || p.section === 'Workflows')
        : posts.filter((p) => p.section === sectionOverride);

    const moc = DESK_MOC_CONFIG[sectionOverride];
    const anchorPost =
      (moc && posts.find((p) => p.slug === moc.anchorSlug)) || filteredPosts[0];
    const lead = anchorPost || filteredPosts[0];
    const rest = filteredPosts.filter((p) => p.id !== lead?.id);
    const sectionColor = getSectionTheme(sectionOverride);
    const deskBenchRigs = LAB_GEAR_STACK.filter(
      (rig) =>
        rig.category === sectionOverride ||
        filteredPosts.some(
          (fp) => rig.reviewSlug === fp.slug || rig.relatedSlugs?.includes(fp.slug)
        )
    );

    const leadStage = lead ? getGrowthStageMeta(getEffectiveGrowthStage(lead)) : null;
    const leadUpdated = lead ? getLastTendedDate(lead) : null;

    return (
      <div className="space-y-16">
        <header className="pb-10 border-b border-black/[0.14] dark:border-white/[0.16] flex flex-wrap items-end justify-between gap-6">
          <div className="max-w-2xl">
            <p className={`text-xs font-mono font-semibold uppercase tracking-[0.12em] ${sectionColor.text} mb-2.5 tabular-nums`}>
              {filteredPosts.length} {filteredPosts.length === 1 ? 'Monograph' : 'Monographs'} · Editorial Desk
            </p>
            <h1 className="font-display text-3xl sm:text-5xl font-extrabold leading-[1.04] tracking-[-0.04em] text-[#0A0A0C] dark:text-[#F5F5F7] mb-3.5">
              {sectionOverride}
            </h1>
            <p className="font-serif text-[17px] sm:text-[18px] leading-[1.6] text-[#2C2D33] dark:text-[#D4D4D8]">
              {SECTION_DESCRIPTIONS[sectionOverride] || 'In-depth studies addressing practical engineering challenges.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onResetTopic}
            className="px-3.5 py-2 text-xs font-mono font-medium rounded-xl border border-[#0052FF]/25 bg-[#F4F7FF] text-[#0041CC] hover:bg-[#E6EEFF] hover:border-[#0052FF]/50 dark:border-white/[0.16] dark:bg-[#0D1B33] dark:text-[#F5F5F7] dark:hover:bg-[#132645] dark:hover:border-[#3B82F6] dark:hover:text-white transition-colors cursor-pointer"
          >
            &larr; Front Page
          </button>
        </header>

        {/* Swiss Hairline-Ruled Desk Dossier & Reading Sequence */}
        {moc && (
          <section
            aria-label={`${sectionOverride} learning sequence`}
            className="border border-black/[0.14] dark:border-white/[0.16] rounded-2xl overflow-hidden bg-[#F4F4F6] dark:bg-[#0D1B33]"
          >
            <div className="p-6 sm:p-7 flex flex-wrap items-baseline justify-between gap-4 border-b border-black/[0.12] dark:border-white/[0.14]">
              <div>
                <div className="text-[11px] font-mono font-semibold uppercase tracking-[0.14em] text-[#0052FF] dark:text-[#3B82F6] mb-1.5">
                  Recommended Reading Sequence
                </div>
                <p className="font-serif text-[15px] text-[#2C2D33] dark:text-[#D4D4D8] max-w-2xl leading-relaxed">
                  {moc.thesis}
                </p>
              </div>
              {lead && (
                <button
                  type="button"
                  onClick={() => onOpenArticle(lead.slug)}
                  className="inline-flex items-center gap-1.5 text-xs font-mono font-semibold uppercase tracking-[0.06em] text-[#0052FF] dark:text-[#3B82F6] hover:underline underline-offset-4 shrink-0 cursor-pointer"
                >
                  <span>Anchor Monograph</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <ol className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 divide-y md:divide-y-0 md:divide-x divide-black/[0.10] dark:divide-white/[0.12]">
              {moc.learningPath.map((step) => {
                const target = posts.find((p) => p.slug === step.slug);
                if (!target) return null;
                const stMeta = getGrowthStageMeta(getEffectiveGrowthStage(target));
                return (
                  <li
                    key={step.slug}
                    className="p-5 sm:p-6 flex flex-col justify-between gap-2.5 bg-white/60 dark:bg-[#071122]/55 hover:bg-white dark:hover:bg-[#10203B] transition-colors"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 text-[11px] font-mono tabular-nums mb-2.5">
                        <span className="font-semibold text-[#0A0A0C] dark:text-[#F5F5F7]">
                          {step.stepLabel}
                        </span>
                        <span
                          title={stMeta.description}
                          aria-label={stMeta.description}
                          className={`inline-block w-5 h-[3px] ${stMeta.barClass}`}
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => onOpenArticle(target.slug)}
                        className="text-left font-display text-[15px] font-bold leading-snug text-[#0A0A0C] dark:text-[#F5F5F7] hover:text-[#0052FF] dark:hover:text-[#3B82F6] transition-colors cursor-pointer"
                      >
                        {target.title}
                      </button>
                      <p className="text-xs text-[#5C5E66] dark:text-[#8E9099] leading-relaxed mt-1.5">
                        {step.rationale}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ol>
          </section>
        )}

        {lead ? (
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center pb-16 border-b border-black/[0.12] dark:border-white/[0.14]">
            <div className="lg:col-span-6 min-w-0 flex flex-col justify-between">
              <div>
                <div className="flex flex-wrap items-center gap-2.5 text-xs font-mono text-[#5C5E66] dark:text-[#8E9099] tabular-nums mb-4">
                  <span className="font-bold uppercase tracking-[0.08em] text-[#0A0A0C] dark:text-[#F5F5F7]">
                    Primary Anchor
                  </span>
                  <span aria-hidden="true">/</span>
                  {leadStage && (
                    <span
                      title={leadStage.description}
                      aria-label={leadStage.description}
                      className={`inline-block w-5 h-[3px] ${leadStage.barClass}`}
                    />
                  )}
                  <time dateTime={leadUpdated || lead.date}>
                    Updated {formatDisplayDate(leadUpdated || lead.date)}
                  </time>
                  <span aria-hidden="true">·</span>
                  <span>{computeReadingTimeMinutes(lead.body)} min read</span>
                </div>
                <h2 className="font-display text-2xl sm:text-[36px] font-extrabold tracking-[-0.035em] leading-[1.08] text-[#0A0A0C] dark:text-[#F5F5F7] mb-4">
                  <button
                    type="button"
                    onClick={() => onOpenArticle(lead.slug)}
                    className="text-left hover:text-[#0052FF] dark:hover:text-[#3B82F6] transition-colors cursor-pointer"
                  >
                    {lead.title}
                  </button>
                </h2>
                <p className="font-serif text-[17px] leading-[1.6] tracking-[-0.004em] text-[#2C2D33] dark:text-[#D4D4D8] mb-7">
                  {lead.summary}
                </p>
              </div>
              <div className="flex items-center gap-4">
                <button
                  type="button"
                  onClick={() => onOpenArticle(lead.slug)}
                  className="group inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold rounded-xl bg-[#0052FF] text-white hover:bg-[#0041CC] dark:bg-[#3B82F6] dark:text-white dark:hover:bg-[#2563EB] transition-colors cursor-pointer"
                >
                  <span>Read Anchor Study</span>
                  <ArrowRight className="w-3.5 h-3.5 transition-transform duration-150 group-hover:translate-x-0.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onToggleBookmark(lead.slug)}
                  aria-label="Save article for later"
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border text-xs font-medium transition-colors cursor-pointer ${
                    bookmarkedSlugs.includes(lead.slug)
                      ? 'border-[#0052FF] bg-[#E6EEFF] text-[#0041CC] hover:bg-[#DCE7FF] dark:border-[#3B82F6]/60 dark:bg-[#3B82F6]/20 dark:text-[#93C5FD] dark:hover:bg-[#3B82F6]/30'
                      : 'border-[#0052FF]/25 bg-[#F4F7FF] text-[#0041CC] hover:bg-[#E6EEFF] hover:border-[#0052FF]/50 dark:border-white/[0.14] dark:bg-[#0D1B33] dark:text-[#D4D4D8] dark:hover:bg-[#132645] dark:hover:border-[#3B82F6] dark:hover:text-white'
                  }`}
                >
                  <Bookmark
                    className={`w-3.5 h-3.5 ${
                      bookmarkedSlugs.includes(lead.slug)
                        ? 'fill-current text-[#0052FF] dark:text-[#3B82F6]'
                        : ''
                    }`}
                  />
                  <span>{bookmarkedSlugs.includes(lead.slug) ? 'Saved' : 'Save'}</span>
                </button>
              </div>
            </div>

            <div className="lg:col-span-6 min-w-0">
              <button
                type="button"
                onClick={() => onOpenArticle(lead.slug)}
                className="block w-full aspect-[16/10] overflow-hidden rounded-[4px] border border-black/[0.14] dark:border-white/[0.14] bg-[#F4F4F6] dark:bg-[#0D1B33] group cursor-pointer"
              >
                <ResilientImage
                  src={lead.coverImage}
                  alt={lead.coverAlt || lead.title}
                  variant="card"
                  priority
                  fallbackLabel={lead.section}
                  className="w-full h-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.02]"
                />
              </button>
            </div>
          </section>
        ) : (
          <div className="py-16 text-center border border-black/[0.12] dark:border-white/[0.14] rounded-2xl bg-[#F4F4F6] dark:bg-[#0D1B33]">
            <p className="text-sm text-[#5C5E66] dark:text-[#8E9099]">
              No studies published in {sectionOverride} yet.
            </p>
          </div>
        )}

        {rest.length > 0 && (
          <div className="divide-y divide-black/[0.10] dark:divide-white/[0.12] border-b border-black/[0.10] dark:border-white/[0.12]">
            {rest.map((post, idx) => (
              <ArticleRow
                key={post.id}
                indexLabel={String(idx + 2).padStart(2, '0')}
                post={post}
                isBookmarked={bookmarkedSlugs.includes(post.slug)}
                onToggleBookmark={onToggleBookmark}
                onOpenArticle={onOpenArticle}
              />
            ))}
          </div>
        )}

        {deskBenchRigs.length > 0 && (
          <section
            aria-label={`${sectionOverride} hardware verification bench`}
            className="pt-10 border-t border-black/[0.12] dark:border-white/[0.14] space-y-6"
          >
            <div className="flex flex-wrap items-baseline justify-between gap-4">
              <div className="flex items-center gap-2">
                <Cpu className="w-4 h-4 text-[#0052FF] dark:text-[#3B82F6]" />
                <h2 className="font-display text-lg font-bold tracking-[-0.02em] text-[#0A0A0C] dark:text-[#F5F5F7]">
                  Desk Test Bench Hardware
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onNavigate?.({ type: 'lab-gear' })}
                className="text-xs font-mono font-semibold text-[#0052FF] dark:text-[#3B82F6] hover:underline underline-offset-4 cursor-pointer"
              >
                Open Full Bench &rarr;
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 border border-black/[0.12] dark:border-white/[0.14] rounded-2xl overflow-hidden divide-y md:divide-y-0 md:divide-x divide-black/[0.10] dark:divide-white/[0.12]">
              {deskBenchRigs.map((rig) => (
                <div
                  key={rig.id}
                  className="p-5 space-y-1.5 bg-white dark:bg-[#071122]"
                >
                  <div className="text-[11px] font-mono uppercase tracking-[0.06em] text-[#5C5E66] dark:text-[#8E9099]">
                    {rig.role}
                  </div>
                  <div className="font-display text-base font-bold text-[#0A0A0C] dark:text-[#F5F5F7]">
                    {rig.name}
                  </div>
                  <div className="text-xs font-mono text-[#2C2D33] dark:text-[#D4D4D8]">
                    {rig.specs}
                  </div>
                  {rig.reviewSlug && (
                    <button
                      type="button"
                      onClick={() => onOpenArticle(rig.reviewSlug!)}
                      className="inline-flex items-center gap-1 pt-2 text-xs font-semibold text-[#0052FF] dark:text-[#3B82F6] hover:underline underline-offset-4 cursor-pointer"
                    >
                      <span>Primary Study</span>
                      <ArrowUpRight className="w-3 h-3" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    );
  }

  // Flagship Front-Page Swiss Broadsheet Composition
  const leadPost = posts.find((p) => p.featured === 'lead') || posts[0];
  const latestFeedPosts = posts.filter((p) => p.id !== leadPost?.id).slice(0, 4);

  const secondaryPosts = posts
    .filter((p) => p.id !== leadPost?.id && p.featured === 'secondary')
    .slice(0, 2);

  // Research Index shows remaining studies or topic-filtered subset
  const indexBasePosts =
    selectedTopic === 'All'
      ? posts.filter((p) => p.id !== leadPost?.id && !secondaryPosts.some((s) => s.id === p.id))
      : posts.filter((p) => p.section === selectedTopic);

  const leadStageMeta = leadPost ? getGrowthStageMeta(getEffectiveGrowthStage(leadPost)) : null;
  const leadLastUpdated = leadPost ? getLastTendedDate(leadPost) : '';

  // Dynamic research tracks built from series metadata
  const trackMap = new Map<string, { name: string; count: number; leadSlug: string; section: Post['section'] }>();
  for (const p of posts) {
    if (!p.series) continue;
    const existing = trackMap.get(p.series);
    if (existing) {
      existing.count += 1;
    } else {
      trackMap.set(p.series, { name: p.series, count: 1, leadSlug: p.slug, section: p.section });
    }
  }
  const researchTracks = Array.from(trackMap.values()).slice(0, 4);

  return (
    <div className="space-y-16">
      {/* Swiss Broadsheet Edition Strip */}
      <div className="border-y border-[#0A0A0C]/20 dark:border-white/[0.18] py-2.5 flex flex-wrap items-center justify-between gap-3 text-[11px] font-mono tracking-[0.1em] uppercase text-[#4B4D56] dark:text-[#989AA4] tabular-nums">
        <div className="flex items-center gap-2.5">
          <span aria-hidden="true" className="inline-block w-2 h-2 bg-[#E12D1B] dark:bg-[#FF5A47]" />
          <span className="font-bold text-[#0A0A0C] dark:text-[#F7F7F9]">
            Issue 2026
          </span>
          <span aria-hidden="true">/</span>
          <span>Systems · Silicon · Linux Architecture</span>
        </div>
        <div className="flex items-center gap-4">
          <span>{posts.length} Indexed Monographs</span>
          {onJumpToNewsletter && (
            <button
              type="button"
              onClick={onJumpToNewsletter}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-[#047857] hover:bg-[#065F46] text-white dark:bg-[#10B981] dark:hover:bg-[#34D399] dark:text-[#052E16] font-bold transition-colors cursor-pointer"
            >
              <Mail className="w-3 h-3" />
              <span>Subscribe</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => onNavigate?.({ type: 'archive' })}
            className="font-semibold text-[#0052FF] dark:text-[#3B82F6] hover:underline underline-offset-4 cursor-pointer"
          >
            Index &rarr;
          </button>
        </div>
      </div>

      {/* Band 1: Swiss Asymmetric Broadsheet Split (8-Col Lead + 4-Col Dispatches Rail) */}
      {leadPost && (
        <section
          aria-label="Front page cover story and latest dispatches"
          className="pb-14 border-b border-[#0A0A0C]/16 dark:border-white/[0.18]"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-0 items-stretch">
            {/* Columns 1-8: Monumental Lead Feature */}
            <div className="lg:col-span-8 min-w-0 lg:pr-10 lg:border-r lg:border-[#0A0A0C]/15 dark:lg:border-white/[0.16] flex flex-col justify-between">
              <div>
                <div className="flex flex-wrap items-center gap-2.5 text-xs font-mono text-[#5C5E66] dark:text-[#8E9099] tabular-nums mb-4">
                  <span className="font-bold uppercase tracking-[0.08em] text-[#0A0A0C] dark:text-[#F5F5F7]">
                    Cover Story
                  </span>
                  <span aria-hidden="true">/</span>
                  <button
                    type="button"
                    onClick={() => onNavigate?.({ type: 'section', section: leadPost.section })}
                    className={`font-semibold uppercase tracking-[0.06em] ${getSectionTheme(leadPost.section).text} hover:underline underline-offset-4 cursor-pointer`}
                  >
                    {leadPost.section}
                  </button>
                  {leadStageMeta && (
                    <span
                      title={leadStageMeta.description}
                      aria-label={leadStageMeta.description}
                      className={`inline-block w-5 h-[3px] ${leadStageMeta.barClass}`}
                    />
                  )}
                  <time dateTime={leadLastUpdated}>
                    Updated {formatDisplayDate(leadLastUpdated)}
                  </time>
                  <span aria-hidden="true">·</span>
                  <span>{computeReadingTimeMinutes(leadPost.body)} min read</span>
                </div>

                <h1 className="font-display text-[32px] sm:text-[42px] lg:text-[48px] font-extrabold leading-[1.03] tracking-[-0.04em] text-[#0A0A0C] dark:text-[#F5F5F7] mb-4 max-w-3xl">
                  <button
                    type="button"
                    onClick={() => onOpenArticle(leadPost.slug)}
                    className="text-left hover:text-[#0052FF] dark:hover:text-[#3B82F6] transition-colors duration-150 cursor-pointer"
                  >
                    {leadPost.title}
                  </button>
                </h1>

                <p className="font-serif text-[17px] sm:text-[18.5px] leading-[1.58] tracking-[-0.004em] text-[#2C2D33] dark:text-[#D4D4D8] max-w-2xl mb-7">
                  {leadPost.summary}
                </p>

                <button
                  type="button"
                  onClick={() => onOpenArticle(leadPost.slug)}
                  className="relative block w-full aspect-[16/9] overflow-hidden rounded-[2px] border border-[#0A0A0C]/18 dark:border-white/[0.18] bg-[#F6F7F9] dark:bg-[#0D1B33] group cursor-pointer mb-7 ring-1 ring-inset ring-black/10 dark:ring-white/10"
                >
                  <ResilientImage
                    src={leadPost.coverImage}
                    alt={leadPost.coverAlt || leadPost.title}
                    variant="hero"
                    priority
                    fallbackLabel={leadPost.section}
                    className="w-full h-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.015]"
                  />
                </button>
              </div>

              <div>
                {leadPost.specs && leadPost.specs.length > 0 && (
                  <dl className="grid grid-cols-2 sm:grid-cols-4 border border-[#0A0A0C]/16 dark:border-white/[0.16] rounded-2xl overflow-hidden divide-x divide-y sm:divide-y-0 divide-[#0A0A0C]/12 dark:divide-white/[0.14] bg-[#F6F7F9] dark:bg-[#0D1B33] mb-5">
                    {leadPost.specs.slice(0, 4).map((spec) => (
                      <div key={spec.label} className="px-4 py-3.5 min-w-0">
                        <dt className="text-[10px] font-mono font-semibold uppercase tracking-[0.08em] text-[#4B4D56] dark:text-[#989AA4] truncate">
                          {spec.label}
                        </dt>
                        <dd className="text-xs font-semibold text-[#0A0A0C] dark:text-[#F7F7F9] mt-1 truncate tabular-nums">
                          {spec.value}
                        </dd>
                      </div>
                    ))}
                  </dl>
                )}

                <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
                  <div className="flex items-center gap-3.5">
                    <button
                      type="button"
                      onClick={() => onOpenArticle(leadPost.slug)}
                      className="group inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold rounded-xl bg-[#0052FF] text-white hover:bg-[#0041CC] dark:bg-[#3B82F6] dark:text-white dark:hover:bg-[#2563EB] transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <span>Read Cover Story</span>
                      <ArrowRight className="w-3.5 h-3.5 transition-transform duration-150 group-hover:translate-x-0.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleBookmark(leadPost.slug)}
                      aria-pressed={bookmarkedSlugs.includes(leadPost.slug)}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border text-xs font-medium transition-colors cursor-pointer ${
                        bookmarkedSlugs.includes(leadPost.slug)
                          ? 'border-[#0052FF] bg-[#E6EEFF] text-[#0041CC] hover:bg-[#DCE7FF] dark:border-[#3B82F6]/60 dark:bg-[#3B82F6]/20 dark:text-[#93C5FD] dark:hover:bg-[#3B82F6]/30'
                          : 'border-[#0052FF]/30 bg-[#F4F7FF] text-[#0041CC] hover:bg-[#E6EEFF] hover:border-[#0052FF]/55 dark:border-white/[0.16] dark:bg-[#0D1B33] dark:text-[#D4DFEE] dark:hover:bg-[#132645] dark:hover:border-[#3B82F6] dark:hover:text-white'
                      }`}
                    >
                      <Bookmark
                        className={`w-3.5 h-3.5 ${
                          bookmarkedSlugs.includes(leadPost.slug)
                            ? 'fill-current text-[#0052FF] dark:text-[#3B82F6]'
                            : ''
                        }`}
                      />
                      <span>{bookmarkedSlugs.includes(leadPost.slug) ? 'Saved' : 'Save'}</span>
                    </button>
                  </div>
                  <span className="text-xs font-mono text-[#5C5E66] dark:text-[#8E9099] hidden sm:inline">
                    {leadPost.tags.slice(0, 3).join(' · ')}
                  </span>
                </div>
              </div>
            </div>

            {/* Columns 9-12: The Latest Editorial Dispatches Rail */}
            <aside
              aria-label="Latest engineering stories"
              className="lg:col-span-4 min-w-0 lg:pl-8 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-baseline justify-between pt-2.5 pb-3 border-t-2 border-b border-t-[#0052FF] dark:border-t-[#3B82F6] border-b-[#0A0A0C]/16 dark:border-b-white/[0.16]">
                  <h2 className="font-display text-xs font-extrabold uppercase tracking-[0.14em] text-[#0A0A0C] dark:text-[#F7F7F9]">
                    The Latest
                  </h2>
                  <button
                    type="button"
                    onClick={() => onNavigate?.({ type: 'archive' })}
                    className="text-xs font-mono font-medium text-[#4B4D56] dark:text-[#989AA4] hover:text-[#0052FF] dark:hover:text-[#3B82F6] transition-colors cursor-pointer"
                  >
                    Full Archive &rarr;
                  </button>
                </div>

                <div className="divide-y divide-[#0A0A0C]/12 dark:divide-white/[0.14]">
                  {latestFeedPosts.map((item, idx) => {
                    const color = getSectionTheme(item.section);
                    const saved = bookmarkedSlugs.includes(item.slug);
                    const stageMeta = getGrowthStageMeta(getEffectiveGrowthStage(item));
                    const updatedDate = getLastTendedDate(item);
                    return (
                      <article
                        key={item.id}
                        className="py-4 px-2.5 -mx-2.5 rounded-xl hover:bg-[#F3F5FA] dark:hover:bg-[#10203B] transition-colors group"
                      >
                        <div className="flex items-center justify-between gap-2 text-[11px] font-mono text-[#4B4D56] dark:text-[#989AA4] tabular-nums mb-1.5">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <span className="font-bold text-[#0A0A0C] dark:text-[#F7F7F9]">
                              {String(idx + 2).padStart(2, '0')}
                            </span>
                            <span aria-hidden="true">/</span>
                            <button
                              type="button"
                              onClick={() => onNavigate?.({ type: 'section', section: item.section })}
                              className={`font-semibold uppercase tracking-[0.06em] ${color.text} hover:underline underline-offset-4 truncate cursor-pointer`}
                            >
                              {item.section}
                            </button>
                          </div>
                          <span
                            title={stageMeta.description}
                            aria-label={stageMeta.description}
                            className={`inline-block w-4 h-[3px] shrink-0 ${stageMeta.barClass}`}
                          />
                        </div>

                        <h3 className="font-display text-[16px] font-bold leading-[1.26] tracking-[-0.02em] text-[#0A0A0C] dark:text-[#F7F7F9] mb-1.5">
                          <button
                            type="button"
                            onClick={() => onOpenArticle(item.slug)}
                            className="text-left group-hover:text-[#0052FF] dark:group-hover:text-[#3B82F6] transition-colors cursor-pointer"
                          >
                            {item.title}
                          </button>
                        </h3>

                        <p className="font-serif text-[13px] leading-[1.52] text-[#4B4D56] dark:text-[#A4A7B2] line-clamp-2 mb-2.5">
                          {item.summary}
                        </p>

                        <div className="flex items-center justify-between text-[11px] font-mono text-[#4B4D56] dark:text-[#989AA4]">
                          <time dateTime={updatedDate}>
                            {formatDisplayDate(updatedDate)} · {computeReadingTimeMinutes(item.body)}m
                          </time>
                          <button
                            type="button"
                            onClick={() => onToggleBookmark(item.slug)}
                            aria-label={saved ? 'Remove bookmark' : 'Save for later'}
                            className="inline-flex items-center gap-1 hover:text-[#0052FF] dark:hover:text-[#3B82F6] transition-colors cursor-pointer"
                          >
                            <Bookmark className={`w-3 h-3 ${saved ? 'fill-current text-[#0052FF] dark:text-[#3B82F6]' : ''}`} />
                            <span>{saved ? 'Saved' : 'Save'}</span>
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </div>

              <div className="pt-4 mt-2 border-t border-[#0A0A0C]/16 dark:border-white/[0.16] flex items-center justify-between text-xs font-mono">
                <button
                  type="button"
                  onClick={() => onNavigate?.({ type: 'lab-gear' })}
                  className="font-semibold text-[#0A0A0C] dark:text-[#F7F7F9] hover:text-[#0052FF] dark:hover:text-[#3B82F6] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <span>Test Bench</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate?.({ type: 'series' })}
                  className="font-medium text-[#4B4D56] dark:text-[#989AA4] hover:text-[#0A0A0C] dark:hover:text-[#F7F7F9] transition-colors cursor-pointer"
                >
                  Series &rarr;
                </button>
              </div>
            </aside>
          </div>
        </section>
      )}

      {/* Prominent Front-Page Newsletter Subscription Band */}
      {newsletterSlot}

      {/* Band 2: High-Contrast Swiss Obsidian Gallery (Special Benchmark Reports) */}
      {secondaryPosts.length > 0 && (
        <section
          aria-label="Special architecture and benchmark studies"
          className="rounded-2xl border border-white/[0.16] bg-[#09152B] dark:bg-[#0D1B33] text-[#F3F6FC] px-6 sm:px-10 py-10 sm:py-12"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-4 pb-6 border-b border-white/[0.16]">
            <div>
              <p className="text-[11px] font-mono font-semibold uppercase tracking-[0.14em] text-[#60A5FA] mb-1.5">
                Special Reports
              </p>
              <h2 className="font-display text-2xl sm:text-[30px] font-extrabold tracking-[-0.03em] text-[#F7F7F9]">
                Architecture &amp; Empirical Benchmarks
              </h2>
            </div>
            <span className="text-xs font-mono uppercase tracking-[0.08em] text-[#A4A7B2]">
              Verified Engineering Playbooks
            </span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 divide-y lg:divide-y-0 lg:divide-x divide-white/[0.14] pt-8">
            {secondaryPosts.map((post, idx) => {
              const saved = bookmarkedSlugs.includes(post.slug);
              const accentClass = DARK_ACCENT_TEXT[post.section] || 'text-[#60A5FA]';
              const stageMeta = getGrowthStageMeta(getEffectiveGrowthStage(post));
              const updatedDate = getLastTendedDate(post);

              return (
                <article
                  key={post.id}
                  className={`group flex flex-col justify-between ${
                    idx === 0 ? 'pb-8 lg:pb-0 lg:pr-10' : 'pt-8 lg:pt-0 lg:pl-10'
                  }`}
                >
                  <div>
                    <button
                      type="button"
                      onClick={() => onOpenArticle(post.slug)}
                      className="block w-full aspect-[16/10] overflow-hidden rounded-[2px] border border-white/[0.18] bg-[#122340] mb-6 cursor-pointer"
                    >
                      <ResilientImage
                        src={post.coverImage}
                        alt={post.coverAlt || post.title}
                        variant="card"
                        fallbackLabel={post.section}
                        className="w-full h-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.02]"
                      />
                    </button>

                    <div className="flex flex-wrap items-center gap-2.5 text-xs font-mono text-[#9CA3AF] tabular-nums mb-3">
                      <span className="font-bold text-[#F5F5F7]">
                        {String(idx + 2).padStart(2, '0')}
                      </span>
                      <span aria-hidden="true">/</span>
                      <button
                        type="button"
                        onClick={() => onNavigate?.({ type: 'section', section: post.section })}
                        className={`font-semibold uppercase tracking-[0.06em] ${accentClass} hover:underline underline-offset-4 cursor-pointer`}
                      >
                        {post.section}
                      </button>
                      <span
                        title={stageMeta.description}
                        aria-label={stageMeta.description}
                        className={`inline-block w-4 h-[3px] ${stageMeta.barClass}`}
                      />
                      <time dateTime={updatedDate}>Updated {formatDisplayDate(updatedDate)}</time>
                      <span aria-hidden="true">·</span>
                      <span>{computeReadingTimeMinutes(post.body)} min read</span>
                    </div>

                    <h3 className="font-display text-xl sm:text-[26px] font-bold leading-[1.14] tracking-[-0.028em] text-[#F5F5F7] mb-3">
                      <button
                        type="button"
                        onClick={() => onOpenArticle(post.slug)}
                        className="text-left group-hover:text-[#60A5FA] transition-colors cursor-pointer"
                      >
                        {post.title}
                      </button>
                    </h3>

                    <p className="font-serif text-[15px] sm:text-[16px] leading-[1.62] tracking-[-0.003em] text-[#D1D5DB] mb-6">
                      {post.summary}
                    </p>
                  </div>

                  <div className="flex items-center justify-between pt-4 border-t border-white/[0.12] text-xs">
                    <button
                      type="button"
                      onClick={() => onOpenArticle(post.slug)}
                      className="font-semibold text-[#60A5FA] inline-flex items-center gap-1.5 hover:underline underline-offset-4 cursor-pointer"
                    >
                      <span>Read full study</span>
                      <ArrowRight className="w-3.5 h-3.5 transition-transform duration-150 group-hover:translate-x-0.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleBookmark(post.slug)}
                      aria-label={saved ? 'Remove bookmark' : 'Bookmark for later'}
                      className="inline-flex items-center gap-1.5 font-medium text-[#9CA3AF] hover:text-[#F5F5F7] transition-colors cursor-pointer"
                    >
                      <Bookmark className={`w-3.5 h-3.5 ${saved ? 'fill-current text-[#60A5FA]' : ''}`} />
                      <span>{saved ? 'Saved' : 'Save'}</span>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {/* Band 3: Swiss Ruled Research Tracks Matrix */}
      {researchTracks.length > 0 && (
        <section aria-label="Curated multi-part research tracks">
          <div className="flex items-baseline justify-between pb-3.5 mb-0">
            <h2 className="font-display text-lg font-extrabold tracking-[-0.02em] text-[#0A0A0C] dark:text-[#F5F5F7]">
              Curated Research Tracks
            </h2>
            <button
              type="button"
              onClick={() => onNavigate?.({ type: 'series' })}
              className="text-xs font-mono font-semibold text-[#0052FF] dark:text-[#3B82F6] hover:underline underline-offset-4 cursor-pointer"
            >
              All Series &rarr;
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border border-[#0A0A0C]/16 dark:border-white/[0.16] rounded-2xl overflow-hidden divide-y sm:divide-y-0 sm:divide-x divide-[#0A0A0C]/14 dark:divide-white/[0.14]">
            {researchTracks.map((track, tIdx) => (
              <button
                key={track.name}
                type="button"
                onClick={() => onNavigate?.({ type: 'series' })}
                className="group text-left p-5 hover:bg-[#F3F5FA] dark:hover:bg-[#10203B] transition-colors cursor-pointer"
              >
                <div className="flex items-center justify-between text-[11px] font-mono text-[#4B4D56] dark:text-[#989AA4] tabular-nums mb-2.5">
                  <span className="font-bold text-[#0052FF] dark:text-[#3B82F6]">
                    {String(tIdx + 1).padStart(2, '0')}
                  </span>
                  <span>
                    {track.count} {track.count === 1 ? 'study' : 'studies'}
                  </span>
                </div>
                <div className="font-display text-base font-bold leading-snug text-[#0A0A0C] dark:text-[#F7F7F9] group-hover:text-[#0052FF] dark:group-hover:text-[#3B82F6] transition-colors">
                  {track.name}
                </div>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Band 4: Clean Underlined Swiss Research Index */}
      <section id="research-index" aria-label="Technical research index">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#0A0A0C]/18 dark:border-white/[0.18]">
          <div className="flex items-baseline gap-3 pb-3">
            <h2 className="font-display text-2xl sm:text-[28px] font-extrabold tracking-[-0.03em] text-[#0A0A0C] dark:text-[#F7F7F9]">
              Research Index
            </h2>
            <span className="text-xs font-mono text-[#4B4D56] dark:text-[#989AA4] tabular-nums">
              {indexBasePosts.length} {indexBasePosts.length === 1 ? 'entry' : 'entries'}
            </span>
          </div>

          <div
            role="tablist"
            aria-label="Filter research index by topic"
            className="flex items-center gap-6 overflow-x-auto"
          >
            {INLINE_TOPICS.map((topic) => {
              const isCurrent = selectedTopic === topic;
              return (
                <button
                  key={topic}
                  type="button"
                  role="tab"
                  aria-selected={isCurrent}
                  onClick={() => onSelectTopic(topic)}
                  className={`relative pb-3 text-xs whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    isCurrent
                      ? 'font-bold text-[#0A0A0C] dark:text-[#F7F7F9]'
                      : 'font-medium text-[#4B4D56] dark:text-[#989AA4] hover:text-[#0A0A0C] dark:hover:text-[#F7F7F9]'
                  }`}
                >
                  {topic}
                  {isCurrent && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-0 bottom-0 h-[2px] bg-[#0052FF] dark:bg-[#3B82F6]"
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {indexBasePosts.length > 0 ? (
          <div className="divide-y divide-[#0A0A0C]/12 dark:divide-white/[0.14] border-b border-[#0A0A0C]/14 dark:border-white/[0.14]">
            {indexBasePosts.map((post, idx) => (
              <ArticleRow
                key={post.id}
                indexLabel={String(idx + 1).padStart(2, '0')}
                post={post}
                isBookmarked={bookmarkedSlugs.includes(post.slug)}
                onToggleBookmark={onToggleBookmark}
                onOpenArticle={onOpenArticle}
              />
            ))}
          </div>
        ) : (
          <div className="py-12 text-center">
            <p className="text-sm text-[#4B4D56] dark:text-[#989AA4]">
              No studies published in {selectedTopic} yet.
            </p>
          </div>
        )}
      </section>
    </div>
  );
}

function ArticleRow({
  indexLabel,
  post,
  isBookmarked,
  onToggleBookmark,
  onOpenArticle,
}: {
  indexLabel: string;
  post: Post;
  isBookmarked: boolean;
  onToggleBookmark: (slug: string) => void;
  onOpenArticle: (slug: string) => void;
}) {
  const color = getSectionTheme(post.section);
  const stageMeta = getGrowthStageMeta(getEffectiveGrowthStage(post));
  const updatedDate = getLastTendedDate(post);

  return (
    <article className="py-6 px-2.5 -mx-2.5 rounded-xl hover:bg-[#F3F5FA] dark:hover:bg-[#10203B] transition-colors grid grid-cols-1 md:grid-cols-12 gap-4 md:gap-7 items-center group">
      <div className="md:col-span-3 min-w-0 space-y-1.5 text-xs font-mono text-[#4B4D56] dark:text-[#989AA4] tabular-nums">
        <div className="flex items-center gap-2">
          <span className="font-bold text-[#0A0A0C] dark:text-[#F7F7F9]">{indexLabel}</span>
          <span aria-hidden="true">/</span>
          <span className={`font-semibold uppercase tracking-[0.06em] ${color.text}`}>
            {post.section}
          </span>
        </div>
        <div className="flex items-center gap-2.5 text-[11px]">
          <span
            title={stageMeta.description}
            aria-label={stageMeta.description}
            className={`inline-block w-5 h-[3px] shrink-0 ${stageMeta.barClass}`}
          />
          <time dateTime={updatedDate}>Updated {formatDisplayDate(updatedDate)}</time>
        </div>
      </div>

      <div className="md:col-span-6 min-w-0">
        <h3 className="font-display text-lg sm:text-[20px] font-bold leading-[1.22] tracking-[-0.022em] text-[#0A0A0C] dark:text-[#F7F7F9] mb-1.5">
          <button
            type="button"
            onClick={() => onOpenArticle(post.slug)}
            className="text-left group-hover:text-[#0052FF] dark:group-hover:text-[#3B82F6] transition-colors cursor-pointer"
          >
            {post.title}
          </button>
        </h3>
        <p className="font-serif text-[15px] leading-[1.58] tracking-[-0.003em] text-[#232429] dark:text-[#D8DAE0]">{post.summary}</p>
      </div>

      <div className="md:col-span-2 min-w-0 hidden md:block">
        <button
          type="button"
          onClick={() => onOpenArticle(post.slug)}
          className="block w-full aspect-[16/10] overflow-hidden rounded-[2px] border border-[#0A0A0C]/16 dark:border-white/[0.16] bg-[#F6F7F9] dark:bg-[#0D1B33] cursor-pointer"
        >
          <ResilientImage
            src={post.coverImage}
            alt={post.coverAlt || post.title}
            variant="thumb"
            fallbackLabel={post.section}
            className="w-full h-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
          />
        </button>
      </div>

      <div className="md:col-span-1 flex items-center md:justify-end gap-3 text-xs font-mono text-[#5C5E66] dark:text-[#8E9099] tabular-nums">
        <span>{computeReadingTimeMinutes(post.body)}m</span>
        <button
          type="button"
          onClick={() => onToggleBookmark(post.slug)}
          aria-label={isBookmarked ? 'Remove bookmark' : 'Save for later'}
          className="p-1.5 rounded-lg border border-transparent hover:bg-[#E6EEFF] hover:border-black/[0.12] dark:hover:bg-[#132645] dark:hover:border-white/[0.14] hover:text-[#0052FF] dark:hover:text-[#60A5FA] transition-colors cursor-pointer"
        >
          <Bookmark
            className={`w-3.5 h-3.5 ${
              isBookmarked ? 'fill-current text-[#0052FF] dark:text-[#3B82F6]' : ''
            }`}
          />
        </button>
      </div>
    </article>
  );
}
