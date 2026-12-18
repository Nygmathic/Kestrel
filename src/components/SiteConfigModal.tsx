import { useMemo, useState } from 'react';
import { Check, Copy, Download, FileEdit, Terminal, X } from 'lucide-react';
import { HUGO_YAML_CONFIG } from '../data/posts';
import { Post } from '../types/blog';
import { loadAppearancePrefs } from '../utils/appearance';
import { APPS_SCRIPT_MANIFEST, APPS_SCRIPT_SNIPPET } from '../utils/sheetsWebhook';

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
  const [tab, setTab] = useState<'cli' | 'script' | 'yaml' | 'rss'>('cli');
  const [copied, setCopied] = useState(false);

  const cliCommands = `unzip techjournal-hugo-site.zip
cd techjournal-hugo

# Pure Static Hugo Preview (no npm/Vite required)
hugo server -D

# Production Build (GitHub + Cloudflare Pages: output ./public)
hugo --gc --minify

# Optional Local Author Studio with disk save + WebP image upload
node writer.mjs`;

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

  const activeContent =
    tab === 'cli'
      ? cliCommands
      : tab === 'script'
      ? APPS_SCRIPT_SNIPPET
      : tab === 'yaml'
      ? HUGO_YAML_CONFIG
      : rssXml;

  const downloadTextFile = (filename: string, contents: string, mimeType: string) => {
    const blob = new Blob([contents], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(activeContent);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failures
    }
  };

  const handleDownloadZip = async () => {
    const { exportHugoProjectZip } = await import('../utils/hugoTemplates');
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
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#030914]/65 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl rounded-2xl border border-black/[0.16] dark:border-white/[0.18] bg-white dark:bg-[#0D1B33] shadow-[0_24px_70px_rgba(3,9,20,0.45)] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-black/[0.10] dark:border-white/[0.14] bg-[#F4F4F6] dark:bg-[#071122]">
          <div className="inline-flex p-1 rounded-xl border border-black/[0.12] dark:border-white/[0.16] bg-white dark:bg-[#0D1B33]">
            <button
              type="button"
              onClick={() => setTab('cli')}
              className={`px-3.5 py-1 text-xs font-medium rounded-lg cursor-pointer transition-colors ${
                tab === 'cli'
                  ? 'bg-[#0052FF] text-white dark:bg-[#3B82F6] dark:text-white'
                  : 'text-[#5C5E66] hover:text-[#0041CC] dark:text-[#8E9099] dark:hover:text-[#F5F5F7]'
              }`}
            >
              Run Locally
            </button>
            <button
              type="button"
              onClick={() => setTab('script')}
              className={`px-3.5 py-1 text-xs font-medium rounded-lg cursor-pointer transition-colors ${
                tab === 'script'
                  ? 'bg-[#0052FF] text-white dark:bg-[#3B82F6] dark:text-white'
                  : 'text-[#5C5E66] hover:text-[#0041CC] dark:text-[#8E9099] dark:hover:text-[#F5F5F7]'
              }`}
            >
              Apps Script
            </button>
            <button
              type="button"
              onClick={() => setTab('yaml')}
              className={`px-3.5 py-1 text-xs font-mono rounded-lg cursor-pointer transition-colors ${
                tab === 'yaml'
                  ? 'bg-[#0052FF] text-white dark:bg-[#3B82F6] dark:text-white'
                  : 'text-[#5C5E66] hover:text-[#0041CC] dark:text-[#8E9099] dark:hover:text-[#F5F5F7]'
              }`}
            >
              hugo.yaml
            </button>
            <button
              type="button"
              onClick={() => setTab('rss')}
              className={`px-3.5 py-1 text-xs font-mono rounded-lg cursor-pointer transition-colors ${
                tab === 'rss'
                  ? 'bg-[#0052FF] text-white dark:bg-[#3B82F6] dark:text-white'
                  : 'text-[#5C5E66] hover:text-[#0041CC] dark:text-[#8E9099] dark:hover:text-[#F5F5F7]'
              }`}
            >
              index.xml
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-xl border border-[#0052FF]/25 bg-[#F4F7FF] text-[#0041CC] hover:bg-[#E6EEFF] hover:border-[#0052FF]/50 dark:border-white/[0.16] dark:bg-[#0D1B33] dark:text-[#F3F6FC] dark:hover:bg-[#132645] dark:hover:border-white transition-colors cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-[#0052FF] dark:text-[#3B82F6]" />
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
              className="p-1.5 rounded-lg text-[#5C5E66] dark:text-[#8E9099] hover:bg-black/[0.06] dark:hover:bg-white/[0.08] hover:text-[#0A0A0C] dark:hover:text-[#F5F5F7] cursor-pointer transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {tab === 'cli' ? (
          <div className="p-6 space-y-5">
            <div>
              <div className="flex items-center gap-2 text-xs font-mono font-semibold uppercase tracking-[0.08em] text-[#0052FF] dark:text-[#3B82F6] mb-2">
                <Terminal className="w-3.5 h-3.5" />
                <span>Local Hugo Package</span>
              </div>
              <h2 className="font-display text-xl font-bold text-[#0A0A0C] dark:text-[#F5F5F7] mb-2">
                Download &amp; Run on Your Terminal
              </h2>
              <p className="text-sm text-[#2C2D33] dark:text-[#D4D4D8]">
                Export the complete Hugo site ({posts.length} Markdown studies, section pages, Privacy/Terms, and the private local writer at <code className="font-mono text-xs px-1.5 py-0.5 rounded-[3px] border border-black/[0.08] dark:border-white/[0.12] bg-[#F4F4F6] dark:bg-[#071122]">/write/</code>). Consumer pages hide all authoring buttons—press <code className="font-mono text-xs px-1.5 py-0.5 rounded-[3px] border border-black/[0.08] dark:border-white/[0.12] bg-[#F4F4F6] dark:bg-[#071122]">Ctrl/Cmd+Shift+E</code> anytime to show or hide author controls in the footer.
              </p>
            </div>

            <div className="rounded-xl border border-black/[0.12] dark:border-white/[0.16] bg-[#F4F4F6] dark:bg-[#071122] p-4">
              <div className="text-[11px] font-mono uppercase tracking-[0.06em] text-[#5C5E66] dark:text-[#93A6C6] mb-2">
                Terminal Commands
              </div>
              <pre className="font-mono text-xs leading-6 text-[#0A0A0C] dark:text-[#F3F6FC]">
                {cliCommands}
              </pre>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-black/[0.10] dark:border-white/[0.14]">
              <button
                type="button"
                onClick={onOpenComposer}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-xl border border-[#0052FF]/25 bg-[#F4F7FF] text-[#0041CC] hover:bg-[#E6EEFF] hover:border-[#0052FF]/50 dark:border-white/[0.16] dark:bg-[#132645] dark:text-[#F3F6FC] dark:hover:bg-[#1A3158] dark:hover:border-white transition-colors cursor-pointer"
              >
                <FileEdit className="w-3.5 h-3.5 text-[#0052FF] dark:text-[#60A5FA]" />
                <span>Open Writer Studio Preview</span>
              </button>

              <button
                type="button"
                onClick={() => void handleDownloadZip()}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold rounded-xl bg-[#0052FF] hover:bg-[#0041CC] text-white dark:bg-[#3B82F6] dark:hover:bg-[#2563EB] dark:text-white transition-colors cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download Hugo Project (.zip)</span>
              </button>
            </div>
          </div>
        ) : tab === 'script' ? (
          <div className="p-6 space-y-5">
            <div>
              <h2 className="font-display text-lg font-bold text-[#0A0A0C] dark:text-[#F5F5F7] mb-1.5">
                Download Google Apps Script Files
              </h2>
              <p className="text-sm text-[#2C2D33] dark:text-[#D4D4D8]">
                Download both files below: paste <code className="font-mono text-xs px-1.5 py-0.5 rounded-[3px] border border-black/[0.08] dark:border-white/[0.12] bg-[#F4F4F6] dark:bg-[#071122]">appsscript.json</code> into your Apps Script manifest (Project Settings &rarr; Show &ldquo;appsscript.json&rdquo; manifest file) and <code className="font-mono text-xs px-1.5 py-0.5 rounded-[3px] border border-black/[0.08] dark:border-white/[0.12] bg-[#F4F4F6] dark:bg-[#071122]">Code.gs</code> into the script editor, then deploy a <strong>New version</strong> as <strong>Me</strong> (Google Sheets permission only).
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => downloadTextFile('Code.gs', APPS_SCRIPT_SNIPPET, 'text/javascript;charset=utf-8')}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold rounded-xl bg-[#0052FF] hover:bg-[#0041CC] text-white dark:bg-[#3B82F6] dark:hover:bg-[#2563EB] dark:text-white transition-colors cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download Code.gs</span>
              </button>

              <button
                type="button"
                onClick={() => downloadTextFile('appsscript.json', APPS_SCRIPT_MANIFEST, 'application/json;charset=utf-8')}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold rounded-xl border border-[#0052FF]/30 bg-[#F4F7FF] text-[#0041CC] hover:bg-[#E6EEFF] hover:border-[#0052FF]/60 dark:border-white/[0.18] dark:bg-[#132645] dark:text-[#F3F6FC] dark:hover:bg-[#1A3158] dark:hover:border-white transition-colors cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download appsscript.json</span>
              </button>
            </div>

            <pre className="p-4 max-h-[300px] overflow-auto rounded-xl border border-black/[0.10] dark:border-white/[0.14] font-mono text-xs leading-5 text-[#0A0A0C] dark:text-[#D4DFEE] bg-[#F4F4F6] dark:bg-[#071122]">
              {APPS_SCRIPT_MANIFEST}
            </pre>
          </div>
        ) : (
          <pre className="p-5 max-h-[460px] overflow-auto font-mono text-xs leading-6 text-[#0A0A0C] dark:text-[#D4DFEE] bg-[#F4F4F6] dark:bg-[#071122]">
            {activeContent}
          </pre>
        )}
      </div>
    </div>
  );
}
