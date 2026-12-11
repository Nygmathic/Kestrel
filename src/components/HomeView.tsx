import { ArrowRight, Bookmark } from 'lucide-react';
import { NavSection, Post } from '../types/blog';
import { computeReadingTimeMinutes, formatDisplayDate } from '../utils/hugoMarkdown';
import { getSectionTheme } from '../utils/sectionTheme';
import { ResilientImage } from './ResilientImage';
import { TopicFilter } from './UtilityBar';

interface HomeViewProps {
  posts: Post[];
  selectedTopic: TopicFilter;
  sectionOverride?: NavSection;
  bookmarkedSlugs: string[];
  onToggleBookmark: (slug: string) => void;
  onResetTopic: () => void;
  onOpenArticle: (slug: string) => void;
  onSelectTopic: (topic: TopicFilter) => void;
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

export function HomeView({
  posts,
  selectedTopic,
  sectionOverride,
  bookmarkedSlugs,
  onToggleBookmark,
  onResetTopic,
  onOpenArticle,
  onSelectTopic,
}: HomeViewProps) {
  const activeFilter = sectionOverride || selectedTopic;

  if (activeFilter !== 'All') {
    const filteredPosts =
      sectionOverride === 'Security'
        ? posts.filter((p) => p.section === 'Security' || p.section === 'Workflows')
        : posts.filter((p) => p.section === activeFilter);

    const lead = filteredPosts[0];
    const rest = filteredPosts.slice(1);
    const sectionColor =
      activeFilter in SECTION_DESCRIPTIONS
        ? getSectionTheme(activeFilter as Exclude<TopicFilter, 'All'>)
        : getSectionTheme('AI Systems');

    return (
      <div className="space-y-12">
        <header className="pb-8 border-b border-[#0F1419]/[0.14] dark:border-[#E6EDF5]/[0.14] flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl">
            <p className={`text-xs font-mono font-semibold uppercase tracking-[0.08em] ${sectionColor.text} mb-2 tabular-nums`}>
              {filteredPosts.length} {filteredPosts.length === 1 ? 'Study' : 'Studies'} · techjournal
            </p>
            <h1 className="font-display text-3xl sm:text-5xl font-semibold leading-[1.08] tracking-[-0.025em] text-[#0F1419] dark:text-[#E6EDF5] mb-3">
              {activeFilter}
            </h1>
            <p className="text-base leading-relaxed text-[#27303A] dark:text-[#B8C3D1]">
              {SECTION_DESCRIPTIONS[activeFilter] || 'In-depth monographs addressing practical engineering challenges.'}
            </p>
          </div>
          {!sectionOverride && (
            <button
              type="button"
              onClick={onResetTopic}
              className="text-xs font-medium text-[#1E40AF] dark:text-[#60A5FA] hover:underline underline-offset-4 cursor-pointer"
            >
              All Research
            </button>
          )}
        </header>

        {lead ? (
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch pb-12 border-b border-[#0F1419]/[0.10] dark:border-[#E6EDF5]/[0.10]">
            <div className="lg:col-span-6 flex flex-col justify-between py-1">
              <div>
                <div className="flex items-center gap-2 text-xs font-mono text-[#5B6573] dark:text-[#7D899B] tabular-nums mb-4">
                  <span className={`font-semibold uppercase tracking-[0.06em] ${getSectionTheme(lead.section).text}`}>
                    {lead.section}
                  </span>
                  <span aria-hidden="true">/</span>
                  <time dateTime={lead.date}>{formatDisplayDate(lead.date)}</time>
                  <span aria-hidden="true">/</span>
                  <span>{computeReadingTimeMinutes(lead.body)} min read</span>
                </div>
                <h2 className="font-display text-2xl sm:text-[34px] font-semibold tracking-[-0.025em] leading-[1.14] text-[#0F1419] dark:text-[#E6EDF5] mb-4">
                  <button
                    type="button"
                    onClick={() => onOpenArticle(lead.slug)}
                    className="text-left hover:text-[#1E40AF] dark:hover:text-[#60A5FA] transition-colors cursor-pointer"
                  >
                    {lead.title}
                  </button>
                </h2>
                <p className="text-base leading-relaxed text-[#27303A] dark:text-[#B8C3D1] mb-6">
                  {lead.summary}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => onOpenArticle(lead.slug)}
                  className="group inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold rounded-[4px] bg-[#0F1419] text-[#FAFAFB] hover:bg-[#1E40AF] dark:bg-[#E6EDF5] dark:text-[#0B0E14] dark:hover:bg-[#60A5FA] dark:hover:text-[#0B0E14] transition-colors cursor-pointer"
                >
                  <span>Read Monograph</span>
                  <ArrowRight className="w-3.5 h-3.5 transition-transform duration-150 group-hover:translate-x-0.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onToggleBookmark(lead.slug)}
                  aria-label="Save article for later"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-medium rounded-[4px] border border-[#0F1419]/[0.14] dark:border-[#E6EDF5]/[0.14] bg-transparent text-[#27303A] dark:text-[#B8C3D1] hover:border-[#0F1419]/35 dark:hover:border-[#E6EDF5]/35 cursor-pointer"
                >
                  <Bookmark
                    className={`w-3.5 h-3.5 ${
                      bookmarkedSlugs.includes(lead.slug)
                        ? 'fill-current text-[#1E40AF] dark:text-[#60A5FA]'
                        : ''
                    }`}
                  />
                  <span>{bookmarkedSlugs.includes(lead.slug) ? 'Saved' : 'Save'}</span>
                </button>
              </div>
            </div>
            <div className="lg:col-span-6">
              {lead.coverImage ? (
                <button
                  type="button"
                  onClick={() => onOpenArticle(lead.slug)}
                  className="block w-full h-full min-h-[240px] lg:min-h-[340px] overflow-hidden rounded-[4px] bg-[#EAECEF] dark:bg-[#111620] border border-[#0F1419]/[0.10] dark:border-[#E6EDF5]/[0.10] group cursor-pointer"
                >
                  <ResilientImage
                    src={lead.coverImage}
                    alt={lead.coverAlt || lead.title}
                    fallbackLabel={lead.section}
                    className="w-full h-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.015]"
                  />
                </button>
              ) : (
                <div className="h-full min-h-[240px] rounded-[4px] border border-[#0F1419]/[0.10] dark:border-[#E6EDF5]/[0.10] bg-[#F4F5F7] dark:bg-[#111620] p-7 flex flex-col justify-between">
                  <div className="font-mono text-xs font-medium text-[#5B6573] dark:text-[#7D899B]">
                    Technical Baseline · {lead.section}
                  </div>
                  {lead.specs && lead.specs.length > 0 ? (
                    <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 my-auto py-4">
                      {lead.specs.map((s) => (
                        <div key={s.label}>
                          <dt className="text-[11px] font-mono text-[#5B6573] dark:text-[#7D899B]">
                            {s.label}
                          </dt>
                          <dd className="text-sm font-medium text-[#0F1419] dark:text-[#E6EDF5] mt-0.5">
                            {s.value}
                          </dd>
                        </div>
                      ))}
                    </dl>
                  ) : (
                    <p className="text-sm font-mono text-[#5B6573] dark:text-[#B8C3D1]">
                      {lead.tags.join(' · ')}
                    </p>
                  )}
                  <div className="text-xs font-mono text-[#5B6573] dark:text-[#7D899B]">
                    techjournal · Reference Study
                  </div>
                </div>
              )}
            </div>
          </section>
        ) : (
          <div className="py-16 text-center rounded-[4px] border border-[#0F1419]/[0.10] dark:border-[#E6EDF5]/[0.10] bg-[#F4F5F7] dark:bg-[#111620]">
            <p className="text-sm text-[#5B6573] dark:text-[#7D899B]">
              No studies published in {activeFilter} yet.
            </p>
          </div>
        )}

        {rest.length > 0 && (
          <div className="divide-y divide-[#0F1419]/[0.10] dark:divide-[#E6EDF5]/[0.08]">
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
      </div>
    );
  }

  const leadPost = posts.find((p) => p.featured === 'lead') || posts[0];
  const secondaryPosts = posts
    .filter((p) => p.id !== leadPost?.id && p.featured === 'secondary')
    .slice(0, 2);
  const usedIds = new Set([leadPost?.id, ...secondaryPosts.map((p) => p.id)].filter(Boolean));
  const archivePosts = posts.filter((p) => !usedIds.has(p.id));

  return (
    <div className="space-y-14">
      {/* Tier 1: Lead Engineering Monograph */}
      {leadPost && (
        <section
          aria-label="Featured monograph"
          className="pt-6 pb-12 border-t-2 border-[#0F1419] dark:border-[#E6EDF5] border-b border-b-[#0F1419]/[0.12] dark:border-b-[#E6EDF5]/[0.12]"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-between py-1">
              <div>
                <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-[#5B6573] dark:text-[#7D899B] tabular-nums mb-5">
                  <span className="font-semibold text-[#0F1419] dark:text-[#E6EDF5]">01</span>
                  <span aria-hidden="true">/</span>
                  <button
                    type="button"
                    onClick={() => onSelectTopic(leadPost.section)}
                    className={`font-semibold uppercase tracking-[0.06em] ${getSectionTheme(leadPost.section).text} hover:underline underline-offset-4 cursor-pointer`}
                  >
                    {leadPost.section}
                  </button>
                  <span aria-hidden="true">/</span>
                  <time dateTime={leadPost.date}>{formatDisplayDate(leadPost.date)}</time>
                  <span aria-hidden="true">/</span>
                  <span>{computeReadingTimeMinutes(leadPost.body)} min read</span>
                </div>

                <h1 className="font-display text-3xl sm:text-4xl lg:text-[42px] font-semibold leading-[1.09] tracking-[-0.025em] text-[#0F1419] dark:text-[#E6EDF5] mb-5">
                  <button
                    type="button"
                    onClick={() => onOpenArticle(leadPost.slug)}
                    className="text-left hover:text-[#1E40AF] dark:hover:text-[#60A5FA] transition-colors duration-150 cursor-pointer"
                  >
                    {leadPost.title}
                  </button>
                </h1>

                <p className="text-base sm:text-[17px] leading-[1.66] text-[#27303A] dark:text-[#B8C3D1] max-w-xl mb-6">
                  {leadPost.summary}
                </p>

                {leadPost.specs && leadPost.specs.length > 0 && (
                  <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3 py-4 mb-6 border-y border-[#0F1419]/[0.08] dark:border-[#E6EDF5]/[0.08]">
                    {leadPost.specs.slice(0, 4).map((spec) => (
                      <div key={spec.label}>
                        <dt className="text-[10px] font-mono uppercase tracking-[0.08em] text-[#5B6573] dark:text-[#7D899B]">
                          {spec.label}
                        </dt>
                        <dd className="text-xs font-medium text-[#0F1419] dark:text-[#E6EDF5] mt-0.5 truncate">
                          {spec.value}
                        </dd>
                      </div>
                    ))}
                  </dl>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-4">
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => onOpenArticle(leadPost.slug)}
                    className="group inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold rounded-[4px] bg-[#0F1419] text-[#FAFAFB] hover:bg-[#1E40AF] dark:bg-[#E6EDF5] dark:text-[#0B0E14] dark:hover:bg-[#60A5FA] dark:hover:text-[#0B0E14] transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span>Read Monograph</span>
                    <ArrowRight className="w-3.5 h-3.5 transition-transform duration-150 group-hover:translate-x-0.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onToggleBookmark(leadPost.slug)}
                    aria-pressed={bookmarkedSlugs.includes(leadPost.slug)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-medium rounded-[4px] border border-[#0F1419]/[0.14] dark:border-[#E6EDF5]/[0.14] bg-transparent text-[#27303A] dark:text-[#B8C3D1] hover:border-[#0F1419]/35 dark:hover:border-[#E6EDF5]/35 transition-colors cursor-pointer"
                  >
                    <Bookmark
                      className={`w-3.5 h-3.5 ${
                        bookmarkedSlugs.includes(leadPost.slug)
                          ? 'fill-current text-[#1E40AF] dark:text-[#60A5FA]'
                          : ''
                      }`}
                    />
                    <span>{bookmarkedSlugs.includes(leadPost.slug) ? 'Saved' : 'Save'}</span>
                  </button>
                </div>
                <span className="text-xs font-mono text-[#5B6573] dark:text-[#7D899B] hidden sm:inline">
                  {leadPost.tags.slice(0, 3).join(' · ')}
                </span>
              </div>
            </div>

            <div className="lg:col-span-6">
              <button
                type="button"
                onClick={() => onOpenArticle(leadPost.slug)}
                className="block w-full h-full min-h-[260px] lg:min-h-[380px] overflow-hidden rounded-[4px] bg-[#EAECEF] dark:bg-[#111620] border border-[#0F1419]/[0.10] dark:border-[#E6EDF5]/[0.10] group cursor-pointer"
              >
                <ResilientImage
                  src={leadPost.coverImage}
                  alt={leadPost.coverAlt || leadPost.title}
                  fallbackLabel={leadPost.section}
                  className="w-full h-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.015]"
                />
              </button>
            </div>
          </div>
        </section>
      )}

      {/* Tier 2: Featured Architecture & Benchmark Studies */}
      {secondaryPosts.length > 0 && (
        <section
          aria-label="Featured engineering studies"
          className="pb-14 border-b border-[#0F1419]/[0.12] dark:border-[#E6EDF5]/[0.10]"
        >
          <div className="flex items-baseline justify-between mb-7">
            <h2 className="font-display text-2xl font-semibold tracking-[-0.02em] text-[#0F1419] dark:text-[#E6EDF5]">
              Systems Architecture &amp; Empirical Benchmarks
            </h2>
            <span className="text-xs font-mono uppercase tracking-[0.08em] text-[#5B6573] dark:text-[#7D899B]">
              Verified Playbooks
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 lg:gap-10">
            {secondaryPosts.map((post, idx) => {
              const color = getSectionTheme(post.section);
              const saved = bookmarkedSlugs.includes(post.slug);
              return (
                <article
                  key={post.id}
                  className="flex flex-col rounded-[4px] overflow-hidden bg-[#F4F5F7] dark:bg-[#111620] border border-[#0F1419]/[0.10] dark:border-[#E6EDF5]/[0.10] transition-colors duration-150 hover:border-[#0F1419]/25 dark:hover:border-[#E6EDF5]/25"
                >
                  <button
                    type="button"
                    onClick={() => onOpenArticle(post.slug)}
                    className="aspect-[4/3] w-full overflow-hidden border-b border-[#0F1419]/[0.08] dark:border-[#E6EDF5]/[0.08] bg-[#EAECEF] dark:bg-[#0B0E14] group cursor-pointer"
                  >
                    <ResilientImage
                      src={post.coverImage}
                      alt={post.coverAlt || post.title}
                      fallbackLabel={post.section}
                      className="w-full h-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.015]"
                    />
                  </button>

                  <div className="p-6 sm:p-7 flex-1 flex flex-col justify-between">
                    <div>
                      <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-[#5B6573] dark:text-[#7D899B] tabular-nums mb-3">
                        <span className="font-semibold text-[#0F1419] dark:text-[#E6EDF5]">
                          {String(idx + 2).padStart(2, '0')}
                        </span>
                        <span aria-hidden="true">/</span>
                        <button
                          type="button"
                          onClick={() => onSelectTopic(post.section)}
                          className={`font-semibold uppercase tracking-[0.06em] ${color.text} hover:underline underline-offset-4 cursor-pointer`}
                        >
                          {post.section}
                        </button>
                        <span aria-hidden="true">/</span>
                        <time dateTime={post.date}>{formatDisplayDate(post.date)}</time>
                        <span aria-hidden="true">/</span>
                        <span>{computeReadingTimeMinutes(post.body)} min</span>
                      </div>

                      <h3 className="font-display text-xl sm:text-[22px] font-semibold leading-[1.22] tracking-[-0.02em] text-[#0F1419] dark:text-[#E6EDF5] mb-3">
                        <button
                          type="button"
                          onClick={() => onOpenArticle(post.slug)}
                          className="text-left hover:text-[#1E40AF] dark:hover:text-[#60A5FA] transition-colors cursor-pointer"
                        >
                          {post.title}
                        </button>
                      </h3>

                      <p className="text-sm leading-relaxed text-[#27303A] dark:text-[#B8C3D1] mb-6">
                        {post.summary}
                      </p>
                    </div>

                    <div className="pt-4 border-t border-[#0F1419]/[0.08] dark:border-[#E6EDF5]/[0.08] flex items-center justify-between text-xs">
                      <button
                        type="button"
                        onClick={() => onOpenArticle(post.slug)}
                        className="font-semibold text-[#1E40AF] dark:text-[#60A5FA] inline-flex items-center gap-1.5 hover:underline underline-offset-4 cursor-pointer"
                      >
                        <span>Read study</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onToggleBookmark(post.slug)}
                        aria-label={saved ? 'Remove bookmark' : 'Bookmark for later'}
                        className="inline-flex items-center gap-1 font-mono text-[#5B6573] dark:text-[#7D899B] hover:text-[#1E40AF] dark:hover:text-[#60A5FA] transition-colors cursor-pointer"
                      >
                        <Bookmark className={`w-3.5 h-3.5 ${saved ? 'fill-current text-[#1E40AF] dark:text-[#60A5FA]' : ''}`} />
                        <span>{saved ? 'Saved' : 'Save'}</span>
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {/* Tier 3: Technical Research Index */}
      <section aria-label="Technical research index">
        <div className="flex items-baseline justify-between pb-4 border-b border-[#0F1419]/[0.14] dark:border-[#E6EDF5]/[0.12]">
          <h2 className="font-display text-2xl font-semibold tracking-[-0.02em] text-[#0F1419] dark:text-[#E6EDF5]">
            Technical Research Index
          </h2>
          <span className="text-xs font-mono text-[#5B6573] dark:text-[#7D899B] tabular-nums">
            {archivePosts.length} {archivePosts.length === 1 ? 'entry' : 'entries'}
          </span>
        </div>

        <div className="divide-y divide-[#0F1419]/[0.10] dark:divide-[#E6EDF5]/[0.08]">
          {archivePosts.map((post, idx) => (
            <ArticleRow
              key={post.id}
              indexLabel={String(idx + 4).padStart(2, '0')}
              post={post}
              isBookmarked={bookmarkedSlugs.includes(post.slug)}
              onToggleBookmark={onToggleBookmark}
              onOpenArticle={onOpenArticle}
            />
          ))}
        </div>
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

  return (
    <article className="py-6 grid grid-cols-1 md:grid-cols-12 gap-3 md:gap-8 items-center group">
      <div className="md:col-span-3 flex items-center gap-2 text-xs font-mono text-[#5B6573] dark:text-[#7D899B] tabular-nums">
        <span className="font-semibold text-[#0F1419] dark:text-[#E6EDF5]">{indexLabel}</span>
        <span aria-hidden="true">/</span>
        <span className={`font-semibold uppercase tracking-[0.05em] ${color.text}`}>
          {post.section}
        </span>
        <span aria-hidden="true">·</span>
        <time dateTime={post.date}>{formatDisplayDate(post.date)}</time>
      </div>

      <div className="md:col-span-7">
        <h3 className="font-display text-lg sm:text-[19px] font-semibold leading-[1.25] tracking-[-0.02em] text-[#0F1419] dark:text-[#E6EDF5] mb-1.5">
          <button
            type="button"
            onClick={() => onOpenArticle(post.slug)}
            className="text-left group-hover:text-[#1E40AF] dark:group-hover:text-[#60A5FA] transition-colors cursor-pointer"
          >
            {post.title}
          </button>
        </h3>
        <p className="text-sm leading-relaxed text-[#27303A] dark:text-[#B8C3D1]">{post.summary}</p>
      </div>

      <div className="md:col-span-2 flex items-center md:justify-end gap-3 text-xs font-mono text-[#5B6573] dark:text-[#7D899B] tabular-nums">
        <span>{computeReadingTimeMinutes(post.body)} min</span>
        <button
          type="button"
          onClick={() => onToggleBookmark(post.slug)}
          aria-label={isBookmarked ? 'Remove bookmark' : 'Save for later'}
          className="p-1.5 rounded-[4px] border border-[#0F1419]/[0.12] dark:border-[#E6EDF5]/[0.12] hover:border-[#1E40AF] dark:hover:border-[#60A5FA] hover:text-[#1E40AF] dark:hover:text-[#60A5FA] transition-colors cursor-pointer"
        >
          <Bookmark
            className={`w-3.5 h-3.5 ${
              isBookmarked ? 'fill-current text-[#1E40AF] dark:text-[#60A5FA]' : ''
            }`}
          />
        </button>
      </div>
    </article>
  );
}
