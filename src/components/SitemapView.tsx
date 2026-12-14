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
  { label: 'Front Page', path: '/', route: { type: 'home' }, note: 'Lead monograph, dispatch rail & special reports' },
  { label: 'Research Series', path: '/series', route: { type: 'series' }, note: 'Multi-part thematic study tracks' },
  { label: 'Complete Archive', path: '/archive', route: { type: 'archive' }, note: 'Chronological catalog of all published guides' },
  { label: 'Test Bench Hardware', path: '/lab-gear', route: { type: 'lab-gear' }, note: 'Verified reference workstations & lab rigs' },
  { label: 'Saved Reading List', path: '/bookmarks', route: { type: 'bookmarks' }, note: 'Browser-local offline reading queue' },
  { label: 'About & Charter', path: '/about', route: { type: 'about' }, note: 'Editorial standards and coverage scope' },
  { label: 'Privacy Policy', path: '/privacy', route: { type: 'privacy' }, note: 'Zero-telemetry architecture commitment' },
  { label: 'Terms of Use', path: '/terms', route: { type: 'terms' }, note: 'Content licensing and benchmark disclosure' },
];

export function SitemapView({ posts, onNavigate, onOpenArticle }: SitemapViewProps) {
  const deskGroups = useMemo(() => {
    return DESK_ORDER.map((section) => ({
      section,
      items: posts.filter((p) => p.section === section),
    }));
  }, [posts]);

  const seriesNames = useMemo(() => {
    const seen = new Set<string>();
    const list: string[] = [];
    for (const post of posts) {
      if (post.series && !seen.has(post.series)) {
        seen.add(post.series);
        list.push(post.series);
      }
    }
    return list;
  }, [posts]);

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
    <div className="space-y-14">
      {/* Masthead */}
      <header className="pb-9 border-b border-black/[0.12] dark:border-white/[0.14]">
        <div className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#0052FF] dark:text-[#3B82F6] mb-3">
          Directory · Sitemap
        </div>
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div>
            <h1 className="font-display text-[32px] sm:text-[46px] font-bold leading-[1.06] tracking-[-0.04em] text-[#0A0A0C] dark:text-[#F5F5F7] mb-3">
              Publication Sitemap
            </h1>
            <p className="text-sm sm:text-base text-[#2C2D33] dark:text-[#D4D4D8] max-w-2xl leading-relaxed">
              Complete architectural index of editorial hubs, topic desks, research tracks, and every published field guide on techjournal.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <a
              href="/sitemap.xml"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-mono font-medium rounded-[3px] border border-[#0052FF]/25 bg-[#F4F7FF] text-[#0041CC] hover:bg-[#E6EEFF] hover:border-[#0052FF]/50 dark:border-white/[0.16] dark:bg-[#0D1B33] dark:text-[#F3F6FC] dark:hover:border-white transition-colors"
            >
              <FileCode2 className="w-3.5 h-3.5 text-[#0052FF] dark:text-[#3B82F6]" />
              <span>/sitemap.xml</span>
            </a>
            <button
              type="button"
              onClick={handleDownloadXml}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-[3px] bg-[#0052FF] hover:bg-[#0041CC] text-white dark:bg-[#3B82F6] dark:hover:bg-[#60A5FA] dark:text-white transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export XML</span>
            </button>
          </div>
        </div>
        <div className="mt-6 flex flex-wrap gap-6 font-mono text-xs text-[#5C5E66] dark:text-[#8E9099] tabular-nums">
          <span>{PRIMARY_HUBS.length} primary routes</span>
          <span>/</span>
          <span>{DESK_ORDER.length} editorial desks</span>
          <span>/</span>
          <span>{seriesNames.length} research tracks</span>
          <span>/</span>
          <span>{posts.length} indexed monographs</span>
        </div>
      </header>

      {/* Primary Hubs */}
      <section aria-labelledby="sitemap-hubs-heading">
        <div className="flex items-baseline justify-between pb-3 mb-5 border-b border-black/[0.12] dark:border-white/[0.14]">
          <h2
            id="sitemap-hubs-heading"
            className="font-display text-lg font-bold tracking-[-0.02em] text-[#0A0A0C] dark:text-[#F5F5F7]"
          >
            Primary Hubs &amp; Directories
          </h2>
          <span className="font-mono text-xs text-[#5C5E66] dark:text-[#8E9099]">Core Architecture</span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-10">
          {PRIMARY_HUBS.map((hub) => (
            <button
              key={hub.path}
              type="button"
              onClick={() => onNavigate(hub.route)}
              className="group flex items-baseline justify-between gap-4 py-3.5 border-b border-black/[0.08] dark:border-white/[0.10] text-left cursor-pointer"
            >
              <div>
                <div className="font-display text-sm font-semibold text-[#0A0A0C] dark:text-[#F5F5F7] group-hover:text-[#0052FF] dark:group-hover:text-[#3B82F6] transition-colors">
                  {hub.label}
                </div>
                <div className="text-xs text-[#5C5E66] dark:text-[#8E9099] mt-0.5">{hub.note}</div>
              </div>
              <span className="font-mono text-[11px] text-[#5C5E66] dark:text-[#8E9099] shrink-0 inline-flex items-center gap-1">
                {hub.path}
                <ArrowUpRight className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity" />
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* Editorial Desks & Published Guides */}
      <section aria-labelledby="sitemap-desks-heading" className="space-y-8">
        <div className="flex items-baseline justify-between pb-3 border-b border-black/[0.12] dark:border-white/[0.14]">
          <h2
            id="sitemap-desks-heading"
            className="font-display text-lg font-bold tracking-[-0.02em] text-[#0A0A0C] dark:text-[#F5F5F7]"
          >
            Editorial Desks &amp; Field Guides
          </h2>
          <span className="font-mono text-xs text-[#5C5E66] dark:text-[#8E9099]">By Topic Desk</span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-x-12 gap-y-10">
          {deskGroups.map(({ section, items }) => {
            const theme = getSectionTheme(section);
            return (
              <div key={section} className="space-y-3">
                <div className="flex items-baseline justify-between pb-2.5 border-b-2 border-[#0A0A0C] dark:border-[#F5F5F7]">
                  <button
                    type="button"
                    onClick={() => onNavigate({ type: 'section', section })}
                    className={`font-display text-base font-bold hover:underline cursor-pointer ${theme.text}`}
                  >
                    {section}
                  </button>
                  <span className="font-mono text-xs text-[#5C5E66] dark:text-[#8E9099] tabular-nums">
                    {items.length} {items.length === 1 ? 'study' : 'studies'}
                  </span>
                </div>

                {items.length > 0 ? (
                  <ul className="divide-y divide-black/[0.08] dark:divide-white/[0.10]">
                    {items.map((post) => {
                      const stageMeta = getGrowthStageMeta(getEffectiveGrowthStage(post));
                      const updatedDate = getLastTendedDate(post);
                      return (
                        <li key={post.id} className="py-3">
                          <button
                            type="button"
                            onClick={() => onOpenArticle(post.slug)}
                            className="group w-full text-left cursor-pointer"
                          >
                            <div className="font-display text-sm font-semibold text-[#0A0A0C] dark:text-[#F5F5F7] group-hover:text-[#0052FF] dark:group-hover:text-[#3B82F6] transition-colors leading-snug">
                              {post.title}
                            </div>
                            <div className="mt-1.5 flex flex-wrap items-center gap-2 font-mono text-[11px] text-[#5C5E66] dark:text-[#8E9099] tabular-nums">
                              <span
                                title={stageMeta.description}
                                aria-label={stageMeta.description}
                                className={`inline-block w-4 h-[3px] shrink-0 ${stageMeta.barClass}`}
                              />
                              <span>/posts/{post.slug}</span>
                              <span aria-hidden="true">/</span>
                              <time dateTime={updatedDate}>Updated {formatDisplayDate(updatedDate)}</time>
                              <span aria-hidden="true">/</span>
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
              </div>
            );
          })}
        </div>
      </section>

      {/* Crawler Endpoints */}
      <section
        aria-labelledby="sitemap-crawler-heading"
        className="pt-8 border-t border-black/[0.12] dark:border-white/[0.14] flex flex-wrap items-center justify-between gap-4 text-xs text-[#5C5E66] dark:text-[#8E9099]"
      >
        <div>
          <h2 id="sitemap-crawler-heading" className="font-mono uppercase tracking-[0.1em] text-[11px] mb-1">
            Crawler Endpoints
          </h2>
          <p>
            Search engines automatically index <code className="font-mono text-[#0A0A0C] dark:text-[#F5F5F7]">/sitemap.xml</code> and{' '}
            <code className="font-mono text-[#0A0A0C] dark:text-[#F5F5F7]">/robots.txt</code>.
          </p>
        </div>
        <div className="flex items-center gap-4 font-mono">
          <a
            href="/sitemap.xml"
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-[#0052FF] dark:hover:text-[#3B82F6] transition-colors"
          >
            sitemap.xml &rarr;
          </a>
          <a
            href="/robots.txt"
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-[#0052FF] dark:hover:text-[#3B82F6] transition-colors"
          >
            robots.txt &rarr;
          </a>
        </div>
      </section>
    </div>
  );
}
