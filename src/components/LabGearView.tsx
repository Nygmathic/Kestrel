import { useMemo, useState } from 'react';
import { ArrowRight, Search } from 'lucide-react';
import { LAB_GEAR_STACK } from '../data/labGear';
import { Post, TopicCategory } from '../types/blog';
import { getEffectiveGrowthStage, getGrowthStageMeta } from '../utils/gardenGraph';
import { getSectionTheme } from '../utils/sectionTheme';

interface LabGearViewProps {
  posts?: Post[];
  onOpenArticle: (slug: string) => void;
}

const CATEGORIES: ('All' | TopicCategory)[] = [
  'All',
  'AI Systems',
  'Engineering',
  'Linux',
  'Silicon',
  'Security',
  'Workflows',
];

export function LabGearView({ posts = [], onOpenArticle }: LabGearViewProps) {
  const [filter, setFilter] = useState<'All' | TopicCategory>('All');
  const [query, setQuery] = useState('');

  const postMap = useMemo(() => {
    const map = new Map<string, Post>();
    for (const p of posts) {
      map.set(p.slug, p);
    }
    return map;
  }, [posts]);

  const items = useMemo(() => {
    const q = query.trim().toLowerCase();
    return LAB_GEAR_STACK.filter((item) => {
      const catOk = filter === 'All' || item.category === filter;
      const qOk =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.platform.toLowerCase().includes(q) ||
        item.specs.toLowerCase().includes(q) ||
        item.notes.toLowerCase().includes(q);
      return catOk && qOk;
    });
  }, [filter, query]);

  return (
    <div className="space-y-12">
      <header className="pb-10 border-b border-[#0A0A0C]/16 dark:border-white/[0.16] flex flex-col lg:flex-row lg:items-end justify-between gap-6">
        <div className="max-w-2xl">
          <p className="text-xs font-mono font-semibold uppercase tracking-[0.12em] text-[#0052FF] dark:text-[#3B82F6] mb-2.5">
            techjournal · Reference Hardware Bench
          </p>
          <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-[-0.04em] text-[#0A0A0C] dark:text-[#F7F7F9] mb-3.5">
            Reference Hardware &amp; Verification Bench
          </h1>
          <p className="text-base sm:text-[17px] text-[#232429] dark:text-[#D8DAE0]">
            The workstations, sandboxed Linux hosts, memory-bandwidth rigs, and provenance keys techjournal tests against to publish reproducible field measurements.
          </p>
        </div>

        <div className="relative w-full lg:w-72 shrink-0">
          <Search className="w-4 h-4 text-[#4B4D56] dark:text-[#989AA4] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter rigs, runtimes, or specs..."
            className="w-full pl-10 pr-4 py-2 text-xs rounded-[2px] border border-[#0A0A0C]/18 dark:border-white/[0.18] bg-[#F6F7F9] dark:bg-[#0D1B33] text-[#0A0A0C] dark:text-[#F3F6FC] placeholder:text-[#8E9099] focus:outline-none focus:ring-2 focus:ring-[#0052FF] dark:focus:ring-[#3B82F6]"
          />
        </div>
      </header>

      <div className="flex items-center gap-6 overflow-x-auto border-b border-black/[0.10] dark:border-white/[0.12]">
        {CATEGORIES.map((cat) => {
          const active = filter === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => setFilter(cat)}
              className={`relative py-2.5 text-xs whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                active
                  ? 'font-semibold text-[#0A0A0C] dark:text-[#F5F5F7]'
                  : 'font-medium text-[#5C5E66] dark:text-[#8E9099] hover:text-[#0A0A0C] dark:hover:text-[#F5F5F7]'
              }`}
            >
              {cat}
              {active && (
                <span
                  aria-hidden="true"
                  className="absolute inset-x-0 bottom-0 h-[2px] bg-[#0052FF] dark:bg-[#3B82F6]"
                />
              )}
            </button>
          );
        })}
      </div>

      {items.length === 0 ? (
        <div className="py-16 text-center rounded-[3px] border border-black/[0.12] dark:border-white/[0.16] bg-[#F4F4F6] dark:bg-[#0D1B33]">
          <p className="text-sm text-[#5C5E66] dark:text-[#8E9099]">
            No lab hardware matched your filter.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 border border-[#0A0A0C]/16 dark:border-white/[0.16] rounded-[2px] overflow-hidden">
          {items.map((item, idx) => {
            const color = getSectionTheme(item.category);
            const candidateSlugs = Array.from(
              new Set([
                ...(item.reviewSlug ? [item.reviewSlug] : []),
                ...(item.relatedSlugs || []),
              ])
            );
            const linkedPosts = candidateSlugs
              .map((slug) => postMap.get(slug))
              .filter((p): p is Post => Boolean(p));

            return (
              <article
                key={item.id}
                className={`p-6 sm:p-7 border-b border-black/[0.10] dark:border-white/[0.12] flex flex-col justify-between gap-5 ${
                  idx % 2 === 0 ? 'md:border-r' : ''
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-3 text-xs mb-2.5">
                    <span className={`font-mono font-semibold uppercase tracking-[0.06em] ${color.text}`}>
                      {item.category}
                    </span>
                    <span className="font-mono text-[11px] text-[#5C5E66] dark:text-[#8E9099]">
                      {item.role}
                    </span>
                  </div>

                  <h2 className="font-display text-xl font-bold tracking-[-0.025em] text-[#0A0A0C] dark:text-[#F5F5F7] mb-1.5">
                    {item.name}
                  </h2>

                  <div className="text-xs font-mono text-[#2C2D33] dark:text-[#D4D4D8] mb-3">
                    {item.platform}
                  </div>

                  <p className="text-sm leading-relaxed text-[#2C2D33] dark:text-[#D4D4D8]">
                    {item.notes}
                  </p>
                </div>

                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <span className="font-mono text-[11px] text-[#5C5E66] dark:text-[#8E9099]">
                      {item.specs}
                    </span>

                    {linkedPosts.length === 0 && item.reviewSlug && (
                      <button
                        type="button"
                        onClick={() => onOpenArticle(item.reviewSlug!)}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0052FF] dark:text-[#3B82F6] hover:underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <span>Field Report</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  {linkedPosts.length > 0 && (
                    <div className="pt-3 border-t border-black/[0.08] dark:border-white/[0.10] space-y-2">
                      <div className="text-[10px] font-mono uppercase tracking-[0.08em] text-[#5C5E66] dark:text-[#8E9099]">
                        Validated Studies ({linkedPosts.length})
                      </div>
                      <ul className="space-y-1.5">
                        {linkedPosts.map((lp) => {
                          const stageMeta = getGrowthStageMeta(getEffectiveGrowthStage(lp));
                          return (
                            <li key={lp.slug} className="flex items-center justify-between gap-3 text-xs">
                              <button
                                type="button"
                                onClick={() => onOpenArticle(lp.slug)}
                                className="text-left font-medium text-[#0052FF] dark:text-[#3B82F6] hover:underline underline-offset-4 cursor-pointer truncate"
                              >
                                {lp.title}
                              </button>
                              <span
                                title={stageMeta.description}
                                aria-label={stageMeta.description}
                                className={`inline-block w-4 h-[3px] shrink-0 ${stageMeta.barClass}`}
                              />
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
