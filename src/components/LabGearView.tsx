import { useMemo, useState } from 'react';
import { ArrowRight, Search } from 'lucide-react';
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
      <header className="pb-8 border-b border-[#0F1419]/[0.14] dark:border-[#E6EDF5]/[0.12] flex flex-col lg:flex-row lg:items-end justify-between gap-6">
        <div className="max-w-2xl">
          <p className="text-xs font-mono font-semibold uppercase tracking-[0.08em] text-[#1E40AF] dark:text-[#60A5FA] mb-2">
            techjournal · Reference Hardware Bench
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-[-0.025em] text-[#0F1419] dark:text-[#E6EDF5] mb-3">
            Reference Hardware &amp; Verification Bench
          </h1>
          <p className="text-base text-[#27303A] dark:text-[#B8C3D1]">
            The workstations, sandboxed Linux hosts, memory-bandwidth rigs, and provenance keys techjournal tests against to publish reproducible field measurements.
          </p>
        </div>

        <div className="relative w-full lg:w-72 shrink-0">
          <Search className="w-4 h-4 text-[#5B6573] dark:text-[#7D899B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter rigs, runtimes, or specs..."
            className="w-full pl-10 pr-4 py-2 text-xs rounded-[4px] border border-[#0F1419]/[0.14] dark:border-[#E6EDF5]/[0.14] bg-[#F4F5F7] dark:bg-[#111620] text-[#0F1419] dark:text-[#E6EDF5] placeholder:text-[#7D899B] focus:outline-none focus:ring-2 focus:ring-[#1E40AF] dark:focus:ring-[#60A5FA]"
          />
        </div>
      </header>

      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {CATEGORIES.map((cat) => {
          const active = filter === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => setFilter(cat)}
              className={`px-3 py-1.5 text-xs font-medium rounded-[4px] border whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                active
                  ? 'bg-[#0F1419] text-[#FAFAFB] border-[#0F1419] dark:bg-[#E6EDF5] dark:text-[#0B0E14] dark:border-[#E6EDF5]'
                  : 'bg-[#F4F5F7] dark:bg-[#111620] text-[#27303A] dark:text-[#B8C3D1] border-[#0F1419]/[0.10] dark:border-[#E6EDF5]/[0.10] hover:border-[#0F1419]/30 dark:hover:border-[#E6EDF5]/30'
              }`}
            >
              {cat}
            </button>
          );
        })}
      </div>

      {items.length === 0 ? (
        <div className="py-16 text-center rounded-[4px] border border-[#0F1419]/[0.10] dark:border-[#E6EDF5]/[0.10] bg-[#F4F5F7] dark:bg-[#111620]">
          <p className="text-sm text-[#5B6573] dark:text-[#7D899B]">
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
                className="p-6 rounded-[4px] border border-[#0F1419]/[0.10] dark:border-[#E6EDF5]/[0.10] bg-[#F4F5F7] dark:bg-[#111620] flex flex-col justify-between gap-5"
              >
                <div>
                  <div className="flex items-center justify-between gap-3 text-xs mb-3">
                    <span className={`font-mono font-semibold uppercase tracking-[0.04em] ${color.text}`}>
                      {item.category}
                    </span>
                    <span className="font-mono text-[11px] text-[#5B6573] dark:text-[#7D899B]">
                      {item.role}
                    </span>
                  </div>

                  <h2 className="font-display text-xl font-semibold text-[#0F1419] dark:text-[#E6EDF5] mb-2">
                    {item.name}
                  </h2>

                  <div className="text-xs font-mono text-[#27303A] dark:text-[#B8C3D1] mb-3">
                    {item.platform}
                  </div>

                  <p className="text-sm leading-relaxed text-[#27303A] dark:text-[#B8C3D1] mb-4">
                    {item.notes}
                  </p>
                </div>

                <div className="pt-4 border-t border-[#0F1419]/[0.08] dark:border-[#E6EDF5]/[0.08] flex flex-wrap items-center justify-between gap-3">
                  <span className="font-mono text-[11px] text-[#5B6573] dark:text-[#7D899B]">
                    {item.specs}
                  </span>

                  {item.reviewSlug && (
                    <button
                      type="button"
                      onClick={() => onOpenArticle(item.reviewSlug!)}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1E40AF] dark:text-[#60A5FA] hover:underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer"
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
