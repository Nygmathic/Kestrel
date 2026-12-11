import { Cpu, Globe, ShieldCheck, Terminal, Wrench } from 'lucide-react';
import { AUTHOR_PROFILE } from '../data/posts';
import { ResilientImage } from './ResilientImage';

const COVERAGE_BEATS = [
  {
    title: 'AI Systems & Local Compute',
    icon: Cpu,
    accent: 'text-[#D91E4E] dark:text-[#DF748E]',
    border: 'border-[#D91E4E]/20 dark:border-[#DF748E]/25',
    bg: 'bg-[#D91E4E]/[0.05] dark:bg-[#DF748E]/[0.07]',
    body: 'Practical guides on cutting cloud inference bills, sizing unified-memory rigs honestly, and stabilizing AI-assisted prototypes for real production traffic.',
  },
  {
    title: 'Verification & Debugging Craft',
    icon: Wrench,
    accent: 'text-[#4F46E5] dark:text-[#8E98E6]',
    border: 'border-[#4F46E5]/20 dark:border-[#8E98E6]/25',
    bg: 'bg-[#4F46E5]/[0.05] dark:bg-[#8E98E6]/[0.07]',
    body: 'Deterministic CI verification gates, profiling tools, and root-cause observability workflows built for an era where code is generated faster than humans review it.',
  },
  {
    title: 'Linux Isolation & OS Hygiene',
    icon: Terminal,
    accent: 'text-[#0D8A5F] dark:text-[#55B890]',
    border: 'border-[#0D8A5F]/20 dark:border-[#55B890]/25',
    bg: 'bg-[#0D8A5F]/[0.05] dark:bg-[#55B890]/[0.07]',
    body: 'Kernel namespaces, Wayland security boundaries, and sandboxed workstation setups for running autonomous agents safely around real credentials.',
  },
  {
    title: 'Trust & Identity Provenance',
    icon: ShieldCheck,
    accent: 'text-[#0E7490] dark:text-[#54B4C7]',
    border: 'border-[#0E7490]/20 dark:border-[#54B4C7]/25',
    bg: 'bg-[#0E7490]/[0.05] dark:bg-[#54B4C7]/[0.07]',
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
    title: 'Built to Complement AI Workflows',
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
      <section className="pb-12 border-b border-black/[0.11] dark:border-white/[0.09] grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
        <div className="lg:col-span-5">
          <div className="aspect-[4/3] w-full rounded-2xl overflow-hidden border border-black/[0.09] dark:border-white/[0.08] bg-[#EEEEEC] dark:bg-[#191C23]">
            <ResilientImage
              src={AUTHOR_PROFILE.portrait}
              alt="techjournal hardware bench and engineering test systems"
              fallbackLabel="techjournal"
              className="w-full h-full object-cover"
            />
          </div>
          <p className="mt-3 text-xs font-mono text-[#616572] dark:text-[#7D8596]">
            techjournal · Engineering Bench
          </p>
        </div>

        <div className="lg:col-span-7 space-y-5">
          <div>
            <p className="text-xs font-mono font-semibold text-[#D91E4E] dark:text-[#DF748E] mb-2">
              Independent Publication · Technical Field Journal
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-[-0.03em] text-[#181A20] dark:text-[#C9D0DC] mb-4">
              About techjournal
            </h1>
            <p className="text-base sm:text-lg leading-relaxed text-[#2B2E36] dark:text-[#AAB2C2]">
              <strong className="font-semibold text-[#181A20] dark:text-[#C9D0DC]">
                techjournal
              </strong>{' '}
              is an independent technology and systems engineering publication built around real-world benchmarks, architecture trade-offs, and reproducible workflows.
            </p>
          </div>

          <p className="text-sm leading-relaxed text-[#494D58] dark:text-[#AAB2C2]">
            techjournal exists to solve the hardest practical problems people face in the AI age: verifying generated software, securing workstations around autonomous agents, sizing local compute honestly, and preserving human engineering mastery.
          </p>

          <dl className="pt-5 border-t border-black/[0.08] dark:border-white/[0.08] grid grid-cols-1 sm:grid-cols-3 gap-6 text-xs">
            <div>
              <dt className="text-[#616572] dark:text-[#7D8596] mb-1">Publication</dt>
              <dd className="font-semibold text-[#181A20] dark:text-[#C9D0DC]">
                techjournal
              </dd>
            </div>
            <div>
              <dt className="text-[#616572] dark:text-[#7D8596] mb-1">Communication</dt>
              <dd className="font-mono">
                <a
                  href={`mailto:${AUTHOR_PROFILE.communicationEmail}`}
                  className="text-[#D91E4E] dark:text-[#DF748E] hover:underline underline-offset-4"
                >
                  {AUTHOR_PROFILE.communicationEmail}
                </a>
              </dd>
            </div>
            <div>
              <dt className="text-[#616572] dark:text-[#7D8596] mb-1">Editorial Desk</dt>
              <dd className="font-mono">
                <a
                  href={`mailto:${AUTHOR_PROFILE.email}`}
                  className="text-[#181A20] dark:text-[#C9D0DC] hover:text-[#D91E4E] dark:hover:text-[#DF748E] hover:underline underline-offset-4 transition-colors"
                >
                  {AUTHOR_PROFILE.email}
                </a>
              </dd>
            </div>
          </dl>
        </div>
      </section>

      {/* Why techjournal Matters Alongside AI */}
      <section className="space-y-6">
        <div className="flex items-center gap-2 text-xs font-mono font-semibold text-[#4F46E5] dark:text-[#8E98E6]">
          <Globe className="w-3.5 h-3.5" />
          <span>Why Read techjournal in the AI Era</span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {EDITORIAL_PRINCIPLES.map((item) => (
            <div
              key={item.step}
              className="p-6 rounded-2xl border border-black/[0.09] dark:border-white/[0.08] bg-[#F7F7F5] dark:bg-[#191C23] space-y-2.5"
            >
              <div className="text-xs font-mono font-semibold text-[#D91E4E] dark:text-[#DF748E]">
                {item.step}
              </div>
              <h2 className="font-display text-lg font-bold tracking-[-0.02em] text-[#181A20] dark:text-[#C9D0DC]">
                {item.title}
              </h2>
              <p className="text-sm leading-relaxed text-[#494D58] dark:text-[#AAB2C2]">
                {item.body}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Editorial Beats */}
      <section className="space-y-6">
        <div>
          <h2 className="font-display text-2xl font-bold tracking-[-0.025em] text-[#181A20] dark:text-[#C9D0DC] mb-2">
            Coverage Beats &amp; Engineering Scope
          </h2>
          <p className="text-sm text-[#494D58] dark:text-[#AAB2C2] max-w-2xl">
            Focused reporting built around real engineering challenges across AI systems, reliability, Linux, and security.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {COVERAGE_BEATS.map((beat) => {
            const Icon = beat.icon;
            return (
              <div
                key={beat.title}
                className={`p-6 rounded-2xl border ${beat.border} ${beat.bg}`}
              >
                <div className={`flex items-center gap-2.5 text-sm font-semibold ${beat.accent} mb-2`}>
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{beat.title}</span>
                </div>
                <p className="text-sm leading-relaxed text-[#2B2E36] dark:text-[#AAB2C2]">
                  {beat.body}
                </p>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
