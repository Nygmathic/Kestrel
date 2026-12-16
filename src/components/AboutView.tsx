import { AUTHOR_PROFILE } from '../data/posts';
import { BrandLogoMark } from './BrandLogo';

const COVERAGE_BEATS = [
  {
    num: '01',
    title: 'AI Systems & Local Compute',
    body: 'Practical guides on cutting cloud inference bills, sizing unified-memory rigs honestly, and stabilizing rapid software prototypes for real production traffic.',
  },
  {
    num: '02',
    title: 'Verification & Debugging Craft',
    body: 'Deterministic CI verification gates, profiling tools, and root-cause observability workflows built for an era where code arrives faster than human review.',
  },
  {
    num: '03',
    title: 'Linux Isolation & OS Hygiene',
    body: 'Kernel namespaces, Wayland security boundaries, and sandboxed workstation setups for running autonomous agents safely around real credentials.',
  },
  {
    num: '04',
    title: 'Trust & Identity Provenance',
    body: 'Cryptographic provenance, passkey defenses against voice and video cloning, and practical security hygiene for modern engineering teams.',
  },
];

const EDITORIAL_PRINCIPLES = [
  {
    step: '01',
    title: 'Empirical Measurements Over Summary',
    body: 'Anyone can ask an AI chatbot to summarize a changelog. Every guide on techjournal includes live bench numbers, failure modes, and reproducible verification steps tested on real hardware.',
  },
  {
    step: '02',
    title: 'Built for Reference & Offline Study',
    body: 'Download any article cleanly as a formatted PDF for team review or technical context, bookmark playbooks into your reading queue, and apply tested configurations directly.',
  },
  {
    step: '03',
    title: 'Zero Hype, Zero Sponsored Verdicts',
    body: 'No recycled press releases, tracking walls, or paid placements. Every guide is researched, benchmarked, and published independently.',
  },
];

export function AboutView() {
  return (
    <div className="space-y-16">
      <section className="pb-14 border-b border-black/[0.12] dark:border-white/[0.14] grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
        <div className="lg:col-span-5">
          <div className="aspect-[4/3] w-full rounded-2xl border border-black/[0.14] dark:border-white/[0.16] bg-[#F4F4F6] dark:bg-[#0D1B33] relative overflow-hidden flex flex-col items-center justify-center p-8">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 h-px bg-black/[0.06] dark:bg-white/[0.07]"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 left-1/2 -translate-x-1/2 w-px bg-black/[0.06] dark:bg-white/[0.07]"
            />
            <div className="relative z-10 flex flex-col items-center gap-5 text-center">
              <BrandLogoMark size={92} />
              <div className="space-y-1">
                <div className="inline-flex items-baseline gap-0.5 font-display text-xl font-extrabold uppercase tracking-[0.18em] text-[#0A0A0C] dark:text-[#F5F5F7]">
                  <span>techjournal</span>
                  <span aria-hidden="true" className="text-[#0052FF] dark:text-[#3B82F6]">
                    /
                  </span>
                </div>
                <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#5C5E66] dark:text-[#8E9099]">
                  Independent Technical Publication
                </div>
              </div>
            </div>
          </div>
          <p className="mt-3.5 text-xs font-mono text-[#5C5E66] dark:text-[#8E9099]">
            techjournal · Publication Emblem
          </p>
        </div>

        <div className="lg:col-span-7 space-y-5">
          <div>
            <p className="text-xs font-mono font-semibold uppercase tracking-[0.12em] text-[#0052FF] dark:text-[#3B82F6] mb-2.5">
              Independent Publication · Technical Research Journal
            </p>
            <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-[-0.04em] text-[#0A0A0C] dark:text-[#F5F5F7] mb-4">
              About techjournal
            </h1>
            <p className="text-base sm:text-[17px] leading-[1.64] text-[#2C2D33] dark:text-[#D4D4D8]">
              <strong className="font-semibold text-[#0A0A0C] dark:text-[#F5F5F7]">
                techjournal
              </strong>{' '}
              is an independent technology and systems engineering publication built around real-world benchmarks, architecture trade-offs, and reproducible workflows.
            </p>
          </div>

          <p className="text-sm sm:text-base leading-[1.7] text-[#2C2D33] dark:text-[#D4D4D8]">
            Every study we publish addresses the practical operational challenges software and infrastructure teams encounter in daily production: auditing machine-authored pull requests through deterministic test harnesses, running local open-weight models economically without recurring cloud dependency, isolating autonomous command runners away from sensitive workstation credentials, sizing memory bandwidth honestly against real hardware physics, and preserving durable systems engineering discipline across the entire stack.
          </p>

          <dl className="pt-6 border-t border-black/[0.12] dark:border-white/[0.14] grid grid-cols-1 sm:grid-cols-3 gap-6 text-xs">
            <div>
              <dt className="text-[#5C5E66] dark:text-[#8E9099] mb-1">Publication</dt>
              <dd className="font-semibold text-[#0A0A0C] dark:text-[#F5F5F7]">
                techjournal
              </dd>
            </div>
            <div>
              <dt className="text-[#5C5E66] dark:text-[#8E9099] mb-1">Communication</dt>
              <dd className="font-mono">
                <a
                  href={`mailto:${AUTHOR_PROFILE.communicationEmail}`}
                  className="text-[#0052FF] dark:text-[#3B82F6] hover:underline underline-offset-4"
                >
                  {AUTHOR_PROFILE.communicationEmail}
                </a>
              </dd>
            </div>
            <div>
              <dt className="text-[#5C5E66] dark:text-[#8E9099] mb-1">Editorial Desk</dt>
              <dd className="font-mono">
                <a
                  href={`mailto:${AUTHOR_PROFILE.email}`}
                  className="text-[#0A0A0C] dark:text-[#F5F5F7] hover:text-[#0052FF] dark:hover:text-[#3B82F6] hover:underline underline-offset-4 transition-colors"
                >
                  {AUTHOR_PROFILE.email}
                </a>
              </dd>
            </div>
          </dl>
        </div>
      </section>

      {/* Bordered Swiss Methodology Grid */}
      <section className="space-y-6">
        <div className="text-xs font-mono font-semibold uppercase tracking-[0.12em] text-[#0052FF] dark:text-[#3B82F6]">
          Engineering Methodology
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 border border-black/[0.12] dark:border-white/[0.14] rounded-2xl overflow-hidden divide-y md:divide-y-0 md:divide-x divide-black/[0.10] dark:divide-white/[0.12]">
          {EDITORIAL_PRINCIPLES.map((item) => (
            <div key={item.step} className="p-6 space-y-2.5">
              <div className="text-xs font-mono font-semibold text-[#0052FF] dark:text-[#3B82F6]">
                {item.step}
              </div>
              <h2 className="font-display text-lg font-bold text-[#0A0A0C] dark:text-[#F5F5F7]">
                {item.title}
              </h2>
              <p className="text-sm leading-relaxed text-[#2C2D33] dark:text-[#D4D4D8]">
                {item.body}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Coverage Scope */}
      <section className="space-y-8">
        <div>
          <h2 className="font-display text-2xl sm:text-[28px] font-bold tracking-[-0.03em] text-[#0A0A0C] dark:text-[#F5F5F7] mb-2">
            Research Domains &amp; Engineering Scope
          </h2>
          <p className="text-sm sm:text-base text-[#2C2D33] dark:text-[#D4D4D8] max-w-2xl">
            Focused investigation built around real engineering bottlenecks across AI systems, reliability, Linux, and security.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 border border-black/[0.12] dark:border-white/[0.14] rounded-2xl overflow-hidden">
          {COVERAGE_BEATS.map((beat, idx) => (
            <div
              key={beat.title}
              className={`p-6 border-b border-black/[0.10] dark:border-white/[0.12] ${
                idx % 2 === 0 ? 'md:border-r' : ''
              }`}
            >
              <div className="flex items-baseline gap-2.5 mb-2">
                <span className="font-mono text-xs font-semibold text-[#0052FF] dark:text-[#3B82F6]">{beat.num}</span>
                <h3 className="font-display text-lg font-bold text-[#0A0A0C] dark:text-[#F5F5F7]">
                  {beat.title}
                </h3>
              </div>
              <p className="text-sm leading-relaxed text-[#2C2D33] dark:text-[#D4D4D8]">
                {beat.body}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Closing Editorial Charter Paragraph */}
      <section className="pt-8 border-t border-black/[0.12] dark:border-white/[0.14]">
        <p className="text-sm sm:text-base leading-[1.75] text-[#2C2D33] dark:text-[#D4D4D8] max-w-3xl">
          As a living reference monograph series, techjournal treats every field guide as continuously maintained engineering documentation rather than a disposable feed item. Whenever kernel interfaces evolve, new silicon architectures arrive on our test bench, or readers report subtler edge cases from production deployments, we re-measure the underlying numbers, revise the affected playbooks, and record each refinement transparently so practitioners can rely on these pages as a durable, long-term technical archive free from sponsored hype or algorithmic noise.
        </p>
      </section>
    </div>
  );
}
