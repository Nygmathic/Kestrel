import { ArrowRight } from 'lucide-react';
import { Post } from '../types/blog';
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
    <div className="space-y-12">
      <header className="pb-8 border-b border-[#0F1419]/[0.14] dark:border-[#E6EDF5]/[0.12]">
        <p className="text-xs font-mono font-semibold uppercase tracking-[0.08em] text-[#1E40AF] dark:text-[#60A5FA] mb-2 tabular-nums">
          Structured Research Tracks · {seriesEntries.length} series
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-[-0.025em] text-[#0F1419] dark:text-[#E6EDF5] mb-3">
          In-Depth Research Series
        </h1>
        <p className="text-base text-[#27303A] dark:text-[#B8C3D1] max-w-2xl">
          Structured multi-part monographs tackling reliability, local AI compute economics, Linux isolation, and digital trust.
        </p>
      </header>

      <div className="space-y-8">
        {seriesEntries.map((series, sIdx) => {
          const totalMinutes = series.posts.reduce(
            (sum, p) => sum + computeReadingTimeMinutes(p.body),
            0
          );

          return (
            <section
              key={series.name}
              className="p-6 sm:p-8 rounded-[4px] border border-[#0F1419]/[0.10] dark:border-[#E6EDF5]/[0.10] bg-[#F4F5F7] dark:bg-[#111620]"
            >
              <div className="pb-6 border-b border-[#0F1419]/[0.08] dark:border-[#E6EDF5]/[0.08] mb-6">
                <div className="text-xs font-mono font-semibold uppercase tracking-[0.06em] text-[#1E40AF] dark:text-[#60A5FA] mb-2 tabular-nums">
                  Series {String(sIdx + 1).padStart(2, '0')} · {series.posts.length} parts · {totalMinutes} min total
                </div>
                <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#0F1419] dark:text-[#E6EDF5]">
                  {series.name}
                </h2>
                <p className="text-sm leading-relaxed text-[#27303A] dark:text-[#B8C3D1] max-w-2xl mt-2">
                  {series.description}
                </p>
              </div>

              <ol className="divide-y divide-[#0F1419]/[0.08] dark:divide-[#E6EDF5]/[0.08]">
                {series.posts.map((post, idx) => (
                  <li key={post.id} className="py-5 first:pt-0 last:pb-0">
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-3 md:gap-6 items-baseline">
                      <div className="md:col-span-2 text-xs font-mono text-[#5B6573] dark:text-[#7D899B] tabular-nums">
                        Part {String(post.seriesOrder ?? idx + 1).padStart(2, '0')}
                      </div>
                      <div className="md:col-span-8">
                        <h3 className="font-display text-lg font-semibold text-[#0F1419] dark:text-[#E6EDF5] mb-1">
                          <button
                            type="button"
                            onClick={() => onOpenArticle(post.slug)}
                            className="text-left hover:text-[#1E40AF] dark:hover:text-[#60A5FA] transition-colors cursor-pointer"
                          >
                            {post.title}
                          </button>
                        </h3>
                        <p className="text-sm text-[#27303A] dark:text-[#B8C3D1]">{post.summary}</p>
                      </div>
                      <div className="md:col-span-2 md:text-right flex md:flex-col items-center md:items-end justify-between gap-1 text-xs text-[#5B6573] dark:text-[#7D899B] tabular-nums">
                        <span>{formatDisplayDate(post.date)}</span>
                        <button
                          type="button"
                          onClick={() => onOpenArticle(post.slug)}
                          className="inline-flex items-center gap-1 font-semibold text-[#0F1419] dark:text-[#E6EDF5] hover:text-[#1E40AF] dark:hover:text-[#60A5FA] cursor-pointer"
                        >
                          <span>Read</span>
                          <ArrowRight className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  </li>
                ))}
              </ol>
            </section>
          );
        })}
      </div>
    </div>
  );
}
