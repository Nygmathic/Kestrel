import { useMemo, useState } from 'react';
import { Check, Copy, Download, FileEdit, Terminal, X } from 'lucide-react';
import { HUGO_TOML_CONFIG } from '../data/posts';
import { Post } from '../types/blog';
import { loadAppearancePrefs } from '../utils/appearance';
import { exportHugoProjectZip } from '../utils/hugoTemplates';

interface SiteConfigModalProps {
  isOpen: boolean;
  onClose: () => void;
  posts: Post[];
  onOpenComposer: () => void;
}

export function SiteConfigModal({
  isOpen,
  onClose,
  posts,
  onOpenComposer,
}: SiteConfigModalProps) {
  const [tab, setTab] = useState<'cli' | 'toml' | 'rss'>('cli');
  const [copied, setCopied] = useState(false);

  const cliCommands = `unzip techjournal-hugo-site.zip
cd techjournal-hugo

# Option 1: Start Hugo + 1-click disk writer & image uploader
node writer.mjs
# Then open http://localhost:1313/write/

# Option 2: Run pure Hugo alone (supports Link Hugo Folder)
hugo server -D`;

  const rssXml = useMemo(() => {
    const items = posts
      .slice(0, 8)
      .map(
        (p) => `    <item>
      <title>${p.title.replace(/&/g, '&amp;')}</title>
      <link>https://techjournal.dev/posts/${p.date.slice(0, 4)}/${p.slug}/</link>
      <pubDate>${new Date(`${p.date}T08:00:00Z`).toUTCString()}</pubDate>
      <category>${p.section}</category>
      <description>${p.summary.replace(/&/g, '&amp;')}</description>
    </item>`
      )
      .join('\n');

    return `<?xml version="1.0" encoding="utf-8" standalone="yes"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>techjournal</title>
    <link>https://techjournal.dev/</link>
    <description>Deep-dive engineering guides, local AI systems, security hardening, Linux isolation, and silicon benchmarks from techjournal.</description>
    <language>en-us</language>
${items}
  </channel>
</rss>`;
  }, [posts]);

  if (!isOpen) return null;

  const activeContent = tab === 'cli' ? cliCommands : tab === 'toml' ? HUGO_TOML_CONFIG : rssXml;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(activeContent);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failures
    }
  };

  const handleDownloadZip = () => {
    const blob = exportHugoProjectZip(posts, loadAppearancePrefs());
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'techjournal-hugo-site.zip';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Run Hugo locally on terminal"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl rounded-2xl border border-black/[0.11] dark:border-white/[0.11] bg-[#F7F7F5] dark:bg-[#191C23] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-black/[0.08] dark:border-white/[0.08] bg-[#EEEEEC] dark:bg-[#1D212A]">
          <div className="inline-flex p-0.5 rounded-xl bg-[#F7F7F5] dark:bg-[#15181F] border border-black/[0.09] dark:border-white/[0.08]">
            <button
              type="button"
              onClick={() => setTab('cli')}
              className={`px-3 py-1 text-xs font-medium rounded-lg cursor-pointer ${
                tab === 'cli'
                  ? 'bg-[#D91E4E] text-[#FFFFFF] dark:bg-[#242834] dark:text-[#DF748E]'
                  : 'text-[#616572] dark:text-[#8E96A8]'
              }`}
            >
              Run Locally
            </button>
            <button
              type="button"
              onClick={() => setTab('toml')}
              className={`px-3 py-1 text-xs font-mono rounded-lg cursor-pointer ${
                tab === 'toml'
                  ? 'bg-[#D91E4E] text-[#FFFFFF] dark:bg-[#242834] dark:text-[#DF748E]'
                  : 'text-[#616572] dark:text-[#8E96A8]'
              }`}
            >
              hugo.toml
            </button>
            <button
              type="button"
              onClick={() => setTab('rss')}
              className={`px-3 py-1 text-xs font-mono rounded-lg cursor-pointer ${
                tab === 'rss'
                  ? 'bg-[#D91E4E] text-[#FFFFFF] dark:bg-[#242834] dark:text-[#DF748E]'
                  : 'text-[#616572] dark:text-[#8E96A8]'
              }`}
            >
              index.xml
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-lg border border-black/[0.1] dark:border-white/[0.1] bg-[#F7F7F5] dark:bg-[#232732] text-[#181A20] dark:text-[#C9D0DC] cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-[#0D8A5F] dark:text-[#55B890]" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close modal"
              className="p-1 text-[#616572] dark:text-[#7D8596] hover:text-[#181A20] dark:hover:text-[#C9D0DC] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {tab === 'cli' ? (
          <div className="p-6 space-y-5">
            <div>
              <div className="flex items-center gap-2 text-xs font-mono font-semibold text-[#D91E4E] dark:text-[#DF748E] mb-2">
                <Terminal className="w-3.5 h-3.5" />
                <span>Local Hugo Package</span>
              </div>
              <h2 className="font-display text-xl font-bold tracking-[-0.02em] text-[#181A20] dark:text-[#C9D0DC] mb-2">
                Download &amp; Run on Your Terminal
              </h2>
              <p className="text-sm text-[#494D58] dark:text-[#AAB2C2]">
                Export the complete Hugo site ({posts.length} Markdown stories, section pages, Privacy/Terms, and the private local writer at <code className="font-mono text-xs px-1 py-0.5 rounded bg-[#EEEEEC] dark:bg-[#1D212A]">/write/</code>). Consumer pages hide all authoring buttons—press <code className="font-mono text-xs px-1 py-0.5 rounded bg-[#EEEEEC] dark:bg-[#1D212A]">Ctrl/Cmd+Shift+E</code> anytime to show or hide author controls in the footer.
              </p>
            </div>

            <div className="rounded-xl border border-black/[0.09] dark:border-white/[0.08] bg-[#EEEEEC] dark:bg-[#15181F] p-4">
              <div className="text-[11px] font-mono text-[#616572] dark:text-[#7D8596] mb-2">
                Terminal Commands
              </div>
              <pre className="font-mono text-xs leading-6 text-[#181A20] dark:text-[#C9D0DC]">
                {cliCommands}
              </pre>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-black/[0.08] dark:border-white/[0.08]">
              <button
                type="button"
                onClick={onOpenComposer}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-xl border border-black/[0.1] dark:border-white/[0.1] bg-[#EEEEEC] dark:bg-[#1D212A] text-[#181A20] dark:text-[#C9D0DC] hover:border-[#D91E4E] transition-colors cursor-pointer"
              >
                <FileEdit className="w-3.5 h-3.5 text-[#D91E4E] dark:text-[#DF748E]" />
                <span>Open Writer Studio Preview</span>
              </button>

              <button
                type="button"
                onClick={handleDownloadZip}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold rounded-xl bg-[#D91E4E] text-[#FFFFFF] hover:bg-[#B81640] dark:bg-[#242834] dark:text-[#DF748E] dark:border dark:border-[#DF748E]/40 transition-colors cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download Hugo Project (.zip)</span>
              </button>
            </div>
          </div>
        ) : (
          <pre className="p-5 max-h-[460px] overflow-auto font-mono text-xs leading-6 text-[#181A20] dark:text-[#AAB2C2] bg-[#EEEEEC] dark:bg-[#15181F]">
            {activeContent}
          </pre>
        )}
      </div>
    </div>
  );
}
