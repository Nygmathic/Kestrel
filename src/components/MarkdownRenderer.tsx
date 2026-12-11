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
          className="font-mono text-[0.86em] px-1.5 py-0.5 rounded-[2px] bg-[#F4F5F7] dark:bg-[#181F2C] text-[#0F1419] dark:text-[#E6EDF5] border border-[#0F1419]/[0.08] dark:border-[#E6EDF5]/[0.10]"
        >
          {token.slice(1, -1)}
        </code>
      );
    } else if (token.startsWith('**') && token.endsWith('**')) {
      tokens.push(
        <strong key={keyIdx++} className="font-semibold text-[#0F1419] dark:text-[#E6EDF5]">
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
            className="my-5 rounded-[4px] border border-[#0F1419]/[0.10] dark:border-[#E6EDF5]/[0.10] max-w-full"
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
    return <span className="text-[#5B6573] dark:text-[#64748B] italic">{line}</span>;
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
        <span key={k++} className="text-[#0F766E] dark:text-[#5EEAD4]">
          {tok}
        </span>
      );
    } else if (tok.startsWith('[')) {
      parts.push(
        <span key={k++} className="text-[#4338CA] dark:text-[#A5B4FC] font-medium">
          {tok}
        </span>
      );
    } else if (tok.startsWith('-')) {
      parts.push(
        <span key={k++} className="text-[#0F4C81] dark:text-[#7DD3FC]">
          {tok}
        </span>
      );
    } else if (/^\d/.test(tok)) {
      parts.push(
        <span key={k++} className="text-[#1E40AF] dark:text-[#60A5FA]">
          {tok}
        </span>
      );
    } else {
      parts.push(
        <span key={k++} className="text-[#1E40AF] dark:text-[#93C5FD] font-medium">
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
    <div className="my-7 rounded-[4px] border border-[#0F1419]/[0.10] dark:border-[#E6EDF5]/[0.10] bg-[#F4F5F7] dark:bg-[#111620] overflow-hidden">
      <div className="flex items-center justify-between px-4 py-2 border-b border-[#0F1419]/[0.08] dark:border-[#E6EDF5]/[0.08] bg-[#EAECEF]/80 dark:bg-[#181F2C]">
        <div className="flex items-center gap-2 text-xs font-mono text-[#5B6573] dark:text-[#7D899B] truncate">
          <span className="font-semibold text-[#1E40AF] dark:text-[#60A5FA]">{lang}</span>
          {filename && (
            <>
              <span aria-hidden="true">/</span>
              <span className="truncate text-[#0F1419] dark:text-[#B8C3D1]">{filename}</span>
            </>
          )}
        </div>
        <button
          type="button"
          onClick={handleCopy}
          className="flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-[#0F1419] dark:text-[#E6EDF5] rounded-[4px] border border-[#0F1419]/[0.12] dark:border-[#E6EDF5]/[0.12] bg-[#FAFAFB] dark:bg-[#0B0E14] hover:border-[#1E40AF] dark:hover:border-[#60A5FA] transition-colors shrink-0 cursor-pointer"
        >
          {copied ? (
            <>
              <Check className="w-3.5 h-3.5 text-[#1E40AF] dark:text-[#60A5FA]" />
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
          className="font-mono leading-6 text-[#0F1419] dark:text-[#E6EDF5]"
          style={{
            fontFamily: 'var(--kestrel-code-font)',
            fontSize: 'var(--kestrel-code-size)',
          }}
        >
          {lines.map((line, index) => (
            <div key={index} className="table-row">
              <span className="kestrel-code-lineno table-cell pr-5 text-right select-none text-[#7D899B] dark:text-[#475569] tabular-nums text-xs">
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
    title || (kind === 'warning' ? 'Operational Note' : kind === 'tip' ? 'Architecture Note' : 'Field Note');
  const iconColor =
    kind === 'warning'
      ? 'text-[#B45309] dark:text-[#FBBF24]'
      : 'text-[#1E40AF] dark:text-[#60A5FA]';

  return (
    <aside className="my-7 p-5 rounded-[4px] border border-[#0F1419]/[0.10] dark:border-[#E6EDF5]/[0.10] bg-[#F4F5F7] dark:bg-[#111620]">
      <div className={`flex items-center gap-2 text-xs font-mono uppercase tracking-[0.06em] font-semibold ${iconColor} mb-2`}>
        <Icon className="w-4 h-4 shrink-0" />
        <span>{label}</span>
      </div>
      <p className="text-sm leading-relaxed text-[#27303A] dark:text-[#B8C3D1]">{renderInline(body)}</p>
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
      className="my-9 p-6 rounded-[4px] border border-[#0F1419]/[0.10] dark:border-[#E6EDF5]/[0.10] bg-[#F4F5F7] dark:bg-[#111620]"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2 pb-3 mb-5 border-b border-[#0F1419]/[0.08] dark:border-[#E6EDF5]/[0.08]">
        <h4 className="font-display text-base font-semibold text-[#0F1419] dark:text-[#E6EDF5]">
          {title}
        </h4>
        <span className="text-xs font-mono text-[#5B6573] dark:text-[#7D899B]">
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
                <span className={isBest ? 'font-semibold text-[#0F1419] dark:text-[#E6EDF5]' : 'text-[#27303A] dark:text-[#B8C3D1]'}>
                  {row.label}
                </span>
                <span
                  className={`font-mono tabular-nums shrink-0 ${
                    isBest
                      ? 'font-semibold text-[#1E40AF] dark:text-[#60A5FA]'
                      : 'text-[#5B6573] dark:text-[#7D899B]'
                  }`}
                >
                  {row.value} {unit}
                </span>
              </div>
              <div className="h-2 w-full rounded-[2px] bg-[#0F1419]/[0.08] dark:bg-[#E6EDF5]/[0.08] overflow-hidden">
                <div
                  className={`h-full ${
                    isBest
                      ? 'bg-[#1E40AF] dark:bg-[#60A5FA]'
                      : 'bg-[#7D899B] dark:bg-[#475569]'
                  }`}
                  style={{ width: `${pct}%` }}
                />
              </div>
              {row.note && (
                <div className="text-xs text-[#5B6573] dark:text-[#7D899B]">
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
    <div className="space-y-5 font-sans text-[16px] leading-[1.72] text-[#27303A] dark:text-[#B8C3D1]">
      {blocks.map((block, idx) => {
        if (block.type === 'heading') {
          if (block.level === 2) {
            return (
              <h2
                key={idx}
                id={block.id}
                className="scroll-mt-20 mt-10 first:mt-0 pt-2 pb-2.5 font-display text-[22px] sm:text-[24px] font-semibold leading-[1.2] tracking-[-0.02em] text-[#0F1419] dark:text-[#E6EDF5] border-b border-[#0F1419]/[0.10] dark:border-[#E6EDF5]/[0.10]"
              >
                <a
                  href={`#${block.id}`}
                  className="hover:text-[#1E40AF] dark:hover:text-[#60A5FA] transition-colors"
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
              className="scroll-mt-20 mt-7 font-display text-[18.5px] font-semibold leading-[1.3] tracking-[-0.015em] text-[#0F1419] dark:text-[#E6EDF5]"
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
              className="my-8 py-6 px-2 border-y border-[#0F1419]/[0.12] dark:border-[#E6EDF5]/[0.12] font-display text-[19px] sm:text-[21px] font-medium leading-[1.45] tracking-[-0.015em] text-[#0F1419] dark:text-[#E6EDF5]"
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
              className={`pl-6 space-y-2 ${block.ordered ? 'list-decimal' : 'list-disc'} marker:text-[#1E40AF] dark:marker:text-[#60A5FA]`}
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
            <div key={idx} className="my-7 overflow-x-auto rounded-[4px] border border-[#0F1419]/[0.10] dark:border-[#E6EDF5]/[0.10]">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-[#EAECEF]/80 dark:bg-[#181F2C] border-b border-[#0F1419]/[0.10] dark:border-[#E6EDF5]/[0.10]">
                    {block.headers.map((header, hIdx) => (
                      <th key={hIdx} className="py-3 px-4 font-semibold text-[#0F1419] dark:text-[#E6EDF5]">
                        {header}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#0F1419]/[0.08] dark:divide-[#E6EDF5]/[0.08] bg-[#FAFAFB] dark:bg-[#111620]">
                  {block.rows.map((row, rIdx) => (
                    <tr key={rIdx} className="hover:bg-[#F4F5F7] dark:hover:bg-[#181F2C]">
                      {row.map((cell, cIdx) => (
                        <td
                          key={cIdx}
                          className={`py-3 px-4 ${
                            cIdx > 0
                              ? 'font-mono text-xs tabular-nums text-[#27303A] dark:text-[#B8C3D1]'
                              : 'font-medium text-[#0F1419] dark:text-[#E6EDF5]'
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
                className="w-full rounded-[4px] border border-[#0F1419]/[0.10] dark:border-[#E6EDF5]/[0.10] bg-[#EAECEF] dark:bg-[#111620]"
              />
              {block.alt && (
                <figcaption className="mt-2.5 text-xs font-mono text-[#5B6573] dark:text-[#7D899B]">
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
