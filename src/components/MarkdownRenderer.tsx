import React, { useState } from 'react';
import { Check, Copy, Info, AlertTriangle, Lightbulb } from 'lucide-react';
import { BenchmarkRow } from '../types/blog';
import { extractArticleSlugFromHref } from '../utils/gardenGraph';
import { MarkdownBlock, MarkdownListBlock, parseHugoMarkdown } from '../utils/hugoMarkdown';
import { resolveMediaAsset, resolveMediaFallback } from '../utils/mediaAssets';
import { ResilientImage } from './ResilientImage';

interface MarkdownRendererProps {
  markdown: string;
  onNavigateArticle?: (slug: string) => void;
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

function renderInline(text: string, onNavigateArticle?: (slug: string) => void): React.ReactNode[] {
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
          className="font-mono text-[0.86em] px-1.5 py-0.5 rounded-[3px] border border-black/[0.08] dark:border-white/[0.12] bg-[#F4F4F6] dark:bg-[#0D1B33] text-[#0A0A0C] dark:text-[#F3F6FC]"
        >
          {token.slice(1, -1)}
        </code>
      );
    } else if (token.startsWith('**') && token.endsWith('**')) {
      tokens.push(
        <strong key={keyIdx++} className="font-semibold text-[#0A0A0C] dark:text-[#F5F5F7]">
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
        const asset = resolveMediaAsset(safeSrc);
        const resolvedSrc = asset?.card || resolveMediaFallback(safeSrc) || safeSrc;
        tokens.push(
          <img
            key={keyIdx++}
            src={resolvedSrc}
            alt={imgMatch[1]}
            loading="lazy"
            decoding="async"
            className="my-6 rounded-[4px] border border-black/[0.12] dark:border-white/[0.14] w-full max-w-full h-auto max-h-[520px] object-cover"
          />
        );
      } else {
        tokens.push(token);
      }
    } else if (token.startsWith('[')) {
      const linkMatch = token.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
      if (linkMatch) {
        const href = linkMatch[2];
        const internalSlug = extractArticleSlugFromHref(href);
        const safeHref = internalSlug
          ? `#/posts/${internalSlug}`
          : href.startsWith('http://') ||
              href.startsWith('https://') ||
              href.startsWith('#') ||
              href.startsWith('/')
            ? href
            : '#';
        const isExternal = safeHref.startsWith('http');
        tokens.push(
          <a
            key={keyIdx++}
            href={safeHref}
            target={isExternal ? '_blank' : undefined}
            rel={isExternal ? 'noopener noreferrer' : undefined}
            onClick={
              internalSlug && onNavigateArticle
                ? (e) => {
                    e.preventDefault();
                    onNavigateArticle(internalSlug);
                  }
                : undefined
            }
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
    return <span className="text-[#5C5E66] dark:text-[#8E9099] italic">{line}</span>;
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
        <span key={k++} className="text-[#00875A] dark:text-[#30D158]">
          {tok}
        </span>
      );
    } else if (tok.startsWith('[')) {
      parts.push(
        <span key={k++} className="text-[#4338CA] dark:text-[#818CF8] font-medium">
          {tok}
        </span>
      );
    } else if (tok.startsWith('-')) {
      parts.push(
        <span key={k++} className="text-[#7C3AED] dark:text-[#C084FC]">
          {tok}
        </span>
      );
    } else if (/^\d/.test(tok)) {
      parts.push(
        <span key={k++} className="text-[#0052FF] dark:text-[#3B82F6]">
          {tok}
        </span>
      );
    } else {
      parts.push(
        <span key={k++} className="text-[#0052FF] dark:text-[#60A5FA] font-medium">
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
    <div className="my-8 min-w-0 max-w-full w-full rounded-[3px] border border-black/[0.12] dark:border-white/[0.16] bg-[#F4F4F6] dark:bg-[#0D1B33] print:bg-[#F4F4F6] print:border-black/20 overflow-hidden print-avoid-break">
      <div className="flex items-center justify-between gap-2 px-3.5 sm:px-4 py-2.5 border-b border-black/[0.10] dark:border-white/[0.14] print:border-black/15 bg-white/60 dark:bg-white/[0.03]">
        <div className="flex items-center gap-2 min-w-0 text-xs font-mono text-[#5C5E66] dark:text-[#93A6C6] print:text-[#2C2D33] truncate">
          <span className="font-semibold uppercase tracking-[0.06em] text-[#0052FF] dark:text-[#3B82F6] print:text-[#0052FF] shrink-0">
            {lang}
          </span>
          {filename && (
            <>
              <span aria-hidden="true">/</span>
              <span className="truncate text-[#0A0A0C] dark:text-[#D4DFEE] print:text-[#0A0A0C]">{filename}</span>
            </>
          )}
        </div>
        <button
          type="button"
          onClick={handleCopy}
          className="print:hidden flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-[#0A0A0C] dark:text-[#F3F6FC] rounded-[3px] border border-black/[0.12] dark:border-white/[0.16] bg-white dark:bg-[#132645] hover:border-[#0A0A0C] dark:hover:border-white transition-colors shrink-0 cursor-pointer"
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
      </div>
      <div className="w-full max-w-full overflow-x-auto py-4 px-4 sm:px-5">
        <pre
          className="min-w-max font-mono leading-6 text-[#0A0A0C] dark:text-[#F5F5F7]"
          style={{
            fontFamily: 'var(--kestrel-code-font)',
            fontSize: 'var(--kestrel-code-size)',
          }}
        >
          {lines.map((line, index) => (
            <div key={index} className="table-row">
              <span className="kestrel-code-lineno table-cell pr-5 text-right select-none text-[#8E9099] dark:text-[#636366] tabular-nums text-xs">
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

function renderListBlock(
  listBlock: MarkdownListBlock,
  key: React.Key,
  onNavigateArticle?: (slug: string) => void,
  depth = 0
): React.ReactNode {
  const Tag = listBlock.ordered ? 'ol' : 'ul';
  const startAttr = listBlock.ordered && listBlock.start && listBlock.start !== 1 ? listBlock.start : undefined;
  const className =
    depth === 0
      ? `kestrel-md-list ${listBlock.ordered ? 'kestrel-md-ol' : 'kestrel-md-ul'}`
      : undefined;

  return (
    <Tag key={key} start={startAttr} className={className}>
      {listBlock.items.map((item, itemIdx) => (
        <li key={itemIdx}>
          {renderInline(item.text, onNavigateArticle)}
          {item.children?.map((child, childIdx) =>
            renderListBlock(child, `${itemIdx}-${childIdx}`, onNavigateArticle, depth + 1)
          )}
        </li>
      ))}
    </Tag>
  );
}

function CalloutBlock({
  kind,
  title,
  body,
  onNavigateArticle,
}: {
  kind: string;
  title?: string;
  body: string;
  onNavigateArticle?: (slug: string) => void;
}) {
  const Icon = kind === 'warning' ? AlertTriangle : kind === 'tip' ? Lightbulb : Info;
  const label =
    title || (kind === 'warning' ? 'Operational Note' : kind === 'tip' ? 'Architecture Note' : 'Field Note');
  const iconColor =
    kind === 'warning'
      ? 'text-[#E12D1B] dark:text-[#FF5A47]'
      : 'text-[#0052FF] dark:text-[#3B82F6]';
  const innerBlocks = parseHugoMarkdown(body);

  return (
    <aside className="my-8 p-5 rounded-[3px] border border-black/[0.12] dark:border-white/[0.16] bg-[#F4F4F6] dark:bg-[#0D1B33] print:bg-[#F4F4F6] print:border-black/20 print-avoid-break">
      <div className={`flex items-center gap-2 text-xs font-mono uppercase tracking-[0.08em] font-semibold ${iconColor} print:text-[#0052FF] mb-2`}>
        <Icon className="w-4 h-4 shrink-0" />
        <span>{label}</span>
      </div>
      <div className="space-y-3 text-[15.5px] leading-[1.68] text-[#2C2D33] dark:text-[#D4D4D8] print:text-[#0A0A0C]">
        {innerBlocks.map((inner, innerIdx) => {
          if (inner.type === 'list') {
            return renderListBlock(inner, innerIdx, onNavigateArticle);
          }
          if (inner.type === 'paragraph') {
            return <p key={innerIdx}>{renderInline(inner.text, onNavigateArticle)}</p>;
          }
          if (inner.type === 'quote') {
            return (
              <blockquote key={innerIdx} className="pl-3.5 border-l-2 border-black/[0.16] dark:border-white/[0.2] italic">
                {renderInline(inner.text, onNavigateArticle)}
              </blockquote>
            );
          }
          return null;
        })}
      </div>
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
      className="my-9 p-6 rounded-[3px] border border-black/[0.12] dark:border-white/[0.16] bg-[#F4F4F6] dark:bg-[#0D1B33] print:bg-[#F4F4F6] print:border-black/20 print-avoid-break"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2 pb-3.5 mb-5 border-b border-black/[0.10] dark:border-white/[0.12] print:border-black/15">
        <h4 className="font-display text-base font-bold tracking-[-0.02em] text-[#0A0A0C] dark:text-[#F5F5F7] print:text-[#0A0A0C]">
          {title}
        </h4>
        <span className="text-[11px] font-mono uppercase tracking-[0.06em] text-[#5C5E66] dark:text-[#8E9099] print:text-[#5C5E66]">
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
                <span className={isBest ? 'font-semibold text-[#0A0A0C] dark:text-[#F5F5F7] print:text-[#0A0A0C]' : 'text-[#2C2D33] dark:text-[#D4D4D8] print:text-[#2C2D33]'}>
                  {row.label}
                </span>
                <span
                  className={`font-mono tabular-nums shrink-0 ${
                    isBest
                      ? 'font-semibold text-[#0052FF] dark:text-[#3B82F6] print:text-[#0052FF]'
                      : 'text-[#5C5E66] dark:text-[#8E9099] print:text-[#5C5E66]'
                  }`}
                >
                  {row.value} {unit}
                </span>
              </div>
              <div className="h-[6px] w-full rounded-[1px] bg-black/[0.08] dark:bg-white/[0.10] print:bg-black/10 overflow-hidden">
                <div
                  className={`h-full rounded-[1px] ${
                    isBest
                      ? 'bg-[#0052FF] dark:bg-[#3B82F6] print:bg-[#0052FF]'
                      : 'bg-[#9CA3AF] dark:bg-[#52525B] print:bg-[#9CA3AF]'
                  }`}
                  style={{ width: `${pct}%` }}
                />
              </div>
              {row.note && (
                <div className="text-xs text-[#5C5E66] dark:text-[#8E9099]">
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

export function MarkdownRenderer({ markdown, onNavigateArticle }: MarkdownRendererProps) {
  const blocks: MarkdownBlock[] = parseHugoMarkdown(markdown);

  return (
    <div className="min-w-0 max-w-full overflow-x-clip break-words space-y-5 font-sans text-[17.5px] sm:text-[18.5px] leading-[1.76] text-[#2C2D33] dark:text-[#D4D4D8]">
      {blocks.map((block, idx) => {
        if (block.type === 'heading') {
          if (block.level === 2) {
            return (
              <h2
                key={idx}
                id={block.id}
                className="scroll-mt-24 mt-12 first:mt-0 pt-2 pb-2.5 font-display text-[24px] sm:text-[28px] font-bold leading-[1.18] tracking-[-0.03em] text-[#0A0A0C] dark:text-[#F5F5F7] border-b border-black/[0.12] dark:border-white/[0.14]"
              >
                <a
                  href={`#${block.id}`}
                  className="hover:text-[#0052FF] dark:hover:text-[#3B82F6] transition-colors"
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
              className="scroll-mt-24 mt-8 font-display text-[20px] sm:text-[21px] font-semibold leading-[1.28] tracking-[-0.02em] text-[#0A0A0C] dark:text-[#F5F5F7]"
            >
              {block.text}
            </h3>
          );
        }

        if (block.type === 'paragraph') {
          return <p key={idx}>{renderInline(block.text, onNavigateArticle)}</p>;
        }

        if (block.type === 'code') {
          return <CodeBlock key={idx} lang={block.lang} filename={block.filename} code={block.code} />;
        }

        if (block.type === 'callout') {
          return (
            <CalloutBlock
              key={idx}
              kind={block.kind}
              title={block.title}
              body={block.body}
              onNavigateArticle={onNavigateArticle}
            />
          );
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
              className="my-9 py-6 px-2 border-y border-black/[0.12] dark:border-white/[0.14] font-display text-[20px] sm:text-[22px] font-semibold leading-[1.44] tracking-[-0.02em] text-[#0A0A0C] dark:text-[#F5F5F7]"
            >
              “{renderInline(block.text, onNavigateArticle)}”
            </blockquote>
          );
        }

        if (block.type === 'list') {
          return renderListBlock(block, idx, onNavigateArticle);
        }

        if (block.type === 'table') {
          return (
            <div key={idx} className="my-8 overflow-x-auto rounded-[3px] border border-black/[0.12] dark:border-white/[0.16] bg-[#F4F4F6]/60 dark:bg-[#0D1B33] print:bg-[#F4F4F6] print:border-black/20 print-avoid-break">
              <table className="w-full text-left border-collapse text-[15px]">
                <thead>
                  <tr className="border-b border-black/[0.12] dark:border-white/[0.14] print:border-black/20 bg-white/70 dark:bg-white/[0.03]">
                    {block.headers.map((header, hIdx) => (
                      <th key={hIdx} className="py-3 px-4 font-mono text-xs uppercase tracking-[0.06em] font-semibold text-[#0A0A0C] dark:text-[#F5F5F7] print:text-[#0A0A0C]">
                        {header}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/[0.08] dark:divide-white/[0.08] print:divide-black/15">
                  {block.rows.map((row, rIdx) => (
                    <tr key={rIdx} className="hover:bg-black/[0.02] dark:hover:bg-white/[0.03]">
                      {row.map((cell, cIdx) => (
                        <td
                          key={cIdx}
                          className={`py-3 px-4 ${
                            cIdx > 0
                              ? 'font-mono text-xs tabular-nums text-[#2C2D33] dark:text-[#D4D4D8] print:text-[#2C2D33]'
                              : 'font-medium text-[#0A0A0C] dark:text-[#F5F5F7] print:text-[#0A0A0C]'
                          }`}
                        >
                          {renderInline(cell, onNavigateArticle)}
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
              <ResilientImage
                src={safeSrc}
                alt={block.alt || 'Article figure'}
                variant="prose"
                fallbackLabel="Article figure"
                className="w-full h-auto max-h-[520px] object-cover rounded-[4px] border border-black/[0.12] dark:border-white/[0.16] bg-[#F4F4F6] dark:bg-[#0D1B33]"
              />
              {block.alt && (
                <figcaption className="mt-2.5 text-xs font-mono text-[#5C5E66] dark:text-[#8E9099]">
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
