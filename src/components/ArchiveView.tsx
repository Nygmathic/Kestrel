import { useMemo, useState } from 'react';
import { Bookmark, Download, Rss, Search } from 'lucide-react';
import { Post, TopicCategory } from '../types/blog';
import {
  getEffectiveGrowthStage,
  getGrowthStageMeta,
  getLastTendedDate,
} from '../utils/gardenGraph';
import {
  computeReadingTimeMinutes,
  computeWordCount,
  formatDisplayDate,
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
  const [query, setQuery] = useState('');
  const [activeDesk, setActiveDesk] = useState<'All' | TopicCategory>('All');
  const [activeYear, setActiveYear] = useState<string>('ALL');
  const [activeTag, setActiveTag] = useState<string | null>(null);
  const [sortBy, setSortBy] = useState<'newest' | 'oldest' | 'updated'>('newest');

  const drafts = useMemo(() => posts.filter((p) => p.draft), [posts]);
  const published = useMemo(() => posts.filter((p) => !p.draft), [posts]);

  const yearInventory = useMemo(() => {
    const counts = new Map<string, number>();
    for (const post of published) {
      const yr = post.date.slice(0, 4) || '2026';
      counts.set(yr, (counts.get(yr) || 0) + 1);
    }
    return Array.from(counts.entries()).sort((a, b) => b[0].localeCompare(a[0]));
  }, [published]);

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
    const q = query.trim().toLowerCase();
    const list = published.filter((post) => {
      if (activeDesk !== 'All' && post.section !== activeDesk) return false;
      if (activeTag && !post.tags.includes(activeTag)) return false;
      const postYear = (sortBy === 'updated' ? getLastTendedDate(post) : post.date).slice(0, 4);
      if (activeYear !== 'ALL' && postYear !== activeYear) return false;
      if (!q) return true;
      const haystack = `${post.title} ${post.summary} ${post.section} ${post.desk || ''} ${post.series || ''} ${post.tags.join(' ')}`.toLowerCase();
      return haystack.includes(q);
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'oldest') {
        return a.date.localeCompare(b.date);
      }
      if (sortBy === 'updated') {
        return getLastTendedDate(b).localeCompare(getLastTendedDate(a));
      }
      return b.date.localeCompare(a.date);
    });
  }, [published, query, activeDesk, activeYear, activeTag, sortBy]);

  const groupedByYear = useMemo(() => {
    const groups = new Map<string, Post[]>();
    for (const post of filtered) {
      const refDate = sortBy === 'updated' ? getLastTendedDate(post) : post.date;
      const year = refDate.slice(0, 4) || '2026';
      const list = groups.get(year) || [];
      list.push(post);
      groups.set(year, list);
    }
    return Array.from(groups.entries()).sort((a, b) =>
      sortBy === 'oldest' ? a[0].localeCompare(b[0]) : b[0].localeCompare(a[0])
    );
  }, [filtered, sortBy]);

  const hasFilters = Boolean(query.trim() || activeDesk !== 'All' || activeYear !== 'ALL' || activeTag || sortBy !== 'newest');

  const resetAll = () => {
    setQuery('');
    setActiveDesk('All');
    setActiveYear('ALL');
    setActiveTag(null);
    setSortBy('newest');
  };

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
    <div className="space-y-12">
      <header className="pb-9 border-b border-[#0A0A0C]/16 dark:border-white/[0.16]">
        <p className="text-xs font-mono font-semibold uppercase tracking-[0.12em] text-[#0052FF] dark:text-[#3B82F6] mb-2.5 tabular-nums">
          Complete Publication Archive · {published.length} Monographs
        </p>
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div>
            <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-[-0.04em] text-[#0A0A0C] dark:text-[#F7F7F9] mb-3">
              Archive &amp; Topics
            </h1>
            <p className="text-base sm:text-[17px] text-[#232429] dark:text-[#D8DAE0] max-w-2xl">
              Chronological ledger of every engineering monograph, benchmark study, and hardening guide—filterable by desk, publication year, keyword, or oldest-first sequence.
            </p>
          </div>
          {yearInventory.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 font-mono text-xs tabular-nums">
              <span className="text-[#5C5E66] dark:text-[#8E9099] uppercase tracking-[0.06em]">Years:</span>
              {yearInventory.map(([yr, cnt]) => (
                <button
                  key={yr}
                  type="button"
                  onClick={() => setActiveYear(activeYear === yr ? 'ALL' : yr)}
                  className={`px-2.5 py-1 rounded-xl border transition-colors cursor-pointer ${
                    activeYear === yr
                      ? 'border-[#0052FF] bg-[#0052FF] text-white hover:bg-[#0041CC] dark:border-[#3B82F6] dark:bg-[#3B82F6] dark:hover:bg-[#2563EB]'
                      : 'border-black/[0.12] dark:border-white/[0.16] bg-[#F4F4F6] dark:bg-[#0D1B33] text-[#0A0A0C] dark:text-[#F5F5F7] hover:bg-[#E6EEFF] hover:border-[#0052FF] dark:hover:bg-[#132645] dark:hover:border-[#3B82F6]'
                  }`}
                >
                  {yr} ({cnt})
                </button>
              ))}
            </div>
          )}
        </div>
      </header>

      {drafts.length > 0 && (
        <section
          aria-label="Saved local drafts"
          className="p-6 rounded-2xl border border-black/[0.12] dark:border-white/[0.16] bg-[#F4F4F6] dark:bg-[#0D1B33] space-y-3"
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

      {/* Search, Desk, Year, and Sort Controls */}
      <section aria-label="Filter and sort archive" className="p-4 sm:p-5 rounded-2xl border border-black/[0.12] dark:border-white/[0.16] bg-[#F4F6FA] dark:bg-[#0D1B33] space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-6 relative">
            <Search className="w-4 h-4 text-[#5C5E66] dark:text-[#8E9099] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search older guides, titles, commands, or tags..."
              aria-label="Search archive"
              className="w-full min-h-[42px] pl-10 pr-3.5 py-2 text-sm rounded-xl border border-black/[0.12] dark:border-white/[0.16] bg-white dark:bg-[#071122] text-[#0A0A0C] dark:text-[#F5F5F7] focus:outline-none focus:ring-2 focus:ring-[#0052FF] dark:focus:ring-[#3B82F6]"
            />
          </div>

          <div className="md:col-span-3">
            <label htmlFor="archive-year-select" className="sr-only">Filter by Year</label>
            <select
              id="archive-year-select"
              value={activeYear}
              onChange={(e) => setActiveYear(e.target.value)}
              className="w-full min-h-[42px] px-3 py-2 text-xs font-mono rounded-xl border border-black/[0.12] dark:border-white/[0.16] bg-white dark:bg-[#071122] text-[#0A0A0C] dark:text-[#F5F5F7]"
            >
              <option value="ALL">All Years ({published.length})</option>
              {yearInventory.map(([yr, cnt]) => (
                <option key={yr} value={yr}>
                  {yr} ({cnt})
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3">
            <label htmlFor="archive-sort-select" className="sr-only">Sort Order</label>
            <select
              id="archive-sort-select"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'newest' | 'oldest' | 'updated')}
              className="w-full min-h-[42px] px-3 py-2 text-xs font-mono rounded-xl border border-black/[0.12] dark:border-white/[0.16] bg-white dark:bg-[#071122] text-[#0A0A0C] dark:text-[#F5F5F7]"
            >
              <option value="newest">Sort: Newest First</option>
              <option value="oldest">Sort: Oldest First</option>
              <option value="updated">Sort: Recently Updated</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-black/[0.08] dark:border-white/[0.10]">
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter by editorial desk">
            {FEED_SECTIONS.map((sec) => {
              const selected = activeDesk === sec;
              return (
                <button
                  key={sec}
                  type="button"
                  onClick={() => setActiveDesk(sec)}
                  className={`min-h-[34px] px-3 py-1 text-xs font-mono rounded-xl border cursor-pointer transition-colors ${
                    selected
                      ? 'border-[#0052FF] bg-[#0052FF] text-white hover:bg-[#0041CC] dark:border-[#3B82F6] dark:bg-[#3B82F6] dark:hover:bg-[#2563EB] font-semibold'
                      : 'border-black/[0.12] bg-white text-[#2C2D33] hover:bg-[#E6EEFF] hover:text-[#0041CC] hover:border-[#0052FF]/50 dark:border-white/[0.16] dark:bg-[#071122] dark:text-[#D4DFEE] dark:hover:bg-[#132645] dark:hover:text-white dark:hover:border-[#3B82F6]'
                  }`}
                >
                  {sec === 'All' ? 'All Desks' : sec}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-3 text-xs font-mono text-[#5C5E66] dark:text-[#8E9099] tabular-nums">
            <span>{filtered.length} of {published.length} studies</span>
            {hasFilters && (
              <button
                type="button"
                onClick={resetAll}
                className="font-semibold text-[#0052FF] dark:text-[#3B82F6] hover:underline underline-offset-4 cursor-pointer"
              >
                Reset
              </button>
            )}
          </div>
        </div>

        <div className="pt-2 border-t border-black/[0.08] dark:border-white/[0.10]">
          <div className="text-[11px] font-semibold uppercase tracking-[0.08em] font-mono text-[#5C5E66] dark:text-[#8E9099] mb-2.5">
            Topic Tags
          </div>
          <div className="flex flex-wrap gap-1.5">
            {tagCounts.map(([tag, count]) => {
              const selected = activeTag === tag;
              return (
                <button
                  key={tag}
                  type="button"
                  onClick={() => setActiveTag(selected ? null : tag)}
                  className={`px-2.5 py-1 text-[11px] font-mono rounded-xl border transition-colors whitespace-nowrap shrink-0 tabular-nums cursor-pointer ${
                    selected
                      ? 'border-[#0052FF] bg-[#0052FF] text-white hover:bg-[#0041CC] dark:border-[#3B82F6] dark:bg-[#3B82F6] dark:hover:bg-[#2563EB] font-semibold'
                      : 'border-[#0052FF]/20 bg-white text-[#0041CC] hover:bg-[#E6EEFF] dark:border-white/[0.14] dark:bg-[#071122] dark:text-[#D4DFEE] dark:hover:bg-[#132645] dark:hover:text-white dark:hover:border-[#3B82F6]'
                  }`}
                >
                  {tag} ({count})
                </button>
              );
            })}
          </div>
        </div>
      </section>

      <div className="space-y-12">
        {groupedByYear.length === 0 ? (
          <div className="py-12 px-4 text-center rounded-2xl border border-black/[0.12] dark:border-white/[0.16] bg-[#F4F4F6] dark:bg-[#0D1B33] space-y-3">
            <p className="text-sm text-[#5C5E66] dark:text-[#8E9099]">
              No studies matched your current search, desk, or year filters.
            </p>
            <button
              type="button"
              onClick={resetAll}
              className="px-4 py-2 text-xs font-mono font-semibold rounded-xl bg-[#0052FF] hover:bg-[#0041CC] text-white dark:bg-[#3B82F6] dark:hover:bg-[#2563EB] transition-colors cursor-pointer"
            >
              Reset All Filters
            </button>
          </div>
        ) : (
          groupedByYear.map(([year, items]) => (
            <section key={year} aria-label={`Studies from ${year}`}>
              <div className="flex items-baseline justify-between pb-3 border-b-2 border-[#0A0A0C] dark:border-[#F5F5F7]">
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
                      className="py-5 grid grid-cols-1 md:grid-cols-12 gap-2 md:gap-6 items-start md:items-center group"
                    >
                      <div className="md:col-span-2 flex items-center gap-2.5 text-xs font-mono text-[#5C5E66] dark:text-[#8E9099] tabular-nums">
                        <span
                          title={stageMeta.description}
                          aria-label={stageMeta.description}
                          className={`inline-block w-4 h-[3px] shrink-0 ${stageMeta.barClass}`}
                        />
                        <span>
                          {sortBy === 'updated'
                            ? `Upd. ${formatShortDate(updatedDate)}`
                            : formatDisplayDate(post.date)}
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
                          className="p-2 rounded-lg hover:bg-[#E6EEFF] dark:hover:bg-[#132645] cursor-pointer"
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
        className="p-6 sm:p-7 rounded-2xl border border-black/[0.12] dark:border-white/[0.16] bg-[#F4F4F6] dark:bg-[#0D1B33] space-y-4"
      >
        <div>
          <div className="flex items-center gap-2 text-xs font-mono font-semibold uppercase tracking-[0.08em] text-[#0052FF] dark:text-[#3B82F6] mb-1">
            <Rss className="w-3.5 h-3.5" />
            <span>Topic RSS Feeds</span>
          </div>
          <p className="text-xs text-[#2C2D33] dark:text-[#D4D4D8]">
            Download RSS 2.0 XML feeds per domain to follow new engineering studies in your feed reader.
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-2.5">
          {FEED_SECTIONS.map((sec) => (
            <button
              key={sec}
              type="button"
              onClick={() => handleDownloadRss(sec)}
              className="flex items-center justify-between gap-2 px-3.5 py-2 text-xs font-medium rounded-xl border border-[#0052FF]/25 bg-white text-[#0041CC] hover:bg-[#E6EEFF] hover:border-[#0052FF]/50 dark:border-white/[0.16] dark:bg-[#071122] dark:text-[#F3F6FC] dark:hover:bg-[#132645] dark:hover:border-[#3B82F6] dark:hover:text-white transition-colors cursor-pointer"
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
