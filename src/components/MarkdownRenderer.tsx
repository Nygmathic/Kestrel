import React, { useState } from 'react';
import { Check, Copy, Info, AlertTriangle, Lightbulb } from 'lucide-react';
import { BenchmarkRow } from '../types/blog';
import { MarkdownBlock, parseHugoMarkdown } from '../utils/hugoMarkdown';

interface MarkdownRendererProps {
  markdown: string;
}

function sanitizeMediaUrl(url: string): string {
  const trimmed = url.trim();
  if (
    trimmed.startsWith('http://') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('/') ||
    trimmed.startsWith('data:image/')
  ) {
    return trimmed;
  }
  return '';
}

function renderInline(text: string): React.ReactNode[] {
  const tokens: React.ReactNode[] = [];
  const pattern = /(`[^`]+`|\*\*[^*]+\*\*|\*[^*]+\*|!\[[^\]]*\]\([^)]+\)|\[[^\]]+\]\([^)]+\))/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let keyIdx = 0;

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > lastIndex) {
      tokens.push(text.slice(lastIndex, match.index));
    }

    const token = match[0];
    if (token.startsWith('`') && token.endsWith('`')) {
      tokens.push(
        <code
          key={keyIdx++}
          style={{ fontFamily: 'var(--kestrel-code-font)' }}
          className="font-mono text-[0.86em] px-1.5 py-0.5 rounded-md bg-[#EEEEEC] dark:bg-[#1D212A] text-[#181A20] dark:text-[#DF748E] border border-black/[0.08] dark:border-[#DF748E]/20"
        >
          {token.slice(1, -1)}
        </code>
      );
    } else if (token.startsWith('**') && token.endsWith('**')) {
      tokens.push(
        <strong key={keyIdx++} className="font-semibold text-[#181A20] dark:text-[#C9D0DC]">
          {token.slice(2, -2)}
        </strong>
      );
    } else if (token.startsWith('*') && token.endsWith('*')) {
      tokens.push(
        <em key={keyIdx++} className="italic">
          {token.slice(1, -1)}
        </em>
      );
    } else if (token.startsWith('![')) {
      const imgMatch = token.match(/^!\[([^\]]*)\]\(([^)]+)\)$/);
      const safeSrc = imgMatch ? sanitizeMediaUrl(imgMatch[2]) : '';
      if (imgMatch && safeSrc) {
        tokens.push(
          <img
            key={keyIdx++}
            src={safeSrc}
            alt={imgMatch[1]}
            className="my-4 rounded-xl border border-black/[0.09] dark:border-white/[0.09] max-w-full"
          />
        );
      } else {
        tokens.push(token);
      }
    } else if (token.startsWith('[')) {
      const linkMatch = token.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
      if (linkMatch) {
        const href = linkMatch[2];
        const safeHref =
          href.startsWith('http://') ||
          href.startsWith('https://') ||
          href.startsWith('#') ||
          href.startsWith('/')
            ? href
            : '#';
        tokens.push(
          <a
            key={keyIdx++}
            href={safeHref}
            target={safeHref.startsWith('http') ? '_blank' : undefined}
            rel={safeHref.startsWith('http') ? 'noopener noreferrer' : undefined}
            className="kestrel-prose-link transition-colors"
          >
            {linkMatch[1]}
          </a>
        );
      } else {
        tokens.push(token);
      }
    }

    lastIndex = pattern.lastIndex;
  }

  if (lastIndex < text.length) {
    tokens.push(text.slice(lastIndex));
  }

  return tokens;
}

function highlightCodeLine(line: string): React.ReactNode {
  const trimmed = line.trim();
  if (trimmed.startsWith('#') || trimmed.startsWith('//')) {
    return <span className="text-[#616572] dark:text-[#6E7789] italic">{line}</span>;
  }

  const tokenPattern =
    /("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|\b(?:func|let|const|var|return|import|package|if|else|for|assert|sudo|sysctl|systemctl|pw-metadata|pw-top|iperf3|zpool|hugo|node)\b|--?[a-zA-Z0-9-]+|\b\d+(?:\.\d+)?\b|\[[A-Za-z]+\])/g;
  const parts: React.ReactNode[] = [];
  let last = 0;
  let m: RegExpExecArray | null;
  let k = 0;

  while ((m = tokenPattern.exec(line)) !== null) {
    if (m.index > last) {
      parts.push(line.slice(last, m.index));
    }
    const tok = m[0];
    if (tok.startsWith('"') || tok.startsWith("'")) {
      parts.push(
        <span key={k++} className="text-[#0D8A5F] dark:text-[#55B890]">
          {tok}
        </span>
      );
    } else if (tok.startsWith('[')) {
      parts.push(
        <span key={k++} className="text-[#C26A0A] dark:text-[#D9A24B] font-medium">
          {tok}
        </span>
      );
    } else if (tok.startsWith('-')) {
      parts.push(
        <span key={k++} className="text-[#0E7490] dark:text-[#54B4C7]">
          {tok}
        </span>
      );
    } else if (/^\d/.test(tok)) {
      parts.push(
        <span key={k++} className="text-[#D91E4E] dark:text-[#DF748E]">
          {tok}
        </span>
      );
    } else {
      parts.push(
        <span key={k++} className="text-[#4F46E5] dark:text-[#8E98E6] font-medium">
          {tok}
        </span>
      );
    }
    last = tokenPattern.lastIndex;
  }

  if (last < line.length) {
    parts.push(line.slice(last));
  }

  return parts.length > 0 ? parts : line || ' ';
}

function CodeBlock({ lang, filename, code }: { lang: string; filename?: string; code: string }) {
  const [copied, setCopied] = useState(false);
  const lines = code.split('\n');

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard fallback ignored if blocked
    }
  };

  return (
    <div className="my-7 rounded-2xl border border-black/[0.1] dark:border-white/[0.09] bg-[#F7F7F5] dark:bg-[#171A21] overflow-hidden shadow-xs">
      <div className="flex items-center justify-between px-4 py-2.5 border-b border-black/[0.08] dark:border-white/[0.08] bg-[#EEEEEC] dark:bg-[#1D212A]">
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex items-center gap-1.5 shrink-0" aria-hidden="true">
            <span className="w-2.5 h-2.5 rounded-full bg-[#D91E4E]/75" />
            <span className="w-2.5 h-2.5 rounded-full bg-[#C26A0A]/75" />
            <span className="w-2.5 h-2.5 rounded-full bg-[#0D8A5F]/75" />
          </div>
          <div className="flex items-center gap-2 text-xs font-mono text-[#616572] dark:text-[#7D8596] truncate">
            <span className="font-semibold text-[#D91E4E] dark:text-[#DF748E]">{lang}</span>
            {filename && (
              <>
                <span aria-hidden="true">·</span>
                <span className="truncate text-[#2B2E36] dark:text-[#AAB2C2]">{filename}</span>
              </>
            )}
          </div>
        </div>
        <button
          type="button"
          onClick={handleCopy}
          className="flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-[#181A20] dark:text-[#C9D0DC] rounded-lg border border-black/[0.1] dark:border-white/[0.1] bg-[#F7F7F5] dark:bg-[#232732] hover:border-[#D91E4E] dark:hover:border-[#DF748E] transition-colors shrink-0 cursor-pointer"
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
      </div>
      <div className="overflow-x-auto py-4 px-4">
        <pre
          className="font-mono leading-6 text-[#181A20] dark:text-[#B9C1D0]"
          style={{
            fontFamily: 'var(--kestrel-code-font)',
            fontSize: 'var(--kestrel-code-size)',
          }}
        >
          {lines.map((line, index) => (
            <div key={index} className="table-row">
              <span className="kestrel-code-lineno table-cell pr-5 text-right select-none text-[#8B8F9C] dark:text-[#4E5668] tabular-nums text-xs">
                {index + 1}
              </span>
              <span className="table-cell whitespace-pre">{highlightCodeLine(line)}</span>
            </div>
          ))}
        </pre>
      </div>
    </div>
  );
}

function CalloutBlock({ kind, title, body }: { kind: string; title?: string; body: string }) {
  const Icon = kind === 'warning' ? AlertTriangle : kind === 'tip' ? Lightbulb : Info;
  const label =
    title || (kind === 'warning' ? 'Operational Note' : kind === 'tip' ? 'Hardware Tip' : 'Field Note');
  const style =
    kind === 'warning'
      ? 'border-[#C26A0A]/25 dark:border-[#D9A24B]/25 bg-[#C26A0A]/[0.06] dark:bg-[#D9A24B]/[0.06]'
      : kind === 'tip'
      ? 'border-[#0D8A5F]/25 dark:border-[#55B890]/25 bg-[#0D8A5F]/[0.06] dark:bg-[#55B890]/[0.06]'
      : 'border-[#D91E4E]/25 dark:border-[#DF748E]/25 bg-[#D91E4E]/[0.05] dark:bg-[#DF748E]/[0.06]';
  const iconColor =
    kind === 'warning'
      ? 'text-[#C26A0A] dark:text-[#D9A24B]'
      : kind === 'tip'
      ? 'text-[#0D8A5F] dark:text-[#55B890]'
      : 'text-[#D91E4E] dark:text-[#DF748E]';

  return (
    <aside className={`my-7 p-5 rounded-2xl border ${style}`}>
      <div className={`flex items-center gap-2 text-xs font-semibold ${iconColor} mb-2`}>
        <Icon className="w-4 h-4 shrink-0" />
        <span>{label}</span>
      </div>
      <p className="text-sm leading-relaxed text-[#2B2E36] dark:text-[#AAB2C2]">{renderInline(body)}</p>
    </aside>
  );
}

function BenchmarkChart({
  title,
  unit,
  direction,
  rows,
}: {
  title: string;
  unit: string;
  direction: 'higher' | 'lower';
  rows: BenchmarkRow[];
}) {
  const values = rows.map((r) => r.value);
  const maxVal = Math.max(...values, 1);
  const bestVal = direction === 'lower' ? Math.min(...values) : Math.max(...values);

  return (
    <section
      aria-label={title}
      className="my-9 p-6 rounded-2xl border border-black/[0.09] dark:border-white/[0.08] bg-[#F7F7F5] dark:bg-[#191C23]"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2 pb-3 mb-5 border-b border-black/[0.08] dark:border-white/[0.08]">
        <h4 className="font-display text-base font-bold tracking-[-0.016em] text-[#181A20] dark:text-[#C9D0DC]">
          {title}
        </h4>
        <span className="text-xs font-mono text-[#616572] dark:text-[#7D8596]">
          {direction === 'lower' ? 'Lower is better' : 'Higher is better'}
        </span>
      </div>

      <div className="space-y-4">
        {rows.map((row) => {
          const pct = Math.max(6, Math.round((row.value / maxVal) * 100));
          const isBest = row.value === bestVal;
          return (
            <div key={row.label} className="space-y-1.5">
              <div className="flex items-baseline justify-between gap-4 text-xs sm:text-sm">
                <span className={isBest ? 'font-semibold text-[#181A20] dark:text-[#C9D0DC]' : 'text-[#494D58] dark:text-[#AAB2C2]'}>
                  {row.label}
                </span>
                <span
                  className={`font-mono tabular-nums shrink-0 ${
                    isBest
                      ? 'font-semibold text-[#0D8A5F] dark:text-[#55B890]'
                      : 'text-[#616572] dark:text-[#8E96A8]'
                  }`}
                >
                  {row.value} {unit}
                </span>
              </div>
              <div className="h-2 w-full rounded-full bg-black/[0.06] dark:bg-white/[0.06] border border-black/[0.05] dark:border-white/[0.06] overflow-hidden">
                <div
                  className={`h-full rounded-full ${
                    isBest
                      ? 'bg-gradient-to-r from-[#0D8A5F] to-[#0E7490] dark:from-[#55B890] dark:to-[#54B4C7]'
                      : 'bg-[#9499A6] dark:bg-[#495264]'
                  }`}
                  style={{ width: `${pct}%` }}
                />
              </div>
              {row.note && (
                <div className="text-xs text-[#616572] dark:text-[#7D8596]">
                  {row.note}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}

export function MarkdownRenderer({ markdown }: MarkdownRendererProps) {
  const blocks: MarkdownBlock[] = parseHugoMarkdown(markdown);

  return (
    <div className="space-y-5 font-sans text-[16px] leading-[1.68] [font-weight:430] dark:[font-weight:450] tracking-[-0.004em] dark:tracking-[0.004em] text-[#22252C] dark:text-[#B4BCCB]">
      {blocks.map((block, idx) => {
        if (block.type === 'heading') {
          if (block.level === 2) {
            return (
              <h2
                key={idx}
                id={block.id}
                className="scroll-mt-20 mt-10 first:mt-0 pt-2 pb-2.5 font-display text-[21px] sm:text-[23px] font-bold leading-[1.2] tracking-[-0.022em] text-[#181A20] dark:text-[#CFD6E2] border-b border-black/[0.1] dark:border-white/[0.09]"
              >
                <a
                  href={`#${block.id}`}
                  className="hover:text-[#D91E4E] dark:hover:text-[#DF748E] transition-colors"
                >
                  {block.text}
                </a>
              </h2>
            );
          }
          return (
            <h3
              key={idx}
              id={block.id}
              className="scroll-mt-20 mt-7 font-display text-[17.5px] font-bold leading-[1.3] tracking-[-0.016em] text-[#181A20] dark:text-[#CFD6E2]"
            >
              {block.text}
            </h3>
          );
        }

        if (block.type === 'paragraph') {
          return <p key={idx}>{renderInline(block.text)}</p>;
        }

        if (block.type === 'code') {
          return <CodeBlock key={idx} lang={block.lang} filename={block.filename} code={block.code} />;
        }

        if (block.type === 'callout') {
          return <CalloutBlock key={idx} kind={block.kind} title={block.title} body={block.body} />;
        }

        if (block.type === 'benchmark') {
          return (
            <BenchmarkChart
              key={idx}
              title={block.title}
              unit={block.unit}
              direction={block.direction}
              rows={block.rows}
            />
          );
        }

        if (block.type === 'quote') {
          return (
            <blockquote
              key={idx}
              className="my-8 py-6 px-2 border-y border-black/[0.1] dark:border-white/[0.09] font-display text-[19px] sm:text-[21px] font-semibold tracking-[-0.02em] leading-[1.38] text-[#181A20] dark:text-[#CFD6E2]"
            >
              “{renderInline(block.text)}”
            </blockquote>
          );
        }

        if (block.type === 'list') {
          const Tag = block.ordered ? 'ol' : 'ul';
          return (
            <Tag
              key={idx}
              className={`pl-6 space-y-2 ${block.ordered ? 'list-decimal' : 'list-disc'} marker:text-[#D91E4E] dark:marker:text-[#DF748E]`}
            >
              {block.items.map((item, itemIdx) => (
                <li key={itemIdx} className="pl-1">
                  {renderInline(item)}
                </li>
              ))}
            </Tag>
          );
        }

        if (block.type === 'table') {
          return (
            <div key={idx} className="my-7 overflow-x-auto rounded-2xl border border-black/[0.1] dark:border-white/[0.09]">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-[#EEEEEC] dark:bg-[#1D212A] border-b border-black/[0.09] dark:border-white/[0.09]">
                    {block.headers.map((header, hIdx) => (
                      <th key={hIdx} className="py-3 px-4 font-semibold text-[#181A20] dark:text-[#C9D0DC]">
                        {header}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/[0.07] dark:divide-white/[0.07] bg-[#F7F7F5] dark:bg-[#171A21]">
                  {block.rows.map((row, rIdx) => (
                    <tr key={rIdx} className="hover:bg-[#E6E6E2] dark:hover:bg-[#1D212A]">
                      {row.map((cell, cIdx) => (
                        <td
                          key={cIdx}
                          className={`py-3 px-4 text-[#494D58] dark:text-[#98A0B0] ${
                            cIdx > 0
                              ? 'font-mono text-xs tabular-nums text-[#181A20] dark:text-[#C2C9D6]'
                              : 'font-medium text-[#181A20] dark:text-[#C9D0DC]'
                          }`}
                        >
                          {renderInline(cell)}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          );
        }

        if (block.type === 'image') {
          const safeSrc = sanitizeMediaUrl(block.url);
          if (!safeSrc) return null;
          return (
            <figure key={idx} className="my-8">
              <img
                src={safeSrc}
                alt={block.alt || 'Article figure'}
                className="w-full rounded-2xl border border-black/[0.09] dark:border-white/[0.08] bg-[#EEEEEC] dark:bg-[#191C23]"
              />
              {block.alt && (
                <figcaption className="mt-2.5 text-xs text-[#616572] dark:text-[#7D8596]">
                  {block.alt}
                </figcaption>
              )}
            </figure>
          );
        }

        return null;
      })}
    </div>
  );
}
