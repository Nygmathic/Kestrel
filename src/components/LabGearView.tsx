import { useMemo, useState } from 'react';
import { ArrowRight, Cpu, Search } from 'lucide-react';
import { LAB_GEAR_STACK } from '../data/labGear';
import { TopicCategory } from '../types/blog';
import { getSectionTheme } from '../utils/sectionTheme';

interface LabGearViewProps {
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

export function LabGearView({ onOpenArticle }: LabGearViewProps) {
  const [filter, setFilter] = useState<'All' | TopicCategory>('All');
  const [query, setQuery] = useState('');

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
    <div className="space-y-10">
      <header className="pb-8 border-b border-black/[0.11] dark:border-white/[0.09] flex flex-col lg:flex-row lg:items-end justify-between gap-6">
        <div className="max-w-2xl">
          <p className="text-xs font-mono font-semibold text-[#0E7490] dark:text-[#54B4C7] mb-2">
            techjournal · Reference Hardware Bench
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-[-0.03em] text-[#181A20] dark:text-[#C9D0DC] mb-3">
            Reference Hardware &amp; Verification Bench
          </h1>
          <p className="text-base text-[#494D58] dark:text-[#AAB2C2]">
            The workstations, sandboxed Linux hosts, memory-bandwidth rigs, and provenance keys techjournal tests against to publish reproducible field measurements.
          </p>
        </div>

        <div className="relative w-full lg:w-72 shrink-0">
          <Search className="w-4 h-4 text-[#616572] dark:text-[#7D8596] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter rigs, runtimes, or specs..."
            className="w-full pl-10 pr-4 py-2 text-xs rounded-xl border border-black/[0.1] dark:border-white/[0.1] bg-[#F7F7F5] dark:bg-[#191C23] text-[#181A20] dark:text-[#C9D0DC] placeholder:text-[#778092] focus:outline-none focus:ring-2 focus:ring-[#D91E4E]"
          />
        </div>
      </header>

      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {CATEGORIES.map((cat) => {
          const active = filter === cat;
          const color = cat !== 'All' ? getSectionTheme(cat) : null;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => setFilter(cat)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                active
                  ? 'bg-[#D91E4E] text-[#FFFFFF] border-[#D91E4E] dark:bg-[#242834] dark:text-[#DF748E] dark:border-[#DF748E]'
                  : 'bg-[#F7F7F5] dark:bg-[#191C23] text-[#494D58] dark:text-[#98A0B0] border-black/[0.09] dark:border-white/[0.08] hover:border-black/25 dark:hover:border-white/25'
              }`}
            >
              {color && <span className={`w-1.5 h-1.5 rounded-full ${color.dot}`} />}
              <span>{cat}</span>
            </button>
          );
        })}
      </div>

      {items.length === 0 ? (
        <div className="py-16 text-center rounded-2xl border border-black/[0.08] dark:border-white/[0.08] bg-[#F7F7F5] dark:bg-[#191C23]">
          <p className="text-sm text-[#616572] dark:text-[#AAB2C2]">
            No lab hardware matched your filter.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {items.map((item) => {
            const color = getSectionTheme(item.category);
            return (
              <article
                key={item.id}
                className="p-6 rounded-2xl border border-black/[0.09] dark:border-white/[0.08] bg-[#F7F7F5] dark:bg-[#191C23] flex flex-col justify-between gap-5"
              >
                <div>
                  <div className="flex items-center justify-between gap-3 text-xs mb-3">
                    <span className={`inline-flex items-center gap-1.5 font-mono font-semibold ${color.text}`}>
                      <span className={`w-1.5 h-1.5 rounded-full ${color.dot}`} />
                      <span>{item.category}</span>
                    </span>
                    <span className="font-mono text-[11px] text-[#616572] dark:text-[#7D8596]">
                      {item.role}
                    </span>
                  </div>

                  <h2 className="font-display text-xl font-bold tracking-[-0.02em] text-[#181A20] dark:text-[#C9D0DC] mb-2">
                    {item.name}
                  </h2>

                  <div className="flex items-center gap-2 text-xs font-mono text-[#2B2E36] dark:text-[#AAB2C2] mb-3">
                    <Cpu className={`w-3.5 h-3.5 shrink-0 ${color.text}`} />
                    <span>{item.platform}</span>
                  </div>

                  <p className="text-sm leading-relaxed text-[#494D58] dark:text-[#AAB2C2] mb-4">
                    {item.notes}
                  </p>
                </div>

                <div className="pt-4 border-t border-black/[0.08] dark:border-white/[0.08] flex flex-wrap items-center justify-between gap-3">
                  <span className="font-mono text-[11px] text-[#616572] dark:text-[#7D8596]">
                    {item.specs}
                  </span>

                  {item.reviewSlug && (
                    <button
                      type="button"
                      onClick={() => onOpenArticle(item.reviewSlug!)}
                      className={`inline-flex items-center gap-1.5 text-xs font-semibold ${color.text} hover:underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer`}
                    >
                      <span>Field Report</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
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
