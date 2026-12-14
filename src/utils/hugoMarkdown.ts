import { BenchmarkRow, Post, TocItem } from '../types/blog';

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}

export function formatDisplayDate(isoDate: string): string {
  const parsed = new Date(`${isoDate}T12:00:00Z`);
  if (Number.isNaN(parsed.getTime())) {
    return isoDate;
  }
  return parsed.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

export function formatShortDate(isoDate: string): string {
  const parsed = new Date(`${isoDate}T12:00:00Z`);
  if (Number.isNaN(parsed.getTime())) {
    return isoDate;
  }
  return parsed.toLocaleDateString('en-US', {
    month: 'short',
    day: '2-digit',
    timeZone: 'UTC',
  });
}

export function computeWordCount(markdown: string): number {
  const stripped = markdown
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/\{\{<[\s\S]*?>\}\}/g, ' ')
    .replace(/[#>*_`|\-[\]()]/g, ' ');
  const words = stripped.trim().split(/\s+/).filter(Boolean);
  return words.length;
}

export function computeReadingTimeMinutes(markdown: string): number {
  const words = computeWordCount(markdown);
  const codeBlocks = (markdown.match(/```[\s\S]*?```/g) || []).length;
  return Math.max(1, Math.ceil(words / 220 + codeBlocks * 0.6));
}

export function extractToc(markdown: string): TocItem[] {
  const lines = markdown.split('\n');
  const items: TocItem[] = [];
  let inCode = false;

  for (const line of lines) {
    if (line.trim().startsWith('```')) {
      inCode = !inCode;
      continue;
    }
    if (inCode) continue;

    const h2 = line.match(/^##\s+(.+)$/);
    if (h2) {
      const text = h2[1].trim();
      items.push({ id: slugify(text), text, level: 2 });
      continue;
    }

    const h3 = line.match(/^###\s+(.+)$/);
    if (h3) {
      const text = h3[1].trim();
      items.push({ id: slugify(text), text, level: 3 });
    }
  }

  return items;
}

export function generateTomlFrontmatter(post: Post): string {
  const tagsList = post.tags.map((t) => `"${t}"`).join(', ');
  const lines = [
    '+++',
    `title = "${post.title.replace(/"/g, '\\"')}"`,
    `slug = "${post.slug}"`,
    `date = ${post.date}T08:00:00Z`,
  ];
  if (post.lastmod) {
    lines.push(`lastmod = ${post.lastmod}T10:30:00Z`);
  }
  lines.push(`draft = ${Boolean(post.draft)}`);
  lines.push(`categories = ["${post.section}"]`);
  lines.push(`tags = [${tagsList}]`);
  if (post.series) {
    lines.push(`series = ["${post.series}"]`);
  }
  if (post.desk) {
    lines.push(`desk = "${post.desk.replace(/"/g, '\\"')}"`);
  }
  if (post.kind) {
    lines.push(`kind = "${post.kind.replace(/"/g, '\\"')}"`);
  }
  if (post.growthStage) {
    lines.push(`growthStage = "${post.growthStage}"`);
  }
  if (post.corePrinciple) {
    lines.push(`corePrinciple = "${post.corePrinciple.replace(/"/g, '\\"')}"`);
  }
  if (post.featured) {
    lines.push(`featured = "${post.featured}"`);
  }
  lines.push(`summary = "${post.summary.replace(/"/g, '\\"')}"`);
  if (post.revisions && post.revisions.length > 0) {
    lines.push('');
    for (const rev of post.revisions) {
      lines.push('[[params.revisions]]');
      lines.push(`  date = "${rev.date}"`);
      lines.push(`  note = "${rev.note.replace(/"/g, '\\"')}"`);
    }
  }
  if (post.specs && post.specs.length > 0) {
    lines.push('');
    for (const spec of post.specs) {
      lines.push('[[params.specs]]');
      lines.push(`  label = "${spec.label.replace(/"/g, '\\"')}"`);
      lines.push(`  value = "${spec.value.replace(/"/g, '\\"')}"`);
    }
  }
  if (post.coverImage) {
    const hugoImg = post.coverImage.startsWith('/src/assets/images/')
      ? post.coverImage.replace('/src/assets/images/', '/images/')
      : post.coverImage;
    lines.push('');
    lines.push('[params.cover]');
    lines.push(`  image = "${hugoImg.replace(/"/g, '\\"')}"`);
    if (post.coverAlt) {
      lines.push(`  alt = "${post.coverAlt.replace(/"/g, '\\"')}"`);
    }
    if (post.coverCaption) {
      lines.push(`  caption = "${post.coverCaption.replace(/"/g, '\\"')}"`);
    }
  }
  lines.push('+++');
  return lines.join('\n');
}

export function generateHugoBundleMarkdown(post: Post): string {
  return `${generateTomlFrontmatter(post)}\n\n${post.body.trim()}\n`;
}

export type MarkdownBlock =
  | { type: 'heading'; level: 2 | 3; id: string; text: string }
  | { type: 'paragraph'; text: string }
  | { type: 'code'; lang: string; filename?: string; code: string }
  | { type: 'callout'; kind: string; title?: string; body: string }
  | {
      type: 'benchmark';
      title: string;
      unit: string;
      direction: 'higher' | 'lower';
      rows: BenchmarkRow[];
    }
  | { type: 'quote'; text: string }
  | { type: 'list'; ordered: boolean; items: string[] }
  | { type: 'table'; headers: string[]; rows: string[][] }
  | { type: 'image'; alt: string; url: string };

export function parseHugoMarkdown(markdown: string): MarkdownBlock[] {
  const lines = markdown.split('\n');
  const blocks: MarkdownBlock[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      i++;
      continue;
    }

    // Fenced code block: ```lang filename=foo.go
    if (trimmed.startsWith('```')) {
      const header = trimmed.slice(3).trim();
      const parts = header.split(/\s+/);
      const lang = parts[0] || 'text';
      const filePart = parts.find((p) => p.startsWith('file='));
      const filename = filePart ? filePart.replace('file=', '') : undefined;
      const codeLines: string[] = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        codeLines.push(lines[i]);
        i++;
      }
      i++; // consume closing ```
      blocks.push({ type: 'code', lang, filename, code: codeLines.join('\n') });
      continue;
    }

    // Hugo shortcode benchmark chart: {{< benchmark title="..." unit="ms" direction="lower" >}} ... {{< /benchmark >}}
    const benchStart = trimmed.match(/^\{\{<\s*benchmark\b([^>]*)>\}\}$/i);
    if (benchStart) {
      const attrs = benchStart[1] || '';
      const titleMatch = attrs.match(/title="([^"]+)"/i);
      const unitMatch = attrs.match(/unit="([^"]+)"/i);
      const dirMatch = attrs.match(/direction="(higher|lower)"/i);
      const rows: BenchmarkRow[] = [];
      i++;
      while (i < lines.length && !lines[i].trim().match(/^\{\{<\s*\/benchmark\s*>\}\}$/i)) {
        const rawRow = lines[i].trim();
        if (rawRow) {
          const [labelPart, valuePart, notePart] = rawRow.split('|').map((s) => s.trim());
          const num = parseFloat((valuePart || '0').replace(/,/g, ''));
          if (labelPart && !Number.isNaN(num)) {
            rows.push({
              label: labelPart,
              value: num,
              note: notePart || undefined,
            });
          }
        }
        i++;
      }
      i++; // consume closing tag
      if (rows.length > 0) {
        blocks.push({
          type: 'benchmark',
          title: titleMatch ? titleMatch[1] : 'Benchmark Comparison',
          unit: unitMatch ? unitMatch[1] : '',
          direction: (dirMatch?.[1]?.toLowerCase() as 'higher' | 'lower') || 'higher',
          rows,
        });
      }
      continue;
    }

    // Hugo shortcode callout: {{< note title="..." >}} ... {{< /note >}}
    const shortcodeStart = trimmed.match(/^\{\{<\s*(note|tip|warning)(?:\s+title="([^"]+)")?\s*>\}\}$/i);
    if (shortcodeStart) {
      const kind = shortcodeStart[1].toLowerCase();
      const title = shortcodeStart[2];
      const innerLines: string[] = [];
      i++;
      while (i < lines.length && !lines[i].trim().match(/^\{\{<\s*\/(note|tip|warning)\s*>\}\}$/i)) {
        innerLines.push(lines[i]);
        i++;
      }
      i++; // consume closing tag
      blocks.push({
        type: 'callout',
        kind,
        title,
        body: innerLines.join(' ').trim(),
      });
      continue;
    }

    // Headings
    const h2 = trimmed.match(/^##\s+(.+)$/);
    if (h2) {
      const text = h2[1].trim();
      blocks.push({ type: 'heading', level: 2, id: slugify(text), text });
      i++;
      continue;
    }
    const h3 = trimmed.match(/^###\s+(.+)$/);
    if (h3) {
      const text = h3[1].trim();
      blocks.push({ type: 'heading', level: 3, id: slugify(text), text });
      i++;
      continue;
    }

    // Standalone Markdown image: ![alt](url)
    const imgMatch = trimmed.match(/^!\[([^\]]*)\]\(([^)]+)\)$/);
    if (imgMatch) {
      blocks.push({
        type: 'image',
        alt: imgMatch[1].trim(),
        url: imgMatch[2].trim(),
      });
      i++;
      continue;
    }

    // Markdown table
    if (trimmed.startsWith('|') && i + 1 < lines.length && lines[i + 1].trim().match(/^\|[\s\-:|]+\|$/)) {
      const parseRow = (rowLine: string) =>
        rowLine
          .trim()
          .replace(/^\|/, '')
          .replace(/\|$/, '')
          .split('|')
          .map((cell) => cell.trim());

      const headers = parseRow(trimmed);
      i += 2; // skip header and separator
      const rows: string[][] = [];
      while (i < lines.length && lines[i].trim().startsWith('|')) {
        rows.push(parseRow(lines[i]));
        i++;
      }
      blocks.push({ type: 'table', headers, rows });
      continue;
    }

    // Blockquote
    if (trimmed.startsWith('>')) {
      const quoteLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith('>')) {
        quoteLines.push(lines[i].trim().replace(/^>\s?/, ''));
        i++;
      }
      blocks.push({ type: 'quote', text: quoteLines.join(' ') });
      continue;
    }

    // Unordered or ordered list
    if (trimmed.match(/^[-*]\s+/) || trimmed.match(/^\d+\.\s+/)) {
      const ordered = Boolean(trimmed.match(/^\d+\.\s+/));
      const items: string[] = [];
      while (
        i < lines.length &&
        (ordered ? lines[i].trim().match(/^\d+\.\s+/) : lines[i].trim().match(/^[-*]\s+/))
      ) {
        items.push(lines[i].trim().replace(/^([-*]|\d+\.)\s+/, ''));
        i++;
      }
      blocks.push({ type: 'list', ordered, items });
      continue;
    }

    // Paragraph (accumulate contiguous non-special lines)
    const paraLines: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() !== '' &&
      !lines[i].trim().startsWith('```') &&
      !lines[i].trim().startsWith('##') &&
      !lines[i].trim().startsWith('>') &&
      !lines[i].trim().startsWith('|') &&
      !lines[i].trim().startsWith('{{<') &&
      !lines[i].trim().match(/^!\[[^\]]*\]\([^)]+\)$/) &&
      !lines[i].trim().match(/^[-*]\s+/) &&
      !lines[i].trim().match(/^\d+\.\s+/)
    ) {
      paraLines.push(lines[i].trim());
      i++;
    }
    if (paraLines.length > 0) {
      blocks.push({ type: 'paragraph', text: paraLines.join(' ') });
    }
  }

  return blocks;
}
