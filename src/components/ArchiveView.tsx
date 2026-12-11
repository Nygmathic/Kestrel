import { useMemo, useState } from 'react';
import { Bookmark, Download, Rss } from 'lucide-react';
import { Post, TopicCategory } from '../types/blog';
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
    const base = activeTag ? published.filter((p) => p.tags.includes(activeTag)) : published;
    return [...base].sort((a, b) => b.date.localeCompare(a.date));
  }, [published, activeTag]);

  const groupedByYear = useMemo(() => {
    const groups = new Map<string, Post[]>();
    for (const post of filtered) {
      const year = post.date.slice(0, 4) || '2026';
      const list = groups.get(year) || [];
      list.push(post);
      groups.set(year, list);
    }
    return Array.from(groups.entries()).sort((a, b) => b[0].localeCompare(a[0]));
  }, [filtered]);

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
      <header className="pb-8 border-b border-[#0F1419]/[0.14] dark:border-[#E6EDF5]/[0.12]">
        <p className="text-xs font-mono font-semibold uppercase tracking-[0.08em] text-[#1E40AF] dark:text-[#60A5FA] mb-2 tabular-nums">
          Complete Index · {published.length} published studies
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-[-0.025em] text-[#0F1419] dark:text-[#E6EDF5] mb-3">
          Archive &amp; Topics
        </h1>
        <p className="text-base text-[#27303A] dark:text-[#B8C3D1] max-w-2xl">
          Every engineering playbook, benchmark study, and architecture monograph published on techjournal.
        </p>
      </header>

      {drafts.length > 0 && (
        <section
          aria-label="Saved local drafts"
          className="p-5 rounded-[4px] border border-[#0F1419]/[0.12] dark:border-[#E6EDF5]/[0.12] bg-[#F4F5F7] dark:bg-[#111620] space-y-3"
        >
          <div className="flex items-center justify-between text-xs font-mono text-[#1E40AF] dark:text-[#60A5FA]">
            <span>Saved Local Drafts ({drafts.length})</span>
            <span>Stored in browser</span>
          </div>
          <div className="divide-y divide-[#0F1419]/[0.08] dark:divide-[#E6EDF5]/[0.08]">
            {drafts.map((d) => (
              <div key={d.id} className="py-2.5 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <span className="text-sm font-semibold text-[#0F1419] dark:text-[#E6EDF5] mr-2">
                    {d.title}
                  </span>
                  <span className="text-xs font-mono text-[#5B6573] dark:text-[#7D899B]">
                    {d.section} · {d.date}
                  </span>
                </div>
                {onEditDraft && (
                  <button
                    type="button"
                    onClick={() => onEditDraft(d.slug)}
                    className="text-xs font-medium text-[#1E40AF] dark:text-[#60A5FA] hover:underline underline-offset-4 cursor-pointer"
                  >
                    Resume Editing &rarr;
                  </button>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      <section aria-label="Filter archive by tag">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-xs font-semibold uppercase tracking-[0.06em] font-mono text-[#5B6573] dark:text-[#7D899B]">
            Filter by Tag
          </h2>
          {activeTag && (
            <button
              type="button"
              onClick={() => setActiveTag(null)}
              className="text-xs font-medium text-[#1E40AF] dark:text-[#60A5FA] hover:underline underline-offset-4 cursor-pointer"
            >
              Clear filter ({activeTag})
            </button>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          {tagCounts.map(([tag, count]) => {
            const selected = activeTag === tag;
            return (
              <button
                key={tag}
                type="button"
                onClick={() => setActiveTag(selected ? null : tag)}
                className={`px-3 py-1.5 text-xs font-mono rounded-[4px] border transition-colors whitespace-nowrap shrink-0 tabular-nums cursor-pointer ${
                  selected
                    ? 'bg-[#0F1419] text-[#FAFAFB] border-[#0F1419] dark:bg-[#E6EDF5] dark:text-[#0B0E14] dark:border-[#E6EDF5]'
                    : 'bg-[#F4F5F7] dark:bg-[#111620] text-[#27303A] dark:text-[#B8C3D1] border-[#0F1419]/[0.10] dark:border-[#E6EDF5]/[0.10] hover:border-[#0F1419]/30 dark:hover:border-[#E6EDF5]/30'
                }`}
              >
                {tag} ({count})
              </button>
            );
          })}
        </div>
      </section>

      <div className="space-y-12">
        {groupedByYear.map(([year, items]) => (
          <section key={year} aria-label={`Studies from ${year}`}>
            <div className="flex items-baseline justify-between pb-3 border-b border-[#0F1419]/[0.14] dark:border-[#E6EDF5]/[0.12]">
              <h2 className="font-display text-2xl font-semibold text-[#0F1419] dark:text-[#E6EDF5] tabular-nums">
                {year}
              </h2>
              <span className="text-xs font-mono text-[#5B6573] dark:text-[#7D899B] tabular-nums">
                {items.length} {items.length === 1 ? 'study' : 'studies'}
              </span>
            </div>

            <div className="divide-y divide-[#0F1419]/[0.08] dark:divide-[#E6EDF5]/[0.08]">
              {items.map((post) => {
                const saved = bookmarkedSlugs.includes(post.slug);
                return (
                  <div
                    key={post.id}
                    className="py-4 grid grid-cols-1 md:grid-cols-12 gap-2 md:gap-6 items-center group"
                  >
                    <div className="md:col-span-2 text-xs font-mono text-[#5B6573] dark:text-[#7D899B] tabular-nums">
                      {formatShortDate(post.date)}
                    </div>
                    <div className="md:col-span-6">
                      <button
                        type="button"
                        onClick={() => onOpenArticle(post.slug)}
                        className="text-left font-display text-base sm:text-lg font-semibold text-[#0F1419] dark:text-[#E6EDF5] group-hover:text-[#1E40AF] dark:group-hover:text-[#60A5FA] transition-colors cursor-pointer"
                      >
                        {post.title}
                      </button>
                    </div>
                    <div className={`md:col-span-2 text-xs font-mono font-semibold uppercase tracking-[0.04em] ${getSectionTheme(post.section).text}`}>
                      {post.section}
                    </div>
                    <div className="md:col-span-2 flex items-center md:justify-end gap-3 text-xs font-mono text-[#5B6573] dark:text-[#7D899B] tabular-nums">
                      <span>
                        {computeWordCount(post.body).toLocaleString()}w · {computeReadingTimeMinutes(post.body)}m
                      </span>
                      <button
                        type="button"
                        onClick={() => onToggleBookmark(post.slug)}
                        aria-label={saved ? 'Remove bookmark' : 'Bookmark for later'}
                        className="p-1.5 rounded-[4px] border border-[#0F1419]/[0.12] dark:border-[#E6EDF5]/[0.12] hover:border-[#1E40AF] dark:hover:border-[#60A5FA] cursor-pointer"
                      >
                        <Bookmark className={`w-3.5 h-3.5 ${saved ? 'fill-current text-[#1E40AF] dark:text-[#60A5FA]' : ''}`} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        ))}
      </div>

      {/* Section RSS Feeds */}
      <section
        aria-label="Topic RSS feeds"
        className="p-6 rounded-[4px] border border-[#0F1419]/[0.10] dark:border-[#E6EDF5]/[0.10] bg-[#F4F5F7] dark:bg-[#111620] space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-2 text-xs font-mono font-semibold text-[#1E40AF] dark:text-[#60A5FA] mb-1">
              <Rss className="w-3.5 h-3.5" />
              <span>Topic RSS Feeds</span>
            </div>
            <p className="text-xs text-[#27303A] dark:text-[#B8C3D1]">
              Download RSS 2.0 XML feeds per domain to follow new engineering studies in your feed reader.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
          {FEED_SECTIONS.map((sec) => {
            return (
              <button
                key={sec}
                type="button"
                onClick={() => handleDownloadRss(sec)}
                className="flex items-center justify-between gap-2 px-3 py-2 text-xs font-medium rounded-[4px] border border-[#0F1419]/[0.12] dark:border-[#E6EDF5]/[0.12] bg-[#FAFAFB] dark:bg-[#0B0E14] text-[#0F1419] dark:text-[#E6EDF5] hover:border-[#1E40AF] dark:hover:border-[#60A5FA] transition-colors cursor-pointer"
              >
                <span>{sec}</span>
                <Download className="w-3 h-3 text-[#5B6573] dark:text-[#7D899B] shrink-0" />
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
