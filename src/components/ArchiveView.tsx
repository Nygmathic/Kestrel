import { useMemo, useState } from 'react';
import { Bookmark, Download, Rss } from 'lucide-react';
import { Post, TopicCategory } from '../types/blog';
import {
  getEffectiveGrowthStage,
  getGrowthStageMeta,
  getLastTendedDate,
} from '../utils/gardenGraph';
import {
  computeReadingTimeMinutes,
  computeWordCount,
  formatShortDate,
} from '../utils/hugoMarkdown';
import { getSectionTheme } from '../utils/sectionTheme';

interface ArchiveViewProps {
  posts: Post[];
  bookmarkedSlugs: string[];
  onToggleBookmark: (slug: string) => void;
  onOpenArticle: (slug: string) => void;
  onEditDraft?: (slug: string) => void;
}

const FEED_SECTIONS: ('All' | TopicCategory)[] = [
  'All',
  'AI Systems',
  'Engineering',
  'Linux',
  'Silicon',
  'Security',
  'Workflows',
];

function buildSectionRssXml(section: 'All' | TopicCategory, posts: Post[]): string {
  const list = (section === 'All' ? posts : posts.filter((p) => p.section === section))
    .filter((p) => !p.draft)
    .slice(0, 12);

  const items = list
    .map(
      (p) => `    <item>
      <title>${p.title.replace(/&/g, '&amp;')}</title>
      <link>https://techjournal.dev/posts/${p.date.slice(0, 4)}/${p.slug}/</link>
      <pubDate>${new Date(`${p.date}T08:00:00Z`).toUTCString()}</pubDate>
      <category>${p.section}</category>
      <description>${p.summary.replace(/&/g, '&amp;')}</description>
    </item>`
    )
    .join('\n');

  return `<?xml version="1.0" encoding="utf-8" standalone="yes"?>
<rss version="2.0">
  <channel>
    <title>techjournal (${section})</title>
    <link>https://techjournal.dev/</link>
    <description>In-depth field guides on AI-era engineering, Linux isolation, security provenance, and local silicon from techjournal.</description>
    <language>en-us</language>
${items}
  </channel>
</rss>`;
}

export function ArchiveView({
  posts,
  bookmarkedSlugs,
  onToggleBookmark,
  onOpenArticle,
  onEditDraft,
}: ArchiveViewProps) {
  const [activeTag, setActiveTag] = useState<string | null>(null);
  const [sortBy, setSortBy] = useState<'updated' | 'published'>('updated');

  const drafts = useMemo(() => posts.filter((p) => p.draft), [posts]);
  const published = useMemo(() => posts.filter((p) => !p.draft), [posts]);

  const tagCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const post of published) {
      for (const tag of post.tags) {
        counts.set(tag, (counts.get(tag) || 0) + 1);
      }
    }
    return Array.from(counts.entries()).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  }, [published]);

  const filtered = useMemo(() => {
    const byTag = activeTag ? published.filter((p) => p.tags.includes(activeTag)) : published;
    return [...byTag].sort((a, b) =>
      sortBy === 'updated'
        ? getLastTendedDate(b).localeCompare(getLastTendedDate(a))
        : b.date.localeCompare(a.date)
    );
  }, [published, activeTag, sortBy]);

  const groupedByYear = useMemo(() => {
    const groups = new Map<string, Post[]>();
    for (const post of filtered) {
      const refDate = sortBy === 'updated' ? getLastTendedDate(post) : post.date;
      const year = refDate.slice(0, 4) || '2026';
      const list = groups.get(year) || [];
      list.push(post);
      groups.set(year, list);
    }
    return Array.from(groups.entries()).sort((a, b) => b[0].localeCompare(a[0]));
  }, [filtered, sortBy]);

  const handleDownloadRss = (section: 'All' | TopicCategory) => {
    const xml = buildSectionRssXml(section, published);
    const blob = new Blob([xml], { type: 'application/rss+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download =
      section === 'All'
        ? 'techjournal-all-feed.xml'
        : `techjournal-${section.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-feed.xml`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-14">
      <header className="pb-10 border-b border-[#0A0A0C]/16 dark:border-white/[0.16]">
        <p className="text-xs font-mono font-semibold uppercase tracking-[0.12em] text-[#0052FF] dark:text-[#3B82F6] mb-2.5 tabular-nums">
          Complete Index · {published.length} published studies
        </p>
        <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-[-0.04em] text-[#0A0A0C] dark:text-[#F7F7F9] mb-3.5">
          Archive &amp; Topics
        </h1>
        <p className="text-base sm:text-[17px] text-[#232429] dark:text-[#D8DAE0] max-w-2xl">
          Every engineering playbook, benchmark study, and architecture essay published on techjournal.
        </p>
      </header>

      {drafts.length > 0 && (
        <section
          aria-label="Saved local drafts"
          className="p-6 rounded-[3px] border border-black/[0.12] dark:border-white/[0.16] bg-[#F4F4F6] dark:bg-[#0D1B33] space-y-3"
        >
          <div className="flex items-center justify-between text-xs font-mono uppercase tracking-[0.06em] text-[#0052FF] dark:text-[#3B82F6]">
            <span>Saved Local Drafts ({drafts.length})</span>
            <span>Stored in browser</span>
          </div>
          <div className="divide-y divide-black/[0.08] dark:divide-white/[0.10]">
            {drafts.map((d) => (
              <div key={d.id} className="py-2.5 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <span className="text-sm font-semibold text-[#0A0A0C] dark:text-[#F5F5F7] mr-2">
                    {d.title}
                  </span>
                  <span className="text-xs font-mono text-[#5C5E66] dark:text-[#8E9099]">
                    {d.section} · {d.date}
                  </span>
                </div>
                {onEditDraft && (
                  <button
                    type="button"
                    onClick={() => onEditDraft(d.slug)}
                    className="text-xs font-medium text-[#0052FF] dark:text-[#3B82F6] hover:underline underline-offset-4 cursor-pointer"
                  >
                    Resume Editing &rarr;
                  </button>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      <section aria-label="Sort and filter archive by topic tag" className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-black/[0.10] dark:border-white/[0.12]">
          <div className="flex items-center gap-2 text-xs font-mono">
            <span className="uppercase tracking-[0.08em] text-[#5C5E66] dark:text-[#8E9099] mr-1">
              Sort Order
            </span>
            <button
              type="button"
              onClick={() => setSortBy('updated')}
              className={`px-3 py-1.5 rounded-[3px] border cursor-pointer transition-colors ${
                sortBy === 'updated'
                  ? 'border-[#0052FF] bg-[#0052FF] text-white dark:border-[#3B82F6] dark:bg-[#3B82F6] dark:text-white font-semibold'
                  : 'border-[#0052FF]/25 bg-[#F4F7FF] text-[#0041CC] hover:bg-[#E6EEFF] hover:border-[#0052FF]/50 dark:border-white/[0.16] dark:bg-[#0D1B33] dark:text-[#D4DFEE] dark:hover:border-white'
              }`}
            >
              Recently Updated
            </button>
            <button
              type="button"
              onClick={() => setSortBy('published')}
              className={`px-3 py-1.5 rounded-[3px] border cursor-pointer transition-colors ${
                sortBy === 'published'
                  ? 'border-[#0052FF] bg-[#0052FF] text-white dark:border-[#3B82F6] dark:bg-[#3B82F6] dark:text-white font-semibold'
                  : 'border-[#0052FF]/25 bg-[#F4F7FF] text-[#0041CC] hover:bg-[#E6EEFF] hover:border-[#0052FF]/50 dark:border-white/[0.16] dark:bg-[#0D1B33] dark:text-[#D4DFEE] dark:hover:border-white'
              }`}
            >
              First Published
            </button>
          </div>

          {activeTag && (
            <button
              type="button"
              onClick={() => setActiveTag(null)}
              className="text-xs font-mono font-medium text-[#0052FF] dark:text-[#3B82F6] hover:underline underline-offset-4 cursor-pointer"
            >
              Clear tag filter
            </button>
          )}
        </div>

        <div>
          <h2 className="text-xs font-semibold uppercase tracking-[0.08em] font-mono text-[#5C5E66] dark:text-[#8E9099] mb-3.5">
            Filter by Topic Tag
          </h2>
          <div className="flex flex-wrap gap-2">
            {tagCounts.map(([tag, count]) => {
              const selected = activeTag === tag;
              return (
                <button
                  key={tag}
                  type="button"
                  onClick={() => setActiveTag(selected ? null : tag)}
                  className={`px-3 py-1.5 text-xs font-mono rounded-[3px] border transition-colors whitespace-nowrap shrink-0 tabular-nums cursor-pointer ${
                    selected
                      ? 'border-[#0052FF] bg-[#0052FF] text-white dark:border-[#3B82F6] dark:bg-[#3B82F6] dark:text-white font-semibold'
                      : 'border-[#0052FF]/20 bg-[#F4F7FF] text-[#0041CC] hover:bg-[#E6EEFF] hover:border-[#0052FF]/45 dark:border-white/[0.16] dark:bg-[#0D1B33] dark:text-[#D4DFEE] dark:hover:border-white'
                  }`}
                >
                  {tag} ({count})
                </button>
              );
            })}
          </div>
        </div>
      </section>

      <div className="space-y-14">
        {groupedByYear.length === 0 ? (
          <div className="py-12 text-center rounded-[3px] border border-black/[0.12] dark:border-white/[0.16] bg-[#F4F4F6] dark:bg-[#0D1B33]">
            <p className="text-sm text-[#5C5E66] dark:text-[#8E9099]">
              No studies match the selected tag filter.
            </p>
          </div>
        ) : (
          groupedByYear.map(([year, items]) => (
            <section key={year} aria-label={`Studies from ${year}`}>
              <div className="flex items-baseline justify-between pb-3.5 border-b-2 border-[#0A0A0C] dark:border-[#F5F5F7]">
                <h2 className="font-display text-2xl font-bold text-[#0A0A0C] dark:text-[#F5F5F7] tabular-nums">
                  {year}
                </h2>
                <span className="text-xs font-mono text-[#5C5E66] dark:text-[#8E9099] tabular-nums">
                  {items.length} {items.length === 1 ? 'study' : 'studies'}
                </span>
              </div>

              <div className="divide-y divide-black/[0.10] dark:divide-white/[0.12]">
                {items.map((post) => {
                  const saved = bookmarkedSlugs.includes(post.slug);
                  const stageMeta = getGrowthStageMeta(getEffectiveGrowthStage(post));
                  const updatedDate = getLastTendedDate(post);
                  return (
                    <div
                      key={post.id}
                      className="py-5 grid grid-cols-1 md:grid-cols-12 gap-2 md:gap-6 items-center group"
                    >
                      <div className="md:col-span-2 flex items-center gap-2.5 text-xs font-mono text-[#5C5E66] dark:text-[#8E9099] tabular-nums">
                        <span
                          title={stageMeta.description}
                          aria-label={stageMeta.description}
                          className={`inline-block w-4 h-[3px] shrink-0 ${stageMeta.barClass}`}
                        />
                        <span>
                          {sortBy === 'updated'
                            ? `Updated ${formatShortDate(updatedDate)}`
                            : formatShortDate(post.date)}
                        </span>
                      </div>
                      <div className="md:col-span-6">
                        <button
                          type="button"
                          onClick={() => onOpenArticle(post.slug)}
                          className="text-left font-display text-base sm:text-lg font-semibold text-[#0A0A0C] dark:text-[#F5F5F7] group-hover:text-[#0052FF] dark:group-hover:text-[#3B82F6] transition-colors cursor-pointer"
                        >
                          {post.title}
                        </button>
                      </div>
                      <div className={`md:col-span-2 text-xs font-mono font-semibold uppercase tracking-[0.06em] ${getSectionTheme(post.section).text}`}>
                        {post.section}
                      </div>
                      <div className="md:col-span-2 flex items-center md:justify-end gap-3 text-xs font-mono text-[#5C5E66] dark:text-[#8E9099] tabular-nums">
                        <span>
                          {computeWordCount(post.body).toLocaleString()}w · {computeReadingTimeMinutes(post.body)}m
                        </span>
                        <button
                          type="button"
                          onClick={() => onToggleBookmark(post.slug)}
                          aria-label={saved ? 'Remove bookmark' : 'Bookmark for later'}
                          className="p-1.5 rounded-[3px] hover:bg-[#F4F4F6] dark:hover:bg-[#132645] cursor-pointer"
                        >
                          <Bookmark className={`w-3.5 h-3.5 ${saved ? 'fill-current text-[#0052FF] dark:text-[#3B82F6]' : ''}`} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          ))
        )}
      </div>

      {/* Section RSS Feeds */}
      <section
        aria-label="Topic RSS feeds"
        className="p-7 rounded-[3px] border border-black/[0.12] dark:border-white/[0.16] bg-[#F4F4F6] dark:bg-[#0D1B33] space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-2 text-xs font-mono font-semibold uppercase tracking-[0.08em] text-[#0052FF] dark:text-[#3B82F6] mb-1">
              <Rss className="w-3.5 h-3.5" />
              <span>Topic RSS Feeds</span>
            </div>
            <p className="text-xs text-[#2C2D33] dark:text-[#D4D4D8]">
              Download RSS 2.0 XML feeds per domain to follow new engineering studies in your feed reader.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-2.5">
          {FEED_SECTIONS.map((sec) => (
            <button
              key={sec}
              type="button"
              onClick={() => handleDownloadRss(sec)}
              className="flex items-center justify-between gap-2 px-3.5 py-2 text-xs font-medium rounded-[3px] border border-[#0052FF]/25 bg-white text-[#0041CC] hover:bg-[#E6EEFF] hover:border-[#0052FF]/50 dark:border-white/[0.16] dark:bg-[#071122] dark:text-[#F3F6FC] dark:hover:border-[#3B82F6] dark:hover:text-[#3B82F6] transition-colors cursor-pointer"
            >
              <span>{sec}</span>
              <Download className="w-3 h-3 text-[#0052FF] dark:text-[#8E9099] shrink-0" />
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
