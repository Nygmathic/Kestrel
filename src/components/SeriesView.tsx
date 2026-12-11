import { ArrowRight } from 'lucide-react';
import { Post } from '../types/blog';
import { computeReadingTimeMinutes, formatDisplayDate } from '../utils/hugoMarkdown';

interface SeriesViewProps {
  posts: Post[];
  onOpenArticle: (slug: string) => void;
}

const SERIES_DESCRIPTIONS: Record<string, string> = {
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
      <header className="pb-8 border-b border-black/[0.11] dark:border-white/[0.09]">
        <p className="text-xs font-mono font-semibold text-[#D91E4E] dark:text-[#DF748E] mb-2 tabular-nums">
          Curated Reading Tracks · {seriesEntries.length} series
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-[-0.03em] text-[#181A20] dark:text-[#C9D0DC] mb-3">
          In-Depth Field Series
        </h1>
        <p className="text-base text-[#494D58] dark:text-[#AAB2C2] max-w-2xl">
          Structured multi-part guides tackling reliability, local AI compute economics, Linux isolation, and digital trust.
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
              className="p-6 sm:p-8 rounded-2xl border border-black/[0.09] dark:border-white/[0.08] bg-[#F7F7F5] dark:bg-[#191C23]"
            >
              <div className="pb-6 border-b border-black/[0.08] dark:border-white/[0.08] mb-6">
                <div className="text-xs font-mono font-semibold text-[#D91E4E] dark:text-[#DF748E] mb-2 tabular-nums">
                  Series {String(sIdx + 1).padStart(2, '0')} · {series.posts.length} parts · {totalMinutes} min total
                </div>
                <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-[-0.024em] text-[#181A20] dark:text-[#C9D0DC]">
                  {series.name}
                </h2>
                <p className="text-sm leading-relaxed text-[#494D58] dark:text-[#AAB2C2] max-w-2xl mt-2">
                  {series.description}
                </p>
              </div>

              <ol className="divide-y divide-black/[0.08] dark:divide-white/[0.08]">
                {series.posts.map((post, idx) => (
                  <li key={post.id} className="py-5 first:pt-0 last:pb-0">
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-3 md:gap-6 items-baseline">
                      <div className="md:col-span-2 text-xs font-mono text-[#616572] dark:text-[#7D8596] tabular-nums">
                        Part {String(post.seriesOrder ?? idx + 1).padStart(2, '0')}
                      </div>
                      <div className="md:col-span-8">
                        <h3 className="font-display text-lg font-bold tracking-[-0.02em] text-[#181A20] dark:text-[#C9D0DC] mb-1">
                          <button
                            type="button"
                            onClick={() => onOpenArticle(post.slug)}
                            className="text-left hover:text-[#D91E4E] dark:hover:text-[#DF748E] transition-colors cursor-pointer"
                          >
                            {post.title}
                          </button>
                        </h3>
                        <p className="text-sm text-[#494D58] dark:text-[#AAB2C2]">{post.summary}</p>
                      </div>
                      <div className="md:col-span-2 md:text-right flex md:flex-col items-center md:items-end justify-between gap-1 text-xs text-[#616572] dark:text-[#7D8596] tabular-nums">
                        <span>{formatDisplayDate(post.date)}</span>
                        <button
                          type="button"
                          onClick={() => onOpenArticle(post.slug)}
                          className="inline-flex items-center gap-1 font-semibold text-[#181A20] dark:text-[#C9D0DC] hover:text-[#D91E4E] dark:hover:text-[#DF748E] cursor-pointer"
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
