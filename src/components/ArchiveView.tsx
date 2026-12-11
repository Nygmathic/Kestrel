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
      <header className="pb-8 border-b border-black/[0.11] dark:border-white/[0.09]">
        <p className="text-xs font-mono font-semibold text-[#D91E4E] dark:text-[#DF748E] mb-2 tabular-nums">
          Complete Index · {published.length} published guides
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-[-0.03em] text-[#181A20] dark:text-[#C9D0DC] mb-3">
          Archive &amp; Topics
        </h1>
        <p className="text-base text-[#494D58] dark:text-[#AAB2C2] max-w-2xl">
          Every deep-dive playbook, benchmark study, and technical field guide published on techjournal.
        </p>
      </header>

      {drafts.length > 0 && (
        <section
          aria-label="Saved local drafts"
          className="p-5 rounded-2xl border border-[#C26A0A]/25 dark:border-[#D9A24B]/25 bg-[#C26A0A]/[0.05] dark:bg-[#D9A24B]/[0.06] space-y-3"
        >
          <div className="flex items-center justify-between text-xs font-mono text-[#C26A0A] dark:text-[#D9A24B]">
            <span>Saved Local Drafts ({drafts.length})</span>
            <span>Stored in browser</span>
          </div>
          <div className="divide-y divide-black/[0.08] dark:divide-white/[0.08]">
            {drafts.map((d) => (
              <div key={d.id} className="py-2.5 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <span className="text-sm font-semibold text-[#181A20] dark:text-[#C9D0DC] mr-2">
                    {d.title}
                  </span>
                  <span className="text-xs font-mono text-[#616572] dark:text-[#7D8596]">
                    {d.section} · {d.date}
                  </span>
                </div>
                {onEditDraft && (
                  <button
                    type="button"
                    onClick={() => onEditDraft(d.slug)}
                    className="text-xs font-medium text-[#D91E4E] dark:text-[#DF748E] hover:underline underline-offset-4 cursor-pointer"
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
          <h2 className="text-xs font-semibold text-[#181A20] dark:text-[#C9D0DC]">
            Filter by Tag
          </h2>
          {activeTag && (
            <button
              type="button"
              onClick={() => setActiveTag(null)}
              className="text-xs font-medium text-[#D91E4E] dark:text-[#DF748E] hover:underline underline-offset-4 cursor-pointer"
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
                className={`px-3 py-1.5 text-xs font-mono rounded-lg border transition-colors whitespace-nowrap shrink-0 tabular-nums cursor-pointer ${
                  selected
                    ? 'bg-[#D91E4E] text-[#FFFFFF] border-[#D91E4E] dark:bg-[#242834] dark:text-[#DF748E] dark:border-[#DF748E]'
                    : 'bg-[#F7F7F5] dark:bg-[#191C23] text-[#494D58] dark:text-[#98A0B0] border-black/[0.09] dark:border-white/[0.08] hover:border-black/25 dark:hover:border-white/25'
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
          <section key={year} aria-label={`Guides from ${year}`}>
            <div className="flex items-baseline justify-between pb-3 border-b border-black/[0.11] dark:border-white/[0.09]">
              <h2 className="font-display text-2xl font-bold tracking-[-0.02em] text-[#181A20] dark:text-[#C9D0DC] tabular-nums">
                {year}
              </h2>
              <span className="text-xs text-[#616572] dark:text-[#7D8596] tabular-nums">
                {items.length} {items.length === 1 ? 'guide' : 'guides'}
              </span>
            </div>

            <div className="divide-y divide-black/[0.08] dark:divide-white/[0.08]">
              {items.map((post) => {
                const saved = bookmarkedSlugs.includes(post.slug);
                return (
                  <div
                    key={post.id}
                    className="py-4 grid grid-cols-1 md:grid-cols-12 gap-2 md:gap-6 items-center group"
                  >
                    <div className="md:col-span-2 text-xs font-mono text-[#616572] dark:text-[#7D8596] tabular-nums">
                      {formatShortDate(post.date)}
                    </div>
                    <div className="md:col-span-6">
                      <button
                        type="button"
                        onClick={() => onOpenArticle(post.slug)}
                        className="text-left font-display text-base sm:text-lg font-bold tracking-[-0.015em] text-[#181A20] dark:text-[#C9D0DC] group-hover:text-[#D91E4E] dark:group-hover:text-[#DF748E] transition-colors cursor-pointer"
                      >
                        {post.title}
                      </button>
                    </div>
                    <div className={`md:col-span-2 text-xs font-mono font-semibold ${getSectionTheme(post.section).text}`}>
                      {post.section}
                    </div>
                    <div className="md:col-span-2 flex items-center md:justify-end gap-3 text-xs font-mono text-[#616572] dark:text-[#7D8596] tabular-nums">
                      <span>
                        {computeWordCount(post.body).toLocaleString()}w · {computeReadingTimeMinutes(post.body)}m
                      </span>
                      <button
                        type="button"
                        onClick={() => onToggleBookmark(post.slug)}
                        aria-label={saved ? 'Remove bookmark' : 'Bookmark for later'}
                        className="p-1.5 rounded-lg border border-black/[0.08] dark:border-white/[0.08] hover:border-[#D91E4E]/50 dark:hover:border-[#DF748E]/50 cursor-pointer"
                      >
                        <Bookmark className={`w-3.5 h-3.5 ${saved ? 'fill-current text-[#D91E4E] dark:text-[#DF748E]' : ''}`} />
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
        className="p-6 rounded-2xl border border-black/[0.09] dark:border-white/[0.09] bg-[#F7F7F5] dark:bg-[#191C23] space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-2 text-xs font-mono font-semibold text-[#C26A0A] dark:text-[#D9A24B] mb-1">
              <Rss className="w-3.5 h-3.5" />
              <span>Topic RSS Feeds</span>
            </div>
            <p className="text-xs text-[#494D58] dark:text-[#AAB2C2]">
              Download RSS 2.0 XML feeds per desk to follow new field guides in your feed reader.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
          {FEED_SECTIONS.map((sec) => {
            const color = sec !== 'All' ? getSectionTheme(sec) : null;
            return (
              <button
                key={sec}
                type="button"
                onClick={() => handleDownloadRss(sec)}
                className="flex items-center justify-between gap-2 px-3 py-2 text-xs font-medium rounded-xl border border-black/[0.09] dark:border-white/[0.1] bg-[#EEEEEC] dark:bg-[#1D212A] hover:border-[#D91E4E] dark:hover:border-[#DF748E] transition-colors cursor-pointer"
              >
                <span className={color ? color.text : 'text-[#181A20] dark:text-[#C9D0DC]'}>{sec}</span>
                <Download className="w-3 h-3 text-[#616572] dark:text-[#7D8596] shrink-0" />
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
