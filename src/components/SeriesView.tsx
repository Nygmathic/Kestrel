import { ArrowRight } from 'lucide-react';
import { Post } from '../types/blog';
import {
  getEffectiveGrowthStage,
  getGrowthStageMeta,
  getLastTendedDate,
} from '../utils/gardenGraph';
import { computeReadingTimeMinutes, formatDisplayDate } from '../utils/hugoMarkdown';

interface SeriesViewProps {
  posts: Post[];
  onOpenArticle: (slug: string) => void;
}

const SERIES_DESCRIPTIONS: Record<string, string> = {
  'Linux Workstation Architecture':
    'Evaluating Wayland compositors, Rust desktop ecosystems, immutable OS baselines, and workstation upgrade hygiene.',
  'Post-AI Engineering Reliability':
    'Practical engineering gates, runtime observability, and verification playbooks for shipping trustworthy software alongside AI code generation.',
  'Sovereign Compute & Sandboxing':
    'Running local models economically, sizing unified memory bandwidth honestly, and isolating autonomous agents safely on Linux workstations.',
  'Resilient Systems & Provenance':
    'Building local-first data engines and cryptographic verification workflows that keep people and teams independent in an era of synthetic noise.',
};

export function SeriesView({ posts, onOpenArticle }: SeriesViewProps) {
  const seriesMap = new Map<string, Post[]>();

  for (const post of posts) {
    if (!post.series) continue;
    const list = seriesMap.get(post.series) || [];
    list.push(post);
    seriesMap.set(post.series, list);
  }

  const seriesEntries = Array.from(seriesMap.entries()).map(([name, items]) => ({
    name,
    description:
      SERIES_DESCRIPTIONS[name] ||
      'A multi-part engineering sequence designed to solve recurring technical bottlenecks.',
    posts: [...items].sort((a, b) => (a.seriesOrder ?? 99) - (b.seriesOrder ?? 99)),
  }));

  return (
    <div className="space-y-14">
      <header className="pb-10 border-b border-[#0A0A0C]/16 dark:border-white/[0.16]">
        <p className="text-xs font-mono font-semibold uppercase tracking-[0.12em] text-[#0052FF] dark:text-[#3B82F6] mb-2.5 tabular-nums">
          Structured Research Tracks · {seriesEntries.length} series
        </p>
        <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-[-0.04em] text-[#0A0A0C] dark:text-[#F7F7F9] mb-3.5">
          In-Depth Research Series
        </h1>
        <p className="text-base sm:text-[17px] text-[#232429] dark:text-[#D8DAE0] max-w-2xl">
          Structured multi-part tracks tackling reliability, local AI compute economics, Linux isolation, and digital trust.
        </p>
      </header>

      <div className="divide-y divide-[#0A0A0C]/15 dark:divide-white/[0.16]">
        {seriesEntries.map((series, sIdx) => {
          const totalMinutes = series.posts.reduce(
            (sum, p) => sum + computeReadingTimeMinutes(p.body),
            0
          );

          return (
            <section
              key={series.name}
              className="py-12 first:pt-2 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start"
            >
              <div className="lg:col-span-4">
                <div className="text-xs font-mono font-semibold uppercase tracking-[0.08em] text-[#0052FF] dark:text-[#3B82F6] mb-2 tabular-nums">
                  Series {String(sIdx + 1).padStart(2, '0')} · {series.posts.length} parts · {totalMinutes} min
                </div>
                <h2 className="font-display text-2xl sm:text-[26px] font-bold tracking-[-0.03em] text-[#0A0A0C] dark:text-[#F5F5F7]">
                  {series.name}
                </h2>
                <p className="font-serif text-[14.5px] leading-relaxed text-[#2C2D33] dark:text-[#D4D4D8] mt-3">
                  {series.description}
                </p>
              </div>

              <ol className="lg:col-span-8 divide-y divide-black/[0.08] dark:divide-white/[0.10] border-t lg:border-t-0 border-black/[0.08] dark:border-white/[0.10] pt-4 lg:pt-0">
                {series.posts.map((post, idx) => {
                  const stageMeta = getGrowthStageMeta(getEffectiveGrowthStage(post));
                  const updatedDate = getLastTendedDate(post);
                  return (
                    <li key={post.id} className="py-5 first:pt-0 last:pb-0">
                      <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 sm:gap-6 items-baseline">
                        <div className="sm:col-span-2 flex items-center gap-2 text-xs font-mono text-[#5C5E66] dark:text-[#8E9099] tabular-nums">
                          <span
                            title={stageMeta.description}
                            aria-label={stageMeta.description}
                            className={`inline-block w-4 h-[3px] shrink-0 ${stageMeta.barClass}`}
                          />
                          <span>Part {String(post.seriesOrder ?? idx + 1).padStart(2, '0')}</span>
                        </div>
                        <div className="sm:col-span-7">
                          <h3 className="font-display text-lg font-semibold text-[#0A0A0C] dark:text-[#F5F5F7] mb-1">
                            <button
                              type="button"
                              onClick={() => onOpenArticle(post.slug)}
                              className="text-left hover:text-[#0052FF] dark:hover:text-[#3B82F6] transition-colors cursor-pointer"
                            >
                              {post.title}
                            </button>
                          </h3>
                          <p className="font-serif text-[14.5px] leading-[1.56] text-[#2C2D33] dark:text-[#D4D4D8]">{post.summary}</p>
                        </div>
                        <div className="sm:col-span-3 sm:text-right flex sm:flex-col items-center sm:items-end justify-between gap-1 text-xs font-mono text-[#5C5E66] dark:text-[#8E9099] tabular-nums">
                          <span>Updated {formatDisplayDate(updatedDate)}</span>
                          <button
                            type="button"
                            onClick={() => onOpenArticle(post.slug)}
                            className="inline-flex items-center gap-1 font-sans font-semibold text-[#0052FF] dark:text-[#3B82F6] hover:underline underline-offset-4 cursor-pointer"
                          >
                            <span>Read</span>
                            <ArrowRight className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ol>
            </section>
          );
        })}
      </div>
    </div>
  );
}
