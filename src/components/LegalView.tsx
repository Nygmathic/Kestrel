interface LegalViewProps {
  mode: 'privacy' | 'terms';
  onSwitchMode: (mode: 'privacy' | 'terms') => void;
}

export function LegalView({ mode, onSwitchMode }: LegalViewProps) {
  const isPrivacy = mode === 'privacy';

  return (
    <article className="max-w-[700px] mx-auto space-y-10">
      <header className="pb-8 border-b border-black/[0.12] dark:border-white/[0.14]">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-3">
          <p className="text-xs font-mono font-semibold uppercase tracking-[0.12em] text-[#0052FF] dark:text-[#3B82F6]">
            techjournal · Veridus Media
          </p>
          <span className="text-xs font-mono text-[#5C5E66] dark:text-[#8E9099] tabular-nums">
            Effective December 2026
          </span>
        </div>

        <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-[-0.04em] text-[#0A0A0C] dark:text-[#F5F5F7] mb-4">
          {isPrivacy ? 'Privacy Policy' : 'Terms of Use'}
        </h1>

        <p className="text-base leading-relaxed text-[#2C2D33] dark:text-[#D4D4D8]">
          {isPrivacy
            ? 'Veridus Media, the publisher of techjournal, takes the privacy of readers and others seriously and is committed to the proper use of information.'
            : 'The terms for reading techjournal, reusing our content, and following our guides, commands, and configuration snippets.'}
        </p>

        <div className="flex items-center gap-6 mt-6 text-xs font-medium">
          <button
            type="button"
            onClick={() => onSwitchMode('privacy')}
            className={`pb-1.5 border-b-2 transition-colors cursor-pointer ${
              isPrivacy
                ? 'border-[#0052FF] dark:border-[#3B82F6] text-[#0A0A0C] dark:text-[#F5F5F7]'
                : 'border-transparent text-[#5C5E66] dark:text-[#8E9099] hover:text-[#0A0A0C] dark:hover:text-[#F5F5F7]'
            }`}
          >
            Privacy Policy
          </button>
          <button
            type="button"
            onClick={() => onSwitchMode('terms')}
            className={`pb-1.5 border-b-2 transition-colors cursor-pointer ${
              !isPrivacy
                ? 'border-[#0052FF] dark:border-[#3B82F6] text-[#0A0A0C] dark:text-[#F5F5F7]'
                : 'border-transparent text-[#5C5E66] dark:text-[#8E9099] hover:text-[#0A0A0C] dark:hover:text-[#F5F5F7]'
            }`}
          >
            Terms of Use
          </button>
        </div>
      </header>

      {isPrivacy ? (
        <div className="kestrel-reading-prose space-y-8 font-sans text-[17px] sm:text-[18px] leading-[1.76] text-[#2C2D33] dark:text-[#D4D4D8]">
          <p>
            techjournal is published by Veridus Media. Veridus Media takes the privacy of our readers and others seriously, and we are committed to collecting, handling, and using information only for proper and legitimate purposes.
          </p>

          <section className="space-y-3">
            <h2 className="font-display text-[22px] sm:text-[23px] font-semibold text-[#0A0A0C] dark:text-[#F5F5F7]">
              What We Collect
            </h2>
            <p>
              You don&rsquo;t need an account to read techjournal. We do not sell your information, and we do not use it to track you across other websites or to build profiles of our readers.
            </p>
            <p>
              Your display preferences and saved reading list are kept on your own device. They are not sent to us, and you can remove them at any time by clearing your site data.
            </p>
            <p>
              Like most websites, techjournal may temporarily process basic technical information when you visit, such as your IP address and the pages you request. We use it only for security, reliability, and troubleshooting.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="font-display text-[22px] sm:text-[23px] font-semibold text-[#0A0A0C] dark:text-[#F5F5F7]">
              Links to Other Websites
            </h2>
            <p>
              Our articles may link to websites we don&rsquo;t control. We are not responsible for their privacy practices, so please review their policies.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="font-display text-[22px] sm:text-[23px] font-semibold text-[#0A0A0C] dark:text-[#F5F5F7]">
              Contact Us
            </h2>
            <p>
              Questions about this policy? Email{' '}
              <a
                href="mailto:info@techjournal.dev"
                className="kestrel-prose-link font-medium"
              >
                info@techjournal.dev
              </a>
              , or{' '}
              <a
                href="mailto:editorial@techjournal.dev"
                className="kestrel-prose-link font-medium"
              >
                editorial@techjournal.dev
              </a>{' '}
              for editorial matters.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="font-display text-[22px] sm:text-[23px] font-semibold text-[#0A0A0C] dark:text-[#F5F5F7]">
              Changes to This Policy
            </h2>
            <p>
              If we change how we handle information, we will update this page and its date.
            </p>
          </section>
        </div>
      ) : (
        <div className="kestrel-reading-prose space-y-8 font-sans text-[17px] sm:text-[18px] leading-[1.76] text-[#2C2D33] dark:text-[#D4D4D8]">
          <p>
            By reading or using techjournal, you agree to these terms. If you don&rsquo;t agree with them, please don&rsquo;t use the site.
          </p>

          <section className="space-y-3">
            <h2 className="font-display text-[22px] sm:text-[23px] font-semibold text-[#0A0A0C] dark:text-[#F5F5F7]">
              1. About techjournal
            </h2>
            <p>
              techjournal is an independent tech publication published by Veridus Media. It covers Linux, computers, mobile devices, and the software that runs on them. Our benchmarks, reviews, and guides are based on testing we carry out on documented hardware and software configurations. Your results may differ depending on your own setup.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="font-display text-[22px] sm:text-[23px] font-semibold text-[#0A0A0C] dark:text-[#F5F5F7]">
              2. Intellectual Property &amp; Fair Use of Our Content
            </h2>
            <p>
              The articles, benchmark data, images, and original figures on techjournal belong to techjournal and Veridus Media unless otherwise noted. You are welcome to:
            </p>
            <ul className="list-disc pl-6 space-y-2 marker:text-[#0052FF] dark:marker:text-[#3B82F6]">
              <li>Link to any guide or article.</li>
              <li>Quote brief excerpts with clear attribution to techjournal.</li>
              <li>Use the shell commands, configuration snippets, and scripts we publish on your own devices and systems.</li>
            </ul>
            <p>
              You may not republish full articles, or use automated tools to scrape and copy our content in bulk, without our written permission.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="font-display text-[22px] sm:text-[23px] font-semibold text-[#0A0A0C] dark:text-[#F5F5F7]">
              3. Commands, Configurations &amp; No Warranty
            </h2>
            <p>
              Commands, scripts, settings, and tweaks on techjournal are provided &ldquo;as is,&rdquo; for general reference, with no warranty of any kind. Changing system settings, installing software, flashing devices, or editing configuration files can cause data loss or leave a device unusable. Before you follow a guide:
            </p>
            <ul className="list-disc pl-6 space-y-2 marker:text-[#0052FF] dark:marker:text-[#3B82F6]">
              <li>Back up your important data.</li>
              <li>Test changes on a non-critical device or setup first when you can.</li>
              <li>Read each step before you run it, and make sure it fits your hardware and software version.</li>
            </ul>
            <p>
              You follow our guides at your own risk, and techjournal and Veridus Media are not liable for any damage or loss that results.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="font-display text-[22px] sm:text-[23px] font-semibold text-[#0A0A0C] dark:text-[#F5F5F7]">
              4. Reviews &amp; Benchmarks
            </h2>
            <p>
              Our reviews and benchmark results reflect the products and configurations we tested at the time. Prices, specifications, software versions, and performance can change after publication. We aim to be accurate, but we cannot guarantee that every result applies to your device or situation.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="font-display text-[22px] sm:text-[23px] font-semibold text-[#0A0A0C] dark:text-[#F5F5F7]">
              5. Third-Party Links
            </h2>
            <p>
              Some pages link to websites, products, or services we don&rsquo;t own or control. We aren&rsquo;t responsible for their content, policies, or practices, and a link doesn&rsquo;t mean we endorse them.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="font-display text-[22px] sm:text-[23px] font-semibold text-[#0A0A0C] dark:text-[#F5F5F7]">
              6. Corrections &amp; Updates
            </h2>
            <p>
              Software, devices, and security threats change quickly. When we make a significant change to an article after publishing it, we update its modification date. To report an error or suggest a correction, email{' '}
              <a
                href="mailto:editorial@techjournal.dev"
                className="kestrel-prose-link font-medium"
              >
                editorial@techjournal.dev
              </a>
              . For general questions, email{' '}
              <a
                href="mailto:info@techjournal.dev"
                className="kestrel-prose-link font-medium"
              >
                info@techjournal.dev
              </a>
              .
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="font-display text-[22px] sm:text-[23px] font-semibold text-[#0A0A0C] dark:text-[#F5F5F7]">
              7. Changes to These Terms
            </h2>
            <p>
              We may update these terms from time to time. The date at the top of this page shows when they were last revised, and continued use of the site means you accept the current version.
            </p>
          </section>
        </div>
      )}
    </article>
  );
}
