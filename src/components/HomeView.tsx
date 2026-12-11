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
    'OS-level containment for autonomous agents, kernel namespaces, eBPF performance profiling, and workstation hygiene.',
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
        <header className="pb-8 border-b border-black/[0.12] dark:border-white/[0.1] flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl">
            <p className={`text-xs font-mono font-semibold uppercase tracking-[0.06em] ${sectionColor.text} mb-2 tabular-nums`}>
              {filteredPosts.length} {filteredPosts.length === 1 ? 'Guide' : 'Guides'} · techjournal
            </p>
            <h1 className="font-display text-3xl sm:text-5xl font-bold leading-[1.06] tracking-[-0.03em] text-[#181A20] dark:text-[#C9D0DC] mb-3">
              {activeFilter}
            </h1>
            <p className="text-base leading-relaxed text-[#494D58] dark:text-[#AAB2C2]">
              {SECTION_DESCRIPTIONS[activeFilter] || 'In-depth playbooks solving real problems in the AI era.'}
            </p>
          </div>
          {!sectionOverride && (
            <button
              type="button"
              onClick={onResetTopic}
              className={`text-xs font-semibold ${sectionColor.text} hover:underline underline-offset-4 cursor-pointer`}
            >
              All Stories
            </button>
          )}
        </header>

        {lead ? (
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch pb-10 border-b border-black/[0.1] dark:border-white/[0.09]">
            <div className="lg:col-span-6 flex flex-col justify-between py-2">
              <div>
                <div className="flex items-center gap-2 text-xs text-[#616572] dark:text-[#7D8596] tabular-nums mb-4">
                  <span className={`font-mono font-semibold uppercase tracking-[0.06em] ${getSectionTheme(lead.section).text}`}>
                    {lead.section}
                  </span>
                  <span aria-hidden="true">/</span>
                  <time dateTime={lead.date}>{formatDisplayDate(lead.date)}</time>
                  <span aria-hidden="true">/</span>
                  <span>{computeReadingTimeMinutes(lead.body)} min read</span>
                </div>
                <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-[-0.026em] leading-[1.12] text-[#181A20] dark:text-[#C9D0DC] mb-4">
                  <button
                    type="button"
                    onClick={() => onOpenArticle(lead.slug)}
                    className="text-left hover:text-[#D91E4E] dark:hover:text-[#DF748E] transition-colors cursor-pointer"
                  >
                    {lead.title}
                  </button>
                </h2>
                <p className="text-base leading-relaxed text-[#494D58] dark:text-[#AAB2C2] mb-6">
                  {lead.summary}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => onOpenArticle(lead.slug)}
                  className="group inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold rounded-xl bg-[#181A20] text-[#FFFFFF] hover:bg-[#D91E4E] dark:bg-[#232734] dark:text-[#E2E8F2] dark:border dark:border-[#8E98E6]/35 dark:hover:border-[#DF748E] dark:hover:text-[#DF748E] transition-colors cursor-pointer"
                >
                  <span>Read Story</span>
                  <ArrowRight className="w-3.5 h-3.5 transition-transform duration-150 group-hover:translate-x-0.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onToggleBookmark(lead.slug)}
                  aria-label="Save article for later"
                  className="inline-flex items-center gap-1.5 px-3 py-2.5 text-xs font-medium rounded-xl border border-black/[0.1] dark:border-white/[0.1] bg-[#F7F7F5] dark:bg-[#191C23] text-[#494D58] dark:text-[#AAB2C2] hover:text-[#D91E4E] dark:hover:text-[#DF748E] cursor-pointer"
                >
                  <Bookmark
                    className={`w-3.5 h-3.5 ${
                      bookmarkedSlugs.includes(lead.slug)
                        ? 'fill-current text-[#D91E4E] dark:text-[#DF748E]'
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
                  className="block w-full h-full min-h-[240px] lg:min-h-[340px] overflow-hidden rounded-2xl bg-[#EEEEEC] dark:bg-[#191C23] border border-black/[0.08] dark:border-white/[0.08] group cursor-pointer"
                >
                  <ResilientImage
                    src={lead.coverImage}
                    alt={lead.coverAlt || lead.title}
                    fallbackLabel={lead.section}
                    className="w-full h-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.02]"
                  />
                </button>
              ) : (
                <div
                  className={`h-full min-h-[240px] rounded-2xl border ${getSectionTheme(lead.section).border} ${getSectionTheme(lead.section).softBg} p-7 flex flex-col justify-between`}
                >
                  <div className={`font-mono text-xs font-semibold ${getSectionTheme(lead.section).text}`}>
                    Field Telemetry · {lead.section}
                  </div>
                  {lead.specs && lead.specs.length > 0 ? (
                    <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 my-auto py-4">
                      {lead.specs.map((s) => (
                        <div key={s.label}>
                          <dt className="text-[11px] font-mono text-[#616572] dark:text-[#7D8596]">
                            {s.label}
                          </dt>
                          <dd className="text-sm font-semibold text-[#181A20] dark:text-[#C9D0DC] mt-0.5">
                            {s.value}
                          </dd>
                        </div>
                      ))}
                    </dl>
                  ) : (
                    <p className="text-sm font-mono text-[#616572] dark:text-[#AAB2C2]">
                      {lead.tags.join(' · ')}
                    </p>
                  )}
                  <div className="text-xs font-mono text-[#616572] dark:text-[#7D8596]">
                    techjournal · Field Guide
                  </div>
                </div>
              )}
            </div>
          </section>
        ) : (
          <div className="py-16 text-center rounded-2xl border border-black/[0.08] dark:border-white/[0.08] bg-[#F7F7F5] dark:bg-[#191C23]">
            <p className="text-sm text-[#616572] dark:text-[#AAB2C2]">
              No guides published in {activeFilter} yet.
            </p>
          </div>
        )}

        {rest.length > 0 && (
          <div className="divide-y divide-black/[0.08] dark:divide-white/[0.08]">
            {rest.map((post) => (
              <ArticleRow
                key={post.id}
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
      {/* Tier 1: Lead Story Split */}
      {leadPost && (
        <section
          aria-label="Featured story"
          className="relative overflow-hidden rounded-2xl p-6 sm:p-8 lg:p-10 border border-black/[0.1] dark:border-white/[0.1] bg-[#F7F7F5]/95 dark:bg-[#191C23]/95 dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]"
        >
          <div
            aria-hidden="true"
            className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-[#D91E4E] via-[#4F46E5] to-[#0E7490] dark:from-[#DF748E] dark:via-[#8E98E6] dark:to-[#54B4C7]"
          />
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-between py-1">
              <div>
                <div className="flex flex-wrap items-center gap-2 text-xs text-[#616572] dark:text-[#7D8596] tabular-nums mb-5">
                  <button
                    type="button"
                    onClick={() => onSelectTopic(leadPost.section)}
                    className={`inline-flex items-center gap-1.5 font-mono font-semibold uppercase tracking-[0.06em] ${getSectionTheme(leadPost.section).text} hover:underline underline-offset-4 cursor-pointer`}
                  >
                    <span>{leadPost.section}</span>
                  </button>
                  <span aria-hidden="true">/</span>
                  <time dateTime={leadPost.date}>{formatDisplayDate(leadPost.date)}</time>
                  <span aria-hidden="true">/</span>
                  <span>{computeReadingTimeMinutes(leadPost.body)} min read</span>
                </div>

                <h1 className="font-display text-3xl sm:text-4xl lg:text-[42px] font-bold leading-[1.06] tracking-[-0.03em] text-[#181A20] dark:text-[#C9D0DC] mb-5">
                  <button
                    type="button"
                    onClick={() => onOpenArticle(leadPost.slug)}
                    className="text-left hover:text-[#D91E4E] dark:hover:text-[#DF748E] transition-colors duration-150 cursor-pointer"
                  >
                    {leadPost.title}
                  </button>
                </h1>

                <p className="text-base sm:text-[17px] leading-relaxed text-[#494D58] dark:text-[#AAB2C2] max-w-xl mb-8">
                  {leadPost.summary}
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-5 border-t border-black/[0.08] dark:border-white/[0.08]">
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => onOpenArticle(leadPost.slug)}
                    className="group inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold rounded-xl bg-[#181A20] text-[#FFFFFF] hover:bg-[#D91E4E] dark:bg-[#232734] dark:text-[#E2E8F2] dark:border dark:border-[#8E98E6]/35 dark:hover:border-[#DF748E] dark:hover:text-[#DF748E] transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span>Read Guide</span>
                    <ArrowRight className="w-3.5 h-3.5 transition-transform duration-150 group-hover:translate-x-0.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onToggleBookmark(leadPost.slug)}
                    aria-pressed={bookmarkedSlugs.includes(leadPost.slug)}
                    className="inline-flex items-center gap-1.5 px-3 py-2.5 text-xs font-medium rounded-xl border border-black/[0.1] dark:border-white/[0.1] bg-[#FFFFFF] dark:bg-[#13151A] text-[#494D58] dark:text-[#AAB2C2] hover:text-[#D91E4E] dark:hover:text-[#DF748E] transition-colors cursor-pointer"
                  >
                    <Bookmark
                      className={`w-3.5 h-3.5 ${
                        bookmarkedSlugs.includes(leadPost.slug)
                          ? 'fill-current text-[#D91E4E] dark:text-[#DF748E]'
                          : ''
                      }`}
                    />
                    <span>{bookmarkedSlugs.includes(leadPost.slug) ? 'Saved' : 'Save'}</span>
                  </button>
                </div>
                <span className="text-xs font-mono text-[#616572] dark:text-[#7D8596] hidden sm:inline">
                  {leadPost.tags.slice(0, 3).join(' / ')}
                </span>
              </div>
            </div>

            <div className="lg:col-span-6 relative">
              <span aria-hidden="true" className="pointer-events-none absolute -top-1.5 -left-1.5 w-3 h-3 border-t-2 border-l-2 border-[#D91E4E]/60 dark:border-[#DF748E]/60 z-10" />
              <span aria-hidden="true" className="pointer-events-none absolute -bottom-1.5 -right-1.5 w-3 h-3 border-b-2 border-r-2 border-[#4F46E5]/60 dark:border-[#8E98E6]/60 z-10" />
              <button
                type="button"
                onClick={() => onOpenArticle(leadPost.slug)}
                className="block w-full h-full min-h-[260px] lg:min-h-[360px] overflow-hidden rounded-xl bg-[#EEEEEC] dark:bg-[#13151A] border border-black/[0.09] dark:border-white/[0.1] group cursor-pointer"
              >
                <ResilientImage
                  src={leadPost.coverImage}
                  alt={leadPost.coverAlt || leadPost.title}
                  fallbackLabel={leadPost.section}
                  className="w-full h-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.02]"
                />
              </button>
            </div>
          </div>
        </section>
      )}

      {/* Tier 2: Featured Problem-Solving Deep Dives */}
      {secondaryPosts.length > 0 && (
        <section aria-label="Featured deep dives" className="pb-14 border-b border-black/[0.11] dark:border-white/[0.09]">
          <div className="flex items-baseline justify-between mb-7">
            <h2 className="font-display text-2xl font-bold tracking-[-0.025em] text-[#181A20] dark:text-[#C9D0DC]">
              Solving Hard Problems in the AI Era
            </h2>
            <span className="text-xs font-mono uppercase tracking-[0.05em] text-[#4F46E5] dark:text-[#8E98E6]">
              Benchmarks · Playbooks
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {secondaryPosts.map((post) => {
              const color = getSectionTheme(post.section);
              const saved = bookmarkedSlugs.includes(post.slug);
              return (
                <article
                  key={post.id}
                  className="flex flex-col rounded-2xl overflow-hidden bg-[#F7F7F5]/95 dark:bg-[#191C23]/95 border border-black/[0.1] dark:border-white/[0.09] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] transition-all duration-200 hover:-translate-y-0.5 hover:border-black/[0.2] dark:hover:border-white/[0.18]"
                >
                  <button
                    type="button"
                    onClick={() => onOpenArticle(post.slug)}
                    className="aspect-[4/3] w-full overflow-hidden border-b border-black/[0.08] dark:border-white/[0.08] bg-[#EEEEEC] dark:bg-[#13151A] group cursor-pointer"
                  >
                    <ResilientImage
                      src={post.coverImage}
                      alt={post.coverAlt || post.title}
                      fallbackLabel={post.section}
                      className="w-full h-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.02]"
                    />
                  </button>

                  <div className="p-7 flex-1 flex flex-col justify-between">
                    <div>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[#616572] dark:text-[#7D8596] tabular-nums mb-3">
                        <button
                          type="button"
                          onClick={() => onSelectTopic(post.section)}
                          className={`inline-flex items-center gap-1.5 font-mono font-semibold uppercase tracking-[0.05em] ${color.text} hover:underline underline-offset-4 cursor-pointer`}
                        >
                          <span>{post.section}</span>
                        </button>
                        <span aria-hidden="true">/</span>
                        <time dateTime={post.date}>{formatDisplayDate(post.date)}</time>
                        <span aria-hidden="true">/</span>
                        <span>{computeReadingTimeMinutes(post.body)} min read</span>
                      </div>

                      <h3 className="font-display text-xl sm:text-[23px] font-bold leading-[1.2] tracking-[-0.022em] text-[#181A20] dark:text-[#C9D0DC] mb-3">
                        <button
                          type="button"
                          onClick={() => onOpenArticle(post.slug)}
                          className="text-left hover:text-[#D91E4E] dark:hover:text-[#DF748E] transition-colors cursor-pointer"
                        >
                          {post.title}
                        </button>
                      </h3>

                      <p className="text-sm leading-relaxed text-[#494D58] dark:text-[#AAB2C2] mb-6">
                        {post.summary}
                      </p>
                    </div>

                    <div className="pt-4 border-t border-black/[0.08] dark:border-white/[0.08] flex items-center justify-between text-xs">
                      <button
                        type="button"
                        onClick={() => onOpenArticle(post.slug)}
                        className={`font-semibold ${color.text} inline-flex items-center gap-1.5 hover:underline underline-offset-4 cursor-pointer`}
                      >
                        <span>Read guide</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onToggleBookmark(post.slug)}
                        aria-label={saved ? 'Remove bookmark' : 'Bookmark for later'}
                        className="inline-flex items-center gap-1 font-mono text-[#616572] dark:text-[#7D8596] hover:text-[#D91E4E] dark:hover:text-[#DF748E] transition-colors cursor-pointer"
                      >
                        <Bookmark className={`w-3.5 h-3.5 ${saved ? 'fill-current text-[#D91E4E] dark:text-[#DF748E]' : ''}`} />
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

      {/* Tier 3: Field Engineering Dispatches */}
      <section aria-label="More field guides">
        <div className="flex items-baseline justify-between pb-4 border-b border-black/[0.12] dark:border-white/[0.1]">
          <h2 className="font-display text-2xl font-bold tracking-[-0.025em] text-[#181A20] dark:text-[#C9D0DC]">
            Architecture, Security &amp; Engineering Playbooks
          </h2>
          <span className="text-xs font-mono text-[#616572] dark:text-[#7D8596] tabular-nums">
            {archivePosts.length} {archivePosts.length === 1 ? 'guide' : 'guides'}
          </span>
        </div>

        <div className="divide-y divide-black/[0.08] dark:divide-white/[0.08]">
          {archivePosts.map((post) => (
            <ArticleRow
              key={post.id}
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
  post,
  isBookmarked,
  onToggleBookmark,
  onOpenArticle,
}: {
  post: Post;
  isBookmarked: boolean;
  onToggleBookmark: (slug: string) => void;
  onOpenArticle: (slug: string) => void;
}) {
  const color = getSectionTheme(post.section);

  return (
    <article className="py-6 grid grid-cols-1 md:grid-cols-12 gap-3 md:gap-8 items-center group">
      <div className="md:col-span-3 flex items-center gap-2 text-xs text-[#616572] dark:text-[#7D8596] tabular-nums">
        <span className={`font-mono font-semibold uppercase tracking-[0.05em] ${color.text}`}>
          {post.section}
        </span>
        <span aria-hidden="true">/</span>
        <time dateTime={post.date}>{formatDisplayDate(post.date)}</time>
      </div>

      <div className="md:col-span-7">
        <h3 className="font-display text-lg sm:text-[19px] font-bold leading-[1.24] tracking-[-0.02em] text-[#181A20] dark:text-[#C9D0DC] mb-1.5">
          <button
            type="button"
            onClick={() => onOpenArticle(post.slug)}
            className="text-left group-hover:text-[#D91E4E] dark:group-hover:text-[#DF748E] transition-colors cursor-pointer"
          >
            {post.title}
          </button>
        </h3>
        <p className="text-sm leading-relaxed text-[#494D58] dark:text-[#AAB2C2]">{post.summary}</p>
      </div>

      <div className="md:col-span-2 flex items-center md:justify-end gap-3 text-xs font-mono text-[#616572] dark:text-[#7D8596] tabular-nums">
        <span>{computeReadingTimeMinutes(post.body)} min</span>
        <button
          type="button"
          onClick={() => onToggleBookmark(post.slug)}
          aria-label={isBookmarked ? 'Remove bookmark' : 'Save for later'}
          className="p-1.5 rounded-lg border border-black/[0.08] dark:border-white/[0.08] hover:border-[#D91E4E]/50 dark:hover:border-[#DF748E]/50 hover:text-[#D91E4E] dark:hover:text-[#DF748E] transition-colors cursor-pointer"
        >
          <Bookmark
            className={`w-3.5 h-3.5 ${
              isBookmarked ? 'fill-current text-[#D91E4E] dark:text-[#DF748E]' : ''
            }`}
          />
        </button>
      </div>
    </article>
  );
}
