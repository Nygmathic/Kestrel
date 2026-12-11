interface LegalViewProps {
  mode: 'privacy' | 'terms';
  onSwitchMode: (mode: 'privacy' | 'terms') => void;
}

export function LegalView({ mode, onSwitchMode }: LegalViewProps) {
  const isPrivacy = mode === 'privacy';

  return (
    <article className="max-w-[580px] mx-auto space-y-10">
      <header className="pb-8 border-b border-black/[0.12] dark:border-white/[0.1]">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-3">
          <p className="text-xs font-mono font-semibold text-[#D91E4E] dark:text-[#DF748E]">
            techjournal · Independent Publication
          </p>
          <span className="text-xs font-mono text-[#616572] dark:text-[#778092] tabular-nums">
            Effective December 2026
          </span>
        </div>

        <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-[-0.028em] text-[#181A20] dark:text-[#CFD6E2] mb-4">
          {isPrivacy ? 'Privacy Policy' : 'Terms of Use'}
        </h1>

        <p className="text-base leading-relaxed text-[#494D58] dark:text-[#AAB2C2]">
          {isPrivacy
            ? 'techjournal is an independent publication designed to respect reader privacy by default. We collect zero behavioral profiles, serve zero third-party advertising trackers, and store your bookmarks and display preferences strictly on your own device.'
            : 'Conditions governing reading, citation, benchmark interpretation, and editorial reuse across techjournal.'}
        </p>

        <div className="flex items-center gap-5 mt-6 text-xs font-medium">
          <button
            type="button"
            onClick={() => onSwitchMode('privacy')}
            className={`pb-1 border-b-2 transition-colors cursor-pointer ${
              isPrivacy
                ? 'border-[#D91E4E] dark:border-[#DF748E] text-[#181A20] dark:text-[#C9D0DC]'
                : 'border-transparent text-[#616572] dark:text-[#778092] hover:text-[#181A20] dark:hover:text-[#C9D0DC]'
            }`}
          >
            Privacy Policy
          </button>
          <button
            type="button"
            onClick={() => onSwitchMode('terms')}
            className={`pb-1 border-b-2 transition-colors cursor-pointer ${
              !isPrivacy
                ? 'border-[#D91E4E] dark:border-[#DF748E] text-[#181A20] dark:text-[#C9D0DC]'
                : 'border-transparent text-[#616572] dark:text-[#778092] hover:text-[#181A20] dark:hover:text-[#C9D0DC]'
            }`}
          >
            Terms of Use
          </button>
        </div>
      </header>

      {isPrivacy ? (
        <div className="space-y-8 font-sans text-[16px] leading-[1.68] [font-weight:430] dark:[font-weight:450] tracking-[-0.004em] dark:tracking-[0.004em] text-[#22252C] dark:text-[#B4BCCB]">
          <section className="space-y-3">
            <h2 className="font-display text-[20px] font-bold tracking-[-0.02em] text-[#181A20] dark:text-[#CFD6E2]">
              1. Information We Do Not Collect
            </h2>
            <p>
              techjournal does not require user accounts, sign-in walls, or tracking pixels to read any field guide, benchmark report, or security analysis. We do not deploy third-party ad networks, cross-site fingerprinting scripts, or behavioral analytics beacons.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="font-display text-[20px] font-bold tracking-[-0.02em] text-[#181A20] dark:text-[#CFD6E2]">
              2. Browser-Local Storage &amp; Reading List
            </h2>
            <p>
              To preserve your comfort settings without a remote server, techjournal uses standard browser storage solely on your device for:
            </p>
            <ul className="list-disc pl-6 space-y-2">
              <li>
                <strong className="font-semibold text-[#181A20] dark:text-[#C9D0DC]">Saved bookmarks</strong> in your private Reading List queue.
              </li>
              <li>
                <strong className="font-semibold text-[#181A20] dark:text-[#C9D0DC]">Theme preference</strong> (pure white light mode or soft-contrast dark slate mode).
              </li>
              <li>
                <strong className="font-semibold text-[#181A20] dark:text-[#C9D0DC]">Reader display preferences</strong> such as reading typography and focus view.
              </li>
            </ul>
            <p>
              None of these entries leave your browser or transmit to external servers. Clearing site data in your browser removes them immediately.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="font-display text-[20px] font-bold tracking-[-0.02em] text-[#181A20] dark:text-[#CFD6E2]">
              3. External Links &amp; Independence
            </h2>
            <p>
              techjournal operates as an independent publication and does not embed third-party ad networks or cross-site tracking scripts. If you follow an external reference link to third-party documentation, please review that site&rsquo;s privacy policy.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="font-display text-[20px] font-bold tracking-[-0.02em] text-[#181A20] dark:text-[#CFD6E2]">
              4. Transport Security &amp; Contact
            </h2>
            <p>
              When techjournal is served over HTTPS, standard network infrastructure may temporarily process request IP addresses strictly for transport encryption, DDoS mitigation, and uptime protection. For general communication and privacy inquiries, write to{' '}
              <a
                href="mailto:info@techjournal.com"
                className="kestrel-prose-link font-medium"
              >
                info@techjournal.com
              </a>{' '}
              (or{' '}
              <a
                href="mailto:editorial@techjournal.dev"
                className="kestrel-prose-link font-medium"
              >
                editorial@techjournal.dev
              </a>{' '}
              for editorial desk matters).
            </p>
          </section>
        </div>
      ) : (
        <div className="space-y-8 font-sans text-[16px] leading-[1.68] [font-weight:430] dark:[font-weight:450] tracking-[-0.004em] dark:tracking-[0.004em] text-[#22252C] dark:text-[#B4BCCB]">
          <section className="space-y-3">
            <h2 className="font-display text-[20px] font-bold tracking-[-0.02em] text-[#181A20] dark:text-[#CFD6E2]">
              1. Publication Scope &amp; Independence
            </h2>
            <p>
              techjournal is operated as an independent technical publication. All compiler benchmarks, sandbox configurations, and hardware analyses reflect reproducible measurements on documented software and silicon versions.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="font-display text-[20px] font-bold tracking-[-0.02em] text-[#181A20] dark:text-[#CFD6E2]">
              2. Intellectual Property &amp; Fair Citation
            </h2>
            <p>
              Written reporting, benchmark datasets, PDF exports, and original media on techjournal belong to techjournal unless otherwise noted. You are welcome to link to any dispatch, export PDFs for personal or internal team reference, quote brief excerpts with attribution to techjournal, and adapt published scripts or verification checklists in your own engineering workflows. Automated bulk scraping to republish full articles is prohibited.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="font-display text-[20px] font-bold tracking-[-0.02em] text-[#181A20] dark:text-[#CFD6E2]">
              3. Configuration Snippets &amp; System Warranty
            </h2>
            <p>
              Shell scripts, sandbox wrappers, kernel parameters, and verification checklists are provided “as is” for engineering reference. Always back up production systems and review security policies in staging before deploying changes to live infrastructure.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="font-display text-[20px] font-bold tracking-[-0.02em] text-[#181A20] dark:text-[#CFD6E2]">
              4. Corrections &amp; Updates
            </h2>
            <p>
              Toolchains, security advisories, and runtime specifications evolve continuously. Significant post-publication updates are noted with an updated revision date. Reach general communication at{' '}
              <a
                href="mailto:info@techjournal.com"
                className="kestrel-prose-link font-medium"
              >
                info@techjournal.com
              </a>{' '}
              or send technical errata to{' '}
              <a
                href="mailto:editorial@techjournal.dev"
                className="kestrel-prose-link font-medium"
              >
                editorial@techjournal.dev
              </a>
              .
            </p>
          </section>
        </div>
      )}
    </article>
  );
}
