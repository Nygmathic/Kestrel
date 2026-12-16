import { useMemo } from 'react';
import { ArrowUpRight, Download, FileCode2 } from 'lucide-react';
import { NavSection, Post, RouteView } from '../types/blog';
import {
  getEffectiveGrowthStage,
  getGrowthStageMeta,
  getLastTendedDate,
} from '../utils/gardenGraph';
import { computeReadingTimeMinutes, formatDisplayDate } from '../utils/hugoMarkdown';
import { getSectionTheme } from '../utils/sectionTheme';
import { buildSitemapXml } from '../utils/sitemapXml';

interface SitemapViewProps {
  posts: Post[];
  onNavigate: (route: RouteView) => void;
  onOpenArticle: (slug: string) => void;
}

const DESK_ORDER: NavSection[] = [
  'AI Systems',
  'Engineering',
  'Linux',
  'Silicon',
  'Security',
  'Workflows',
];

const PRIMARY_HUBS: Array<{ label: string; path: string; route: RouteView; note: string }> = [
  { label: 'Front Page', path: '/', route: { type: 'home' }, note: 'Lead monograph & special dispatches' },
  { label: 'Complete Archive', path: '/posts/', route: { type: 'archive' }, note: 'Searchable chronological ledger' },
  { label: 'Research Series', path: '/series/', route: { type: 'series' }, note: 'Multi-part thematic study tracks' },
  { label: 'Test Bench Hardware', path: '/lab-gear/', route: { type: 'lab-gear' }, note: 'Verified reference workstations' },
  { label: 'Saved Reading List', path: '/bookmarks/', route: { type: 'bookmarks' }, note: 'Browser-local offline queue' },
  { label: 'About & Charter', path: '/about/', route: { type: 'about' }, note: 'Editorial standards and scope' },
  { label: 'Privacy Policy', path: '/privacy/', route: { type: 'privacy' }, note: 'Zero-telemetry commitment' },
  { label: 'Terms of Use', path: '/terms/', route: { type: 'terms' }, note: 'Content licensing & disclosures' },
];

export function SitemapView({ posts, onNavigate, onOpenArticle }: SitemapViewProps) {
  const deskGroups = useMemo(() => {
    return DESK_ORDER.map((section) => ({
      section,
      items: posts.filter((p) => p.section === section),
    }));
  }, [posts]);

  const seriesGroups = useMemo(() => {
    const map = new Map<string, Post[]>();
    for (const post of posts) {
      if (!post.series) continue;
      const list = map.get(post.series) || [];
      list.push(post);
      map.set(post.series, list);
    }
    return Array.from(map.entries());
  }, [posts]);

  const yearCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const post of posts) {
      const yr = post.date.slice(0, 4) || '2026';
      map.set(yr, (map.get(yr) || 0) + 1);
    }
    return Array.from(map.entries()).sort((a, b) => b[0].localeCompare(a[0]));
  }, [posts]);

  const jumpToId = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleDownloadXml = () => {
    const origin =
      typeof window !== 'undefined' && window.location.hostname !== 'localhost'
        ? window.location.origin
        : 'https://techjournal.dev';
    const xml = buildSitemapXml(posts, origin);
    const blob = new Blob([xml], { type: 'application/xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'sitemap.xml';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <div className="space-y-12">
      {/* NYT-Style Broadsheet Masthead */}
      <header className="pb-8 border-b-2 border-[#0A0A0C] dark:border-[#F5F5F7]">
        <div className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#0052FF] dark:text-[#3B82F6] mb-3">
          Broadsheet Directory · Sitemap
        </div>
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div>
            <h1 className="font-display text-[32px] sm:text-[46px] font-bold leading-[1.04] tracking-[-0.04em] text-[#0A0A0C] dark:text-[#F5F5F7] mb-3">
              Publication Sitemap
            </h1>
            <p className="text-sm sm:text-base text-[#2C2D33] dark:text-[#D4D4D8] max-w-2xl leading-relaxed">
              Broadsheet directory of editorial desks, curated research series, primary hubs, and every published field guide on techjournal.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => onNavigate({ type: 'archive' })}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-mono font-medium rounded-xl border border-[#0052FF]/25 bg-[#F4F7FF] text-[#0041CC] hover:bg-[#E6EEFF] hover:border-[#0052FF]/50 dark:border-white/[0.16] dark:bg-[#0D1B33] dark:text-[#F3F6FC] dark:hover:bg-[#132645] dark:hover:border-[#3B82F6] dark:hover:text-white transition-colors cursor-pointer"
            >
              <span>Full Archive &rarr;</span>
            </button>
            <a
              href="/sitemap.xml"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-mono font-medium rounded-xl border border-[#0052FF]/25 bg-[#F4F7FF] text-[#0041CC] hover:bg-[#E6EEFF] hover:border-[#0052FF]/50 dark:border-white/[0.16] dark:bg-[#0D1B33] dark:text-[#F3F6FC] dark:hover:bg-[#132645] dark:hover:border-[#3B82F6] dark:hover:text-white transition-colors"
            >
              <FileCode2 className="w-3.5 h-3.5 text-[#0052FF] dark:text-[#3B82F6]" />
              <span>/sitemap.xml</span>
            </a>
            <button
              type="button"
              onClick={handleDownloadXml}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-xl bg-[#0052FF] hover:bg-[#0041CC] text-white dark:bg-[#3B82F6] dark:hover:bg-[#2563EB] dark:text-white transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export XML</span>
            </button>
          </div>
        </div>

        <div className="mt-5 font-mono text-xs text-[#5C5E66] dark:text-[#8E9099] tabular-nums">
          {posts.length} Monographs · {DESK_ORDER.length} Desks · {seriesGroups.length} Series · {PRIMARY_HUBS.length} Hubs
        </div>

        {/* Section Jump Bar */}
        <nav
          aria-label="Jump to sitemap section"
          className="mt-6 pt-4 border-t border-black/[0.10] dark:border-white/[0.12] flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-mono"
        >
          <button
            type="button"
            onClick={() => jumpToId('nyt-desks')}
            className="font-semibold text-[#0A0A0C] dark:text-[#F5F5F7] hover:text-[#0052FF] dark:hover:text-[#3B82F6] transition-colors cursor-pointer"
          >
            Editorial Desks
          </button>
          {DESK_ORDER.map((section) => (
            <button
              key={section}
              type="button"
              onClick={() => jumpToId(`desk-${section.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`)}
              className="text-[#5C5E66] dark:text-[#93A6C6] hover:text-[#0052FF] dark:hover:text-[#3B82F6] transition-colors cursor-pointer"
            >
              {section}
            </button>
          ))}
          <button
            type="button"
            onClick={() => jumpToId('nyt-series')}
            className="text-[#5C5E66] dark:text-[#93A6C6] hover:text-[#0052FF] dark:hover:text-[#3B82F6] transition-colors cursor-pointer"
          >
            Research Series
          </button>
          <button
            type="button"
            onClick={() => jumpToId('nyt-hubs')}
            className="text-[#5C5E66] dark:text-[#93A6C6] hover:text-[#0052FF] dark:hover:text-[#3B82F6] transition-colors cursor-pointer"
          >
            Hubs &amp; Policies
          </button>
        </nav>
      </header>

      {/* Band 1: 3-Column Broadsheet Desk Directory */}
      <section id="nyt-desks" aria-labelledby="sitemap-desks-heading" className="space-y-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2 pb-2.5 border-b border-black/[0.12] dark:border-white/[0.14]">
          <h2
            id="sitemap-desks-heading"
            className="font-display text-lg font-bold tracking-[-0.02em] text-[#0A0A0C] dark:text-[#F5F5F7]"
          >
            Editorial Desks &amp; Field Guides
          </h2>
          <span className="font-mono text-xs text-[#5C5E66] dark:text-[#8E9099]">
            Organized by section · Chronological within each desk
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-10">
          {deskGroups.map(({ section, items }) => {
            const theme = getSectionTheme(section);
            const deskId = `desk-${section.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
            return (
              <section key={section} id={deskId} className="space-y-2.5 min-w-0">
                <div className="flex items-baseline justify-between pb-2 border-t-2 border-t-[#0A0A0C] dark:border-t-[#F5F5F7] border-b border-b-black/[0.12] dark:border-b-white/[0.14] pt-2.5">
                  <button
                    type="button"
                    onClick={() => onNavigate({ type: 'section', section })}
                    className={`font-display text-sm uppercase tracking-[0.04em] font-bold hover:underline cursor-pointer ${theme.text}`}
                  >
                    {section} &rarr;
                  </button>
                  <span className="font-mono text-[11px] text-[#5C5E66] dark:text-[#8E9099] tabular-nums">
                    {items.length} {items.length === 1 ? 'guide' : 'guides'}
                  </span>
                </div>

                {items.length > 0 ? (
                  <ul className="divide-y divide-black/[0.08] dark:divide-white/[0.10]">
                    {items.map((post) => {
                      const stageMeta = getGrowthStageMeta(getEffectiveGrowthStage(post));
                      const updatedDate = getLastTendedDate(post);
                      return (
                        <li key={post.id} className="py-2.5">
                          <button
                            type="button"
                            onClick={() => onOpenArticle(post.slug)}
                            className="group w-full text-left cursor-pointer"
                          >
                            <div className="font-display text-[13.5px] font-semibold text-[#0A0A0C] dark:text-[#F5F5F7] group-hover:text-[#0052FF] dark:group-hover:text-[#3B82F6] transition-colors leading-snug">
                              {post.title}
                            </div>
                            <div className="mt-1 flex flex-wrap items-center gap-1.5 font-mono text-[10.5px] text-[#5C5E66] dark:text-[#8E9099] tabular-nums">
                              <span
                                title={stageMeta.description}
                                aria-label={stageMeta.description}
                                className={`inline-block w-3.5 h-[2px] shrink-0 ${stageMeta.barClass}`}
                              />
                              <time dateTime={updatedDate}>{formatDisplayDate(updatedDate)}</time>
                              <span>·</span>
                              <span>{computeReadingTimeMinutes(post.body)} min</span>
                            </div>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                ) : (
                  <p className="text-xs text-[#5C5E66] dark:text-[#8E9099] py-2">
                    No published studies in this desk yet.
                  </p>
                )}
              </section>
            );
          })}
        </div>
      </section>

      {/* Band 2: Curated Research Tracks */}
      {seriesGroups.length > 0 && (
        <section id="nyt-series" aria-labelledby="sitemap-series-heading" className="space-y-6">
          <div className="flex flex-wrap items-baseline justify-between gap-2 pb-2.5 border-b border-black/[0.12] dark:border-white/[0.14]">
            <h2
              id="sitemap-series-heading"
              className="font-display text-lg font-bold tracking-[-0.02em] text-[#0A0A0C] dark:text-[#F5F5F7]"
            >
              Curated Research Tracks
            </h2>
            <span className="font-mono text-xs text-[#5C5E66] dark:text-[#8E9099]">
              Multi-part monograph collections
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-8">
            {seriesGroups.map(([seriesTitle, seriesPosts]) => (
              <div key={seriesTitle} className="space-y-2 min-w-0">
                <div className="flex items-baseline justify-between pb-2 border-t border-black/[0.25] dark:border-white/[0.25] border-b border-b-black/[0.10] dark:border-b-white/[0.12] pt-2.5">
                  <button
                    type="button"
                    onClick={() => onNavigate({ type: 'series' })}
                    className="font-display text-sm font-bold text-[#0A0A0C] dark:text-[#F5F5F7] hover:text-[#0052FF] dark:hover:text-[#3B82F6] transition-colors cursor-pointer text-left"
                  >
                    {seriesTitle} &rarr;
                  </button>
                  <span className="font-mono text-[11px] text-[#5C5E66] dark:text-[#8E9099] tabular-nums shrink-0">
                    {seriesPosts.length} {seriesPosts.length === 1 ? 'study' : 'studies'}
                  </span>
                </div>
                <ul className="divide-y divide-black/[0.08] dark:divide-white/[0.10]">
                  {seriesPosts.map((p) => (
                    <li key={p.id} className="py-2">
                      <button
                        type="button"
                        onClick={() => onOpenArticle(p.slug)}
                        className="group w-full text-left cursor-pointer"
                      >
                        <div className="text-[13px] font-medium text-[#2C2D33] dark:text-[#D4D4D8] group-hover:text-[#0052FF] dark:group-hover:text-[#3B82F6] transition-colors leading-snug">
                          {p.title}
                        </div>
                        <div className="font-mono text-[10.5px] text-[#5C5E66] dark:text-[#8E9099] mt-0.5">
                          {formatDisplayDate(p.date)}
                        </div>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Band 3: Broadsheet Lower Directory Columns (Hubs / Archives by Year / Policies & Endpoints) */}
      <section
        id="nyt-hubs"
        aria-label="Primary directories, year archives, and crawler endpoints"
        className="pt-8 border-t-2 border-[#0A0A0C] dark:border-[#F5F5F7] grid grid-cols-1 md:grid-cols-3 gap-8"
      >
        <div className="space-y-2">
          <div className="flex items-baseline justify-between pb-2 border-b border-black/[0.12] dark:border-white/[0.14]">
            <h3 className="font-mono text-[11px] font-bold uppercase tracking-[0.12em] text-[#0A0A0C] dark:text-[#F5F5F7]">
              Primary Directories
            </h3>
            <span className="font-mono text-[11px] text-[#5C5E66] dark:text-[#8E9099]">Navigation</span>
          </div>
          <ul className="divide-y divide-black/[0.08] dark:divide-white/[0.10]">
            {PRIMARY_HUBS.slice(0, 5).map((hub) => (
              <li key={hub.path}>
                <button
                  type="button"
                  onClick={() => onNavigate(hub.route)}
                  className="group w-full py-2.5 flex items-baseline justify-between gap-3 text-left cursor-pointer"
                >
                  <span className="text-xs font-semibold text-[#0A0A0C] dark:text-[#F5F5F7] group-hover:text-[#0052FF] dark:group-hover:text-[#3B82F6] transition-colors">
                    {hub.label}
                  </span>
                  <code className="font-mono text-[11px] text-[#5C5E66] dark:text-[#8E9099] inline-flex items-center gap-1 shrink-0">
                    {hub.path}
                    <ArrowUpRight className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity" />
                  </code>
                </button>
              </li>
            ))}
          </ul>
        </div>

        <div className="space-y-2">
          <div className="flex items-baseline justify-between pb-2 border-b border-black/[0.12] dark:border-white/[0.14]">
            <h3 className="font-mono text-[11px] font-bold uppercase tracking-[0.12em] text-[#0A0A0C] dark:text-[#F5F5F7]">
              Archives by Year
            </h3>
            <span className="font-mono text-[11px] text-[#5C5E66] dark:text-[#8E9099]">Chronological</span>
          </div>
          <ul className="divide-y divide-black/[0.08] dark:divide-white/[0.10]">
            {yearCounts.map(([year, count]) => (
              <li key={year}>
                <button
                  type="button"
                  onClick={() => onNavigate({ type: 'archive' })}
                  className="group w-full py-2.5 flex items-baseline justify-between gap-3 text-left cursor-pointer"
                >
                  <span className="text-xs font-semibold text-[#0A0A0C] dark:text-[#F5F5F7] group-hover:text-[#0052FF] dark:group-hover:text-[#3B82F6] transition-colors">
                    {year} Monographs
                  </span>
                  <span className="font-mono text-[11px] text-[#5C5E66] dark:text-[#8E9099] tabular-nums">
                    {count} {count === 1 ? 'entry' : 'entries'}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>

        <div className="space-y-2">
          <div className="flex items-baseline justify-between pb-2 border-b border-black/[0.12] dark:border-white/[0.14]">
            <h3 className="font-mono text-[11px] font-bold uppercase tracking-[0.12em] text-[#0A0A0C] dark:text-[#F5F5F7]">
              Charter &amp; Endpoints
            </h3>
            <span className="font-mono text-[11px] text-[#5C5E66] dark:text-[#8E9099]">Policy &amp; Crawlers</span>
          </div>
          <ul className="divide-y divide-black/[0.08] dark:divide-white/[0.10]">
            {PRIMARY_HUBS.slice(5).map((hub) => (
              <li key={hub.path}>
                <button
                  type="button"
                  onClick={() => onNavigate(hub.route)}
                  className="group w-full py-2.5 flex items-baseline justify-between gap-3 text-left cursor-pointer"
                >
                  <span className="text-xs font-semibold text-[#0A0A0C] dark:text-[#F5F5F7] group-hover:text-[#0052FF] dark:group-hover:text-[#3B82F6] transition-colors">
                    {hub.label}
                  </span>
                  <code className="font-mono text-[11px] text-[#5C5E66] dark:text-[#8E9099]">{hub.path}</code>
                </button>
              </li>
            ))}
            <li>
              <a
                href="/sitemap.xml"
                target="_blank"
                rel="noopener noreferrer"
                className="w-full py-2.5 flex items-baseline justify-between gap-3 text-xs font-semibold text-[#0A0A0C] dark:text-[#F5F5F7] hover:text-[#0052FF] dark:hover:text-[#3B82F6] transition-colors"
              >
                <span>XML Sitemap</span>
                <code className="font-mono text-[11px] text-[#5C5E66] dark:text-[#8E9099]">/sitemap.xml</code>
              </a>
            </li>
            <li>
              <a
                href="/robots.txt"
                target="_blank"
                rel="noopener noreferrer"
                className="w-full py-2.5 flex items-baseline justify-between gap-3 text-xs font-semibold text-[#0A0A0C] dark:text-[#F5F5F7] hover:text-[#0052FF] dark:hover:text-[#3B82F6] transition-colors"
              >
                <span>Robots Rules</span>
                <code className="font-mono text-[11px] text-[#5C5E66] dark:text-[#8E9099]">/robots.txt</code>
              </a>
            </li>
          </ul>
        </div>
      </section>
    </div>
  );
}
