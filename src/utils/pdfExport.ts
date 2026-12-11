import { jsPDF } from 'jspdf';
import { Post } from '../types/blog';
import {
  computeReadingTimeMinutes,
  formatDisplayDate,
  parseHugoMarkdown,
} from './hugoMarkdown';

function stripInlineFormatting(text: string): string {
  return text
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '$1 ($2)')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1');
}

export function downloadArticlePdf(post: Post): void {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'pt',
    format: 'letter',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginX = 56;
  const maxWidth = pageWidth - marginX * 2;
  const bottomLimit = pageHeight - 58;
  let y = 54;

  const ensureSpace = (needed: number) => {
    if (y + needed > bottomLimit) {
      doc.addPage();
      y = 54;
    }
  };

  // Top spectrum accent line
  doc.setFillColor(217, 30, 78);
  doc.rect(marginX, 34, maxWidth * 0.34, 2.5, 'F');
  doc.setFillColor(79, 70, 229);
  doc.rect(marginX + maxWidth * 0.34, 34, maxWidth * 0.33, 2.5, 'F');
  doc.setFillColor(14, 116, 144);
  doc.rect(marginX + maxWidth * 0.67, 34, maxWidth * 0.33, 2.5, 'F');

  // Masthead metadata
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(217, 30, 78);
  const readMins = computeReadingTimeMinutes(post.body);
  const headerLine = `${post.section.toUpperCase()}  /  ${formatDisplayDate(post.date)}  /  ${readMins} MIN READ`;
  doc.text(headerLine, marginX, y);
  y += 22;

  // Title
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(20);
  doc.setTextColor(24, 26, 32);
  const titleLines = doc.splitTextToSize(post.title, maxWidth) as string[];
  for (const line of titleLines) {
    ensureSpace(26);
    doc.text(line, marginX, y);
    y += 24;
  }
  y += 4;

  // Summary deck
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11);
  doc.setTextColor(73, 77, 88);
  const summaryLines = doc.splitTextToSize(post.summary, maxWidth) as string[];
  for (const line of summaryLines) {
    ensureSpace(16);
    doc.text(line, marginX, y);
    y += 15.5;
  }
  y += 6;

  // Attribution bar
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(97, 101, 114);
  doc.text(
    `Published by techjournal${post.desk ? ` · ${post.desk}` : ''}`,
    marginX,
    y
  );
  y += 14;
  doc.setDrawColor(215, 218, 224);
  doc.setLineWidth(0.75);
  doc.line(marginX, y, pageWidth - marginX, y);
  y += 22;

  // Body blocks
  const blocks = parseHugoMarkdown(post.body);

  for (const block of blocks) {
    switch (block.type) {
      case 'heading': {
        ensureSpace(block.level === 2 ? 32 : 24);
        y += 8;
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(block.level === 2 ? 14 : 11.5);
        doc.setTextColor(24, 26, 32);
        const hLines = doc.splitTextToSize(stripInlineFormatting(block.text), maxWidth) as string[];
        for (const hl of hLines) {
          ensureSpace(20);
          doc.text(hl, marginX, y);
          y += block.level === 2 ? 18 : 15;
        }
        y += 4;
        break;
      }

      case 'paragraph': {
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(10.5);
        doc.setTextColor(34, 37, 44);
        const pLines = doc.splitTextToSize(stripInlineFormatting(block.text), maxWidth) as string[];
        for (const pl of pLines) {
          ensureSpace(15);
          doc.text(pl, marginX, y);
          y += 15;
        }
        y += 8;
        break;
      }

      case 'list': {
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(10.5);
        doc.setTextColor(34, 37, 44);
        block.items.forEach((item, idx) => {
          const prefix = block.ordered ? `${idx + 1}. ` : '• ';
          const itemLines = doc.splitTextToSize(
            prefix + stripInlineFormatting(item),
            maxWidth - 14
          ) as string[];
          for (const il of itemLines) {
            ensureSpace(15);
            doc.text(il, marginX + 10, y);
            y += 14.5;
          }
          y += 3;
        });
        y += 6;
        break;
      }

      case 'quote': {
        const qLines = doc.splitTextToSize(
          `“${stripInlineFormatting(block.text)}”`,
          maxWidth - 20
        ) as string[];
        ensureSpace(qLines.length * 15 + 12);
        doc.setDrawColor(217, 30, 78);
        doc.setLineWidth(2);
        doc.line(marginX + 4, y - 9, marginX + 4, y + qLines.length * 14 - 4);
        doc.setFont('helvetica', 'italic');
        doc.setFontSize(10.5);
        doc.setTextColor(55, 60, 72);
        for (const ql of qLines) {
          doc.text(ql, marginX + 16, y);
          y += 14.5;
        }
        y += 10;
        break;
      }

      case 'code': {
        const rawLines = block.code.split('\n');
        const wrappedCode: string[] = [];
        doc.setFont('courier', 'normal');
        doc.setFontSize(8.5);
        for (const rl of rawLines) {
          const parts = doc.splitTextToSize(rl || ' ', maxWidth - 24) as string[];
          wrappedCode.push(...parts);
        }
        const boxHeight = wrappedCode.length * 11.5 + 26;
        ensureSpace(Math.min(boxHeight, 120));
        if (block.filename) {
          doc.setFont('courier', 'bold');
          doc.setFontSize(8.5);
          doc.setTextColor(79, 70, 229);
          doc.text(block.filename, marginX + 8, y);
          y += 12;
        }
        doc.setFont('courier', 'normal');
        doc.setFontSize(8.5);
        for (const cl of wrappedCode) {
          ensureSpace(13);
          doc.setFillColor(244, 244, 242);
          doc.rect(marginX, y - 9, maxWidth, 12.5, 'F');
          doc.setTextColor(32, 35, 42);
          doc.text(cl, marginX + 10, y);
          y += 12;
        }
        y += 10;
        break;
      }

      case 'table': {
        ensureSpace(44);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(9);
        doc.setTextColor(24, 26, 32);
        const colW = maxWidth / Math.max(1, block.headers.length);
        block.headers.forEach((h, ci) => {
          const cell = (doc.splitTextToSize(stripInlineFormatting(h), colW - 8) as string[])[0] || '';
          doc.text(cell, marginX + ci * colW + 4, y);
        });
        y += 8;
        doc.setDrawColor(190, 194, 202);
        doc.setLineWidth(0.75);
        doc.line(marginX, y, pageWidth - marginX, y);
        y += 13;

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(9);
        doc.setTextColor(45, 49, 58);
        for (const row of block.rows) {
          ensureSpace(16);
          row.forEach((cellVal, ci) => {
            const cell =
              (doc.splitTextToSize(stripInlineFormatting(cellVal), colW - 8) as string[])[0] || '';
            doc.text(cell, marginX + ci * colW + 4, y);
          });
          y += 14;
        }
        y += 10;
        break;
      }

      case 'benchmark': {
        ensureSpace(36 + block.rows.length * 16);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(10);
        doc.setTextColor(24, 26, 32);
        doc.text(`${block.title} (${block.unit})`, marginX, y);
        y += 14;
        doc.setFont('courier', 'normal');
        doc.setFontSize(9);
        for (const row of block.rows) {
          ensureSpace(16);
          doc.setTextColor(34, 37, 44);
          doc.text(`${row.label}: ${row.value} ${block.unit}${row.note ? ` — ${row.note}` : ''}`, marginX + 10, y);
          y += 14;
        }
        y += 10;
        break;
      }

      case 'callout': {
        const cLines = doc.splitTextToSize(stripInlineFormatting(block.body), maxWidth - 22) as string[];
        ensureSpace(cLines.length * 14 + 26);
        doc.setDrawColor(13, 138, 95);
        doc.setLineWidth(2);
        doc.line(marginX + 2, y - 8, marginX + 2, y + cLines.length * 14 + 8);
        if (block.title) {
          doc.setFont('helvetica', 'bold');
          doc.setFontSize(10);
          doc.setTextColor(13, 138, 95);
          doc.text(block.title, marginX + 12, y);
          y += 14;
        }
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(9.5);
        doc.setTextColor(45, 49, 58);
        for (const cl of cLines) {
          doc.text(cl, marginX + 12, y);
          y += 14;
        }
        y += 10;
        break;
      }

      default:
        break;
    }
  }

  if (post.pullQuote) {
    const pqLines = doc.splitTextToSize(`“${post.pullQuote}”`, maxWidth - 16) as string[];
    ensureSpace(pqLines.length * 16 + 24);
    y += 8;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(24, 26, 32);
    for (const line of pqLines) {
      doc.text(line, marginX + 8, y);
      y += 16;
    }
    y += 10;
  }

  if (post.specs && post.specs.length > 0) {
    ensureSpace(32 + post.specs.length * 16);
    y += 8;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(24, 26, 32);
    doc.text('TESTED CONFIGURATION & VERIFICATION MATRIX', marginX, y);
    y += 16;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    for (const s of post.specs) {
      ensureSpace(15);
      doc.setTextColor(97, 101, 114);
      doc.text(`${s.label}:`, marginX, y);
      doc.setTextColor(24, 26, 32);
      doc.text(s.value, marginX + 130, y);
      y += 14.5;
    }
  }

  if (post.footnotes && post.footnotes.length > 0) {
    ensureSpace(24 + post.footnotes.length * 14);
    y += 14;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(97, 101, 114);
    for (const fn of post.footnotes) {
      const fLines = doc.splitTextToSize(`[${fn.number}] ${fn.text}`, maxWidth) as string[];
      for (const fl of fLines) {
        ensureSpace(12);
        doc.text(fl, marginX, y);
        y += 12;
      }
    }
  }

  // Page numbers & network footer
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(125, 133, 150);
    doc.text(
      'techjournal · Independent Technical Field Guide',
      marginX,
      pageHeight - 28
    );
    doc.text(`Page ${p} of ${totalPages}`, pageWidth - marginX, pageHeight - 28, {
      align: 'right',
    });
  }

  doc.save(`${post.slug}.pdf`);
}
