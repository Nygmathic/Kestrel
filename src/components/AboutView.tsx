import { AUTHOR_PROFILE } from '../data/posts';
import { ResilientImage } from './ResilientImage';

const COVERAGE_BEATS = [
  {
    num: '01',
    title: 'AI Systems & Local Compute',
    body: 'Practical guides on cutting cloud inference bills, sizing unified-memory rigs honestly, and stabilizing AI-assisted prototypes for real production traffic.',
  },
  {
    num: '02',
    title: 'Verification & Debugging Craft',
    body: 'Deterministic CI verification gates, profiling tools, and root-cause observability workflows built for an era where code is generated faster than humans review it.',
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
    <div className="space-y-14">
      <section className="pb-12 border-b border-[#0F1419]/[0.14] dark:border-[#E6EDF5]/[0.12] grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
        <div className="lg:col-span-5">
          <div className="aspect-[4/3] w-full rounded-[4px] overflow-hidden border border-[#0F1419]/[0.12] dark:border-[#E6EDF5]/[0.10] bg-[#EAECEF] dark:bg-[#111620]">
            <ResilientImage
              src={AUTHOR_PROFILE.portrait}
              alt="techjournal hardware bench and engineering test systems"
              fallbackLabel="techjournal"
              className="w-full h-full object-cover"
            />
          </div>
          <p className="mt-3 text-xs font-mono text-[#5B6573] dark:text-[#7D899B]">
            techjournal · Engineering Bench
          </p>
        </div>

        <div className="lg:col-span-7 space-y-5">
          <div>
            <p className="text-xs font-mono font-semibold uppercase tracking-[0.08em] text-[#1E40AF] dark:text-[#60A5FA] mb-2">
              Independent Publication · Technical Research Journal
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-[-0.025em] text-[#0F1419] dark:text-[#E6EDF5] mb-4">
              About techjournal
            </h1>
            <p className="text-base sm:text-lg leading-relaxed text-[#27303A] dark:text-[#B8C3D1]">
              <strong className="font-semibold text-[#0F1419] dark:text-[#E6EDF5]">
                techjournal
              </strong>{' '}
              is an independent technology and systems engineering publication built around real-world benchmarks, architecture trade-offs, and reproducible workflows.
            </p>
          </div>

          <p className="text-sm leading-relaxed text-[#27303A] dark:text-[#B8C3D1]">
            techjournal exists to solve the hardest practical problems engineers face today: verifying generated software, securing workstations around autonomous agents, sizing local compute honestly, and preserving deep architectural craft.
          </p>

          <dl className="pt-5 border-t border-[#0F1419]/[0.08] dark:border-[#E6EDF5]/[0.08] grid grid-cols-1 sm:grid-cols-3 gap-6 text-xs">
            <div>
              <dt className="text-[#5B6573] dark:text-[#7D899B] mb-1">Publication</dt>
              <dd className="font-semibold text-[#0F1419] dark:text-[#E6EDF5]">
                techjournal
              </dd>
            </div>
            <div>
              <dt className="text-[#5B6573] dark:text-[#7D899B] mb-1">Communication</dt>
              <dd className="font-mono">
                <a
                  href={`mailto:${AUTHOR_PROFILE.communicationEmail}`}
                  className="text-[#1E40AF] dark:text-[#60A5FA] hover:underline underline-offset-4"
                >
                  {AUTHOR_PROFILE.communicationEmail}
                </a>
              </dd>
            </div>
            <div>
              <dt className="text-[#5B6573] dark:text-[#7D899B] mb-1">Editorial Desk</dt>
              <dd className="font-mono">
                <a
                  href={`mailto:${AUTHOR_PROFILE.email}`}
                  className="text-[#0F1419] dark:text-[#E6EDF5] hover:text-[#1E40AF] dark:hover:text-[#60A5FA] hover:underline underline-offset-4 transition-colors"
                >
                  {AUTHOR_PROFILE.email}
                </a>
              </dd>
            </div>
          </dl>
        </div>
      </section>

      {/* Methodology & Principles */}
      <section className="space-y-6">
        <div className="text-xs font-mono font-semibold uppercase tracking-[0.08em] text-[#1E40AF] dark:text-[#60A5FA]">
          Engineering Methodology
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {EDITORIAL_PRINCIPLES.map((item) => (
            <div
              key={item.step}
              className="p-6 rounded-[4px] border border-[#0F1419]/[0.10] dark:border-[#E6EDF5]/[0.10] bg-[#F4F5F7] dark:bg-[#111620] space-y-2.5"
            >
              <div className="text-xs font-mono font-semibold text-[#1E40AF] dark:text-[#60A5FA]">
                {item.step}
              </div>
              <h2 className="font-display text-lg font-semibold text-[#0F1419] dark:text-[#E6EDF5]">
                {item.title}
              </h2>
              <p className="text-sm leading-relaxed text-[#27303A] dark:text-[#B8C3D1]">
                {item.body}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Coverage Scope */}
      <section className="space-y-6">
        <div>
          <h2 className="font-display text-2xl font-semibold text-[#0F1419] dark:text-[#E6EDF5] mb-2">
            Research Domains &amp; Engineering Scope
          </h2>
          <p className="text-sm text-[#27303A] dark:text-[#B8C3D1] max-w-2xl">
            Focused investigation built around real engineering bottlenecks across AI systems, reliability, Linux, and security.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {COVERAGE_BEATS.map((beat) => (
            <div
              key={beat.title}
              className="p-6 rounded-[4px] border border-[#0F1419]/[0.10] dark:border-[#E6EDF5]/[0.10] bg-[#FAFAFB] dark:bg-[#111620]"
            >
              <div className="flex items-baseline gap-2.5 mb-2">
                <span className="font-mono text-xs font-semibold text-[#1E40AF] dark:text-[#60A5FA]">{beat.num}</span>
                <h3 className="font-display text-lg font-semibold text-[#0F1419] dark:text-[#E6EDF5]">
                  {beat.title}
                </h3>
              </div>
              <p className="text-sm leading-relaxed text-[#27303A] dark:text-[#B8C3D1]">
                {beat.body}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
