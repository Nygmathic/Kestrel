import { AUTHOR_PROFILE } from '../data/posts';
import { BrandLogoMark } from './BrandLogo';

const COVERAGE_BEATS = [
  {
    num: '01',
    title: 'Linux',
    body: 'Distro guides and comparisons, desktop setup and customization, the command line, package management, system tuning, and getting older hardware running well.',
  },
  {
    num: '02',
    title: 'Computers & Hardware',
    body: 'Laptops, desktops, and components, along with benchmarks, upgrades, storage, memory, and troubleshooting.',
  },
  {
    num: '03',
    title: 'Mobile',
    body: 'Android and iOS tips, device reviews, battery and performance, app recommendations, and getting more from the phone in your pocket.',
  },
  {
    num: '04',
    title: 'Privacy & Security',
    body: 'Password managers, hardware security keys, encryption, safer browsing, and protecting your accounts and devices.',
  },
  {
    num: '05',
    title: 'AI & Software Tools',
    body: 'Running AI models locally, practical uses for assistants, and open-source apps that replace paid ones.',
  },
];

const EDITORIAL_PRINCIPLES = [
  {
    step: '01',
    title: 'Tested, Not Rewritten',
    body: 'Every guide is built on commands we ran, hardware we used, and results we measured. We don’t repackage press releases or spec sheets.',
  },
  {
    step: '02',
    title: 'Depth Over Trivia',
    body: 'A quick search or an AI assistant can answer simple questions in seconds. We spend our time on what they can’t: trade-offs, real-world performance, common pitfalls, and the reasoning behind a recommendation.',
  },
  {
    step: '03',
    title: 'Honest and Independent',
    body: 'No sponsored hype, no pay-for-praise reviews, and no clickbait. When something disappoints us, we say so.',
  },
  {
    step: '04',
    title: 'Kept Current',
    body: 'Software changes and hardware ages. When a guide goes out of date, we update it and note what changed.',
  },
];

export function AboutView() {
  return (
    <div className="space-y-16">
      <section className="pb-14 border-b border-[#0A0A0C]/16 dark:border-white/[0.16] grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
        <div className="lg:col-span-5">
          <div className="aspect-[4/3] w-full rounded-xl border border-[#0A0A0C]/18 dark:border-white/[0.18] bg-[#F5F6F8] dark:bg-[#0C1930] relative overflow-hidden flex flex-col items-center justify-center p-8">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 h-px bg-[#0A0A0C]/[0.07] dark:bg-white/[0.08]"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 left-1/2 -translate-x-1/2 w-px bg-[#0A0A0C]/[0.07] dark:bg-white/[0.08]"
            />
            <div className="relative z-10 flex flex-col items-center gap-5 text-center">
              <BrandLogoMark size={92} />
              <div className="space-y-1">
                <div className="inline-flex items-baseline gap-0.5 font-display text-xl font-extrabold uppercase tracking-[0.18em] text-[#0A0A0C] dark:text-[#F5F7FB]">
                  <span>techjournal</span>
                  <span aria-hidden="true" className="text-[#0052FF] dark:text-[#3B82F6]">
                    /
                  </span>
                </div>
                <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#4B4D56] dark:text-[#98ABC9]">
                  Published by Veridus Media
                </div>
              </div>
            </div>
          </div>
          <p className="mt-3 text-xs font-mono text-[#4B4D56] dark:text-[#98ABC9]">
            techjournal · Veridus Media · Main Writer: {AUTHOR_PROFILE.name}
          </p>
        </div>

        <div className="lg:col-span-7 space-y-5">
          <div>
            <p className="text-xs font-mono font-semibold uppercase tracking-[0.12em] text-[#0052FF] dark:text-[#3B82F6] mb-2.5">
              Independent Tech Publication · Veridus Media
            </p>
            <h1 className="font-display text-3xl sm:text-5xl font-extrabold tracking-[-0.04em] text-[#0A0A0C] dark:text-[#F5F7FB] mb-4">
              About techjournal
            </h1>
            <p className="text-base sm:text-[17px] leading-[1.64] text-[#232429] dark:text-[#DCE4F0]">
              <strong className="font-semibold text-[#0A0A0C] dark:text-[#F5F7FB]">
                techjournal
              </strong>{' '}
              is an independent tech publication about the devices and software people use every day: Linux desktops and servers, laptops and PCs, phones and tablets, and the apps and tools that tie them together. It is published by Veridus Media.
            </p>
          </div>

          <p className="text-sm sm:text-base leading-[1.7] text-[#232429] dark:text-[#DCE4F0]">
            We write for people who like to understand how their technology works and want it to work better. That means practical guides you can follow step by step, hands-on reviews, clear explainers, and benchmarks we run ourselves. If a guide says something is faster, safer, or easier, we tested it and show you how.
          </p>

          <dl className="pt-6 border-t border-[#0A0A0C]/14 dark:border-white/[0.14] grid grid-cols-1 sm:grid-cols-3 gap-6 text-xs">
            <div>
              <dt className="text-[#4B4D56] dark:text-[#98ABC9] mb-1">Main Writer</dt>
              <dd className="font-semibold text-[#0A0A0C] dark:text-[#F5F7FB]">
                {AUTHOR_PROFILE.name}
              </dd>
            </div>
            <div>
              <dt className="text-[#4B4D56] dark:text-[#98ABC9] mb-1">General Inquiries</dt>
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
              <dt className="text-[#4B4D56] dark:text-[#98ABC9] mb-1">Editorial Desk</dt>
              <dd className="font-mono">
                <a
                  href={`mailto:${AUTHOR_PROFILE.email}`}
                  className="text-[#0A0A0C] dark:text-[#F5F7FB] hover:text-[#0052FF] dark:hover:text-[#3B82F6] hover:underline underline-offset-4 transition-colors"
                >
                  {AUTHOR_PROFILE.email}
                </a>
              </dd>
            </div>
          </dl>
        </div>
      </section>

      {/* Main Writer: Lex Leader Author Bio */}
      <section aria-labelledby="author-bio-heading" className="space-y-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <span className="text-xs font-mono font-semibold uppercase tracking-[0.12em] text-[#0052FF] dark:text-[#3B82F6]">
            Author Bio · Lead Masthead
          </span>
          <span className="text-xs font-mono text-[#4B4D56] dark:text-[#98ABC9]">
            {AUTHOR_PROFILE.role}
          </span>
        </div>

        <div className="border border-[#0A0A0C]/16 dark:border-white/[0.16] border-t-2 border-t-[#0052FF] dark:border-t-[#3B82F6] rounded-xl overflow-hidden bg-white dark:bg-[#071122] p-6 sm:p-8 space-y-6">
          <div className="space-y-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2 pb-4 border-b border-[#0A0A0C]/12 dark:border-white/[0.12]">
              <div>
                <div className="font-display text-2xl font-extrabold tracking-[-0.03em] text-[#0A0A0C] dark:text-[#F5F7FB]">
                  {AUTHOR_PROFILE.name}
                </div>
                <div className="text-xs font-mono text-[#0052FF] dark:text-[#60A5FA] mt-0.5">
                  {AUTHOR_PROFILE.tagline}
                </div>
              </div>
              <span className="text-[11px] font-mono uppercase tracking-[0.1em] text-[#4B4D56] dark:text-[#98ABC9]">
                Main Writer
              </span>
            </div>

            <h2
              id="author-bio-heading"
              className="font-display text-xl sm:text-[24px] font-bold tracking-[-0.025em] text-[#0A0A0C] dark:text-[#F5F7FB]"
            >
              Computer guy, systems geek, and the main writer behind techjournal.
            </h2>
            <div className="kestrel-reading-prose space-y-3">
              <p className="font-serif text-[16px] sm:text-[17px] leading-[1.68] text-[#232429] dark:text-[#DCE4F0] max-w-3xl">
                {AUTHOR_PROFILE.longBio}
              </p>
              <p className="font-serif text-[15px] leading-[1.68] text-[#4B4D56] dark:text-[#98ABC9] max-w-3xl">
                Whether he’s smoothing out a quirky desktop glitch, seeing what a local AI model can run on a home rig, or clearing clutter out of a fresh OS install, Lex writes the way a helpful friend walks you through a fix over coffee—simple steps, honest notes, and no confusing buzzwords.
              </p>
            </div>
          </div>

          <dl className="grid grid-cols-1 sm:grid-cols-2 border border-[#0A0A0C]/14 dark:border-white/[0.14] rounded-lg overflow-hidden divide-y sm:divide-y-0 sm:divide-x divide-[#0A0A0C]/12 dark:divide-white/[0.12] bg-[#F7F8FA] dark:bg-[#0C1930] text-xs">
            <div className="p-3.5">
              <dt className="font-mono text-[10px] uppercase tracking-[0.08em] text-[#4B4D56] dark:text-[#98ABC9] mb-1">
                Primary Beat
              </dt>
              <dd className="font-semibold text-[#0A0A0C] dark:text-[#F5F7FB]">
                Linux · Silicon · Local AI · Security
              </dd>
            </div>
            <div className="p-3.5">
              <dt className="font-mono text-[10px] uppercase tracking-[0.08em] text-[#4B4D56] dark:text-[#98ABC9] mb-1">
                Daily Bench Rig
              </dt>
              <dd className="font-semibold text-[#0A0A0C] dark:text-[#F5F7FB]">
                {AUTHOR_PROFILE.deskRig}
              </dd>
            </div>
          </dl>
        </div>
      </section>

      {/* What We Believe */}
      <section className="space-y-6">
        <div className="text-xs font-mono font-semibold uppercase tracking-[0.12em] text-[#0052FF] dark:text-[#3B82F6]">
          What We Believe
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 border border-[#0A0A0C]/14 dark:border-white/[0.14] rounded-xl overflow-hidden">
          {EDITORIAL_PRINCIPLES.map((item, idx) => (
            <div
              key={item.step}
              className={`p-6 space-y-2.5 border-[#0A0A0C]/12 dark:border-white/[0.12] ${
                idx < 2 ? 'border-b' : 'border-b md:border-b-0'
              } ${idx % 2 === 0 ? 'md:border-r' : ''} ${idx === 3 ? 'border-b-0' : ''}`}
            >
              <div className="text-xs font-mono font-semibold text-[#0052FF] dark:text-[#3B82F6] tabular-nums">
                {item.step}
              </div>
              <h2 className="font-display text-lg font-bold text-[#0A0A0C] dark:text-[#F5F7FB]">
                {item.title}
              </h2>
              <p className="text-sm leading-relaxed text-[#232429] dark:text-[#DCE4F0]">
                {item.body}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* What We Cover */}
      <section className="space-y-8">
        <div>
          <h2 className="font-display text-2xl sm:text-[28px] font-bold tracking-[-0.03em] text-[#0A0A0C] dark:text-[#F5F5F7] mb-2">
            What We Cover
          </h2>
          <p className="text-sm sm:text-base text-[#2C2D33] dark:text-[#D4D4D8] max-w-2xl">
            Tested guides, reviews, and honest benchmarks across Linux, computers, mobile devices, privacy, and software tools.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 border border-black/[0.12] dark:border-white/[0.14] rounded-2xl overflow-hidden">
          {COVERAGE_BEATS.map((beat, idx) => (
            <div
              key={beat.title}
              className={`p-6 border-black/[0.10] dark:border-white/[0.12] ${
                idx < COVERAGE_BEATS.length - 1 ? 'border-b' : ''
              } ${idx % 2 === 0 ? 'md:border-r' : ''} ${
                idx === COVERAGE_BEATS.length - 1 ? 'md:col-span-2 md:border-r-0' : ''
              }`}
            >
              <div className="flex items-baseline gap-2.5 mb-2">
                <span className="font-mono text-xs font-semibold text-[#0052FF] dark:text-[#3B82F6]">
                  {beat.num}
                </span>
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

      {/* Contact */}
      <section className="pt-8 border-t border-black/[0.12] dark:border-white/[0.14]">
        <p className="text-sm sm:text-base leading-[1.75] text-[#2C2D33] dark:text-[#D4D4D8] max-w-3xl">
          Have a tip, a correction, or a topic you’d like us to cover? Write to us at{' '}
          <a
            href={`mailto:${AUTHOR_PROFILE.communicationEmail}`}
            className="kestrel-prose-link font-medium"
          >
            {AUTHOR_PROFILE.communicationEmail}
          </a>{' '}
          or{' '}
          <a
            href={`mailto:${AUTHOR_PROFILE.email}`}
            className="kestrel-prose-link font-medium"
          >
            {AUTHOR_PROFILE.email}
          </a>
          . Reader feedback shapes what we test next.
        </p>
      </section>
    </div>
  );
}
