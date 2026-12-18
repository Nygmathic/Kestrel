import { jsPDF } from 'jspdf';
import { AUTHOR_PROFILE } from '../data/posts';
import { Post } from '../types/blog';
import { getLastTendedDate } from './gardenGraph';
import {
  computeReadingTimeMinutes,
  formatDisplayDate,
  parseHugoMarkdown,
} from './hugoMarkdown';
import { resolveMediaFallback } from './mediaAssets';

interface LoadedImage {
  dataUrl: string;
  width: number;
  height: number;
}

interface InlineRun {
  text: string;
  style: 'normal' | 'bold' | 'italic' | 'code' | 'link';
}

interface WordToken {
  text: string;
  style: InlineRun['style'];
  isSpace: boolean;
}

function sanitizePdfText(text: string): string {
  return String(text || '')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\u2014/g, ' -- ')
    .replace(/\u2013/g, '-')
    .replace(/\u2192/g, '->')
    .replace(/\u2190/g, '<-')
    .replace(/\u2026/g, '...')
    .replace(/\u00B7/g, ' | ')
    .replace(/\u2022/g, '-')
    .replace(/[^\x20-\x7E]/g, ' ');
}

function parseInlineRuns(raw: string): InlineRun[] {
  const runs: InlineRun[] = [];
  const pattern = /(`[^`]+`|\*\*[^*]+\*\*|\*[^*]+\*|!\[[^\]]*\]\([^)]+\)|\[[^\]]+\]\([^)]+\))/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = pattern.exec(raw)) !== null) {
    if (match.index > lastIndex) {
      runs.push({ text: sanitizePdfText(raw.slice(lastIndex, match.index)), style: 'normal' });
    }
    const token = match[0];
    if (token.startsWith('`') && token.endsWith('`')) {
      runs.push({ text: sanitizePdfText(token.slice(1, -1)), style: 'code' });
    } else if (token.startsWith('**') && token.endsWith('**')) {
      runs.push({ text: sanitizePdfText(token.slice(2, -2)), style: 'bold' });
    } else if (token.startsWith('*') && token.endsWith('*')) {
      runs.push({ text: sanitizePdfText(token.slice(1, -1)), style: 'italic' });
    } else if (token.startsWith('![')) {
      const img = token.match(/^!\[([^\]]*)\]/);
      if (img && img[1]) {
        runs.push({ text: sanitizePdfText(img[1]), style: 'italic' });
      }
    } else if (token.startsWith('[')) {
      const lnk = token.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
      if (lnk) {
        runs.push({ text: sanitizePdfText(lnk[1]), style: 'link' });
      } else {
        runs.push({ text: sanitizePdfText(token), style: 'normal' });
      }
    }
    lastIndex = pattern.lastIndex;
  }

  if (lastIndex < raw.length) {
    runs.push({ text: sanitizePdfText(raw.slice(lastIndex)), style: 'normal' });
  }

  return runs;
}

function loadCoverImage(src?: string): Promise<LoadedImage | null> {
  const resolvedSrc = resolveMediaFallback(src);
  if (!resolvedSrc) return Promise.resolve(null);
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    const timer = window.setTimeout(() => resolve(null), 2500);

    img.onload = () => {
      window.clearTimeout(timer);
      try {
        const w = img.naturalWidth || 1280;
        const h = img.naturalHeight || 720;
        const maxW = 1400;
        const scale = w > maxW ? maxW / w : 1;
        const cw = Math.max(1, Math.round(w * scale));
        const ch = Math.max(1, Math.round(h * scale));
        const canvas = document.createElement('canvas');
        canvas.width = cw;
        canvas.height = ch;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(null);
          return;
        }
        ctx.drawImage(img, 0, 0, cw, ch);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.9);
        resolve({ dataUrl, width: cw, height: ch });
      } catch {
        resolve(null);
      }
    };

    img.onerror = () => {
      window.clearTimeout(timer);
      resolve(null);
    };

    img.src = resolvedSrc;
  });
}

export interface PdfExportOptions {
  autoPrint?: boolean;
}

export async function downloadArticlePdf(
  post: Post,
  options: PdfExportOptions = {}
): Promise<void> {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'pt',
    format: 'letter',
  });

  const pageWidth = doc.internal.pageSize.getWidth(); // 612
  const pageHeight = doc.internal.pageSize.getHeight(); // 792
  const marginX = 54;
  const maxWidth = pageWidth - marginX * 2; // 504
  const topY = 64;
  const bottomLimit = pageHeight - 62;
  let y = 52;

  const ensureSpace = (needed: number) => {
    if (y + needed > bottomLimit) {
      doc.addPage();
      y = topY;
    }
  };

  const applyInlineStyle = (style: InlineRun['style'], fontSize: number, baseColor: [number, number, number]) => {
    if (style === 'bold') {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(fontSize);
      doc.setTextColor(29, 29, 31);
    } else if (style === 'italic') {
      doc.setFont('helvetica', 'italic');
      doc.setFontSize(fontSize);
      doc.setTextColor(baseColor[0], baseColor[1], baseColor[2]);
    } else if (style === 'code') {
      doc.setFont('courier', 'normal');
      doc.setFontSize(Math.max(8, fontSize - 1));
      doc.setTextColor(0, 92, 190);
    } else if (style === 'link') {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(fontSize);
      doc.setTextColor(0, 113, 227);
    } else {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(fontSize);
      doc.setTextColor(baseColor[0], baseColor[1], baseColor[2]);
    }
  };

  const renderRichText = (
    raw: string,
    x: number,
    availWidth: number,
    fontSize: number,
    leading: number,
    baseColor: [number, number, number] = [58, 60, 66]
  ) => {
    const runs = parseInlineRuns(raw);
    const words: WordToken[] = [];
    for (const run of runs) {
      const pieces = run.text.split(/(\s+)/);
      for (const piece of pieces) {
        if (!piece) continue;
        words.push({
          text: piece,
          style: run.style,
          isSpace: /^\s+$/.test(piece),
        });
      }
    }

    const lines: WordToken[][] = [];
    let currentLine: WordToken[] = [];
    let currentWidth = 0;

    for (const tok of words) {
      if (tok.isSpace && currentLine.length === 0) continue;
      applyInlineStyle(tok.style, fontSize, baseColor);
      const w = doc.getTextWidth(tok.text);

      if (currentLine.length > 0 && !tok.isSpace && currentWidth + w > availWidth) {
        while (currentLine.length > 0 && currentLine[currentLine.length - 1].isSpace) {
          currentLine.pop();
        }
        lines.push(currentLine);
        currentLine = [tok];
        currentWidth = w;
      } else {
        currentLine.push(tok);
        currentWidth += w;
      }
    }
    if (currentLine.length > 0) {
      while (currentLine.length > 0 && currentLine[currentLine.length - 1].isSpace) {
        currentLine.pop();
      }
      if (currentLine.length > 0) lines.push(currentLine);
    }

    for (const line of lines) {
      ensureSpace(leading + 2);
      let cursorX = x;
      for (const tok of line) {
        applyInlineStyle(tok.style, fontSize, baseColor);
        const tw = doc.getTextWidth(tok.text);
        if (tok.style === 'code' && !tok.isSpace) {
          doc.setFillColor(242, 242, 246);
          doc.roundedRect(cursorX - 1.5, y - fontSize * 0.78, tw + 3, fontSize * 1.05, 2, 2, 'F');
        }
        doc.text(tok.text, cursorX, y);
        if (tok.style === 'link' && !tok.isSpace) {
          doc.setDrawColor(0, 113, 227);
          doc.setLineWidth(0.5);
          doc.line(cursorX, y + 1.5, cursorX + tw, y + 1.5);
        }
        cursorX += tw;
      }
      y += leading;
    }
  };

  // --- PAGE 1 PUBLICATION MASTHEAD ---
  const readMins = computeReadingTimeMinutes(post.body);
  const lastUpdated = getLastTendedDate(post);
  doc.setFillColor(0, 82, 255);
  doc.rect(marginX, 34, 48, 2.5, 'F');
  doc.setDrawColor(214, 214, 220);
  doc.setLineWidth(0.75);
  doc.line(marginX + 52, 35.2, pageWidth - marginX, 35.2);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(10, 10, 12);
  doc.text('TECHJOURNAL', marginX, y);
  const brandW = doc.getTextWidth('TECHJOURNAL');
  doc.setTextColor(0, 82, 255);
  doc.text(' /', marginX + brandW, y);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(92, 94, 102);
  const rightMeta = sanitizePdfText(
    `UPDATED ${formatDisplayDate(lastUpdated)}   |   ${readMins} MIN READ`
  );
  doc.text(rightMeta, pageWidth - marginX, y, { align: 'right' });
  y += 22;

  // Section + Desk Kicker
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(0, 82, 255);
  const kicker = sanitizePdfText(
    post.desk
      ? `${post.section.toUpperCase()}  --  ${post.desk.toUpperCase()}`
      : post.section.toUpperCase()
  );
  doc.text(kicker, marginX, y);
  y += 22;

  // Title
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(21);
  doc.setTextColor(29, 29, 31);
  const titleLines = doc.splitTextToSize(sanitizePdfText(post.title), maxWidth) as string[];
  for (const line of titleLines) {
    ensureSpace(28);
    doc.text(line, marginX, y);
    y += 26;
  }
  y += 4;

  // Summary Deck
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11);
  doc.setTextColor(66, 66, 69);
  const summaryLines = doc.splitTextToSize(sanitizePdfText(post.summary), maxWidth) as string[];
  for (const line of summaryLines) {
    ensureSpace(17);
    doc.text(line, marginX, y);
    y += 16.5;
  }
  y += 10;

  // Author & Series attribution bar
  doc.setDrawColor(225, 225, 230);
  doc.setLineWidth(0.6);
  doc.line(marginX, y, pageWidth - marginX, y);
  y += 14;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(29, 29, 31);
  const authorStr = sanitizePdfText(AUTHOR_PROFILE.name);
  doc.text(authorStr, marginX, y);
  if (post.series) {
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(110, 110, 115);
    doc.text(sanitizePdfText(`Track: ${post.series}`), pageWidth - marginX, y, { align: 'right' });
  }
  y += 10;
  doc.setDrawColor(225, 225, 230);
  doc.line(marginX, y, pageWidth - marginX, y);
  y += 18;

  if (post.corePrinciple) {
    const cpLines = doc.splitTextToSize(sanitizePdfText(post.corePrinciple), maxWidth - 28) as string[];
    const cpH = 30 + cpLines.length * 14;
    ensureSpace(cpH + 10);
    doc.setFillColor(244, 244, 246);
    doc.setDrawColor(214, 214, 220);
    doc.setLineWidth(0.6);
    doc.rect(marginX, y, maxWidth, cpH, 'FD');
    doc.setFont('courier', 'bold');
    doc.setFontSize(7.8);
    doc.setTextColor(0, 82, 255);
    doc.text('ARCHITECTURAL PRINCIPLE', marginX + 14, y + 16);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(10, 10, 12);
    let cy = y + 31;
    for (const cpl of cpLines) {
      doc.text(cpl, marginX + 14, cy);
      cy += 14;
    }
    y += cpH + 16;
  }

  // Embedded Editorial Cover Photograph
  const coverImg = await loadCoverImage(post.coverImage);
  if (coverImg) {
    const targetH = Math.min(240, Math.round((maxWidth * coverImg.height) / coverImg.width));
    ensureSpace(targetH + (post.coverCaption ? 28 : 16));
    doc.addImage(coverImg.dataUrl, 'JPEG', marginX, y, maxWidth, targetH, undefined, 'MEDIUM');
    doc.setDrawColor(228, 228, 232);
    doc.setLineWidth(0.5);
    doc.rect(marginX, y, maxWidth, targetH);
    y += targetH + 12;

    if (post.coverCaption) {
      doc.setFont('helvetica', 'italic');
      doc.setFontSize(8.5);
      doc.setTextColor(110, 110, 115);
      const capLines = doc.splitTextToSize(sanitizePdfText(post.coverCaption), maxWidth) as string[];
      for (const cl of capLines) {
        ensureSpace(12);
        doc.text(cl, marginX, y);
        y += 11.5;
      }
      y += 8;
    } else {
      y += 6;
    }
  }

  // --- BODY BLOCKS ---
  const blocks = parseHugoMarkdown(post.body);
  let h2Counter = 0;

  for (const block of blocks) {
    switch (block.type) {
      case 'heading': {
        if (block.level === 2) {
          h2Counter += 1;
          ensureSpace(58);
          y += 10;
          const numStr = String(h2Counter).padStart(2, '0');
          doc.setFont('courier', 'bold');
          doc.setFontSize(9);
          doc.setTextColor(0, 113, 227);
          doc.text(numStr, marginX, y);

          doc.setFont('helvetica', 'bold');
          doc.setFontSize(13.5);
          doc.setTextColor(29, 29, 31);
          const hLines = doc.splitTextToSize(sanitizePdfText(block.text), maxWidth - 24) as string[];
          for (let i = 0; i < hLines.length; i++) {
            doc.text(hLines[i], marginX + 22, y);
            y += 18;
          }
          doc.setDrawColor(225, 225, 230);
          doc.setLineWidth(0.6);
          doc.line(marginX, y - 11, pageWidth - marginX, y - 11);
          y += 2;
        } else {
          ensureSpace(36);
          y += 6;
          doc.setFont('helvetica', 'bold');
          doc.setFontSize(11.5);
          doc.setTextColor(29, 29, 31);
          const hLines = doc.splitTextToSize(sanitizePdfText(block.text), maxWidth) as string[];
          for (const hl of hLines) {
            doc.text(hl, marginX, y);
            y += 15.5;
          }
          y += 3;
        }
        break;
      }

      case 'paragraph': {
        renderRichText(block.text, marginX, maxWidth, 10.25, 15.6, [58, 60, 66]);
        y += 8;
        break;
      }

      case 'list': {
        const renderPdfList = (list: typeof block, depth: number) => {
          const startNum = list.ordered && list.start && list.start > 0 ? list.start : 1;
          const indentOffset = depth * 18;
          list.items.forEach((item, idx) => {
            ensureSpace(18);
            if (list.ordered) {
              doc.setFont('courier', 'bold');
              doc.setFontSize(9.5);
              doc.setTextColor(0, 113, 227);
              doc.text(`${startNum + idx}.`, marginX + 4 + indentOffset, y);
            } else {
              doc.setFillColor(0, 113, 227);
              if (depth === 0) {
                doc.circle(marginX + 7 + indentOffset, y - 3.2, 1.7, 'F');
              } else {
                doc.circle(marginX + 7 + indentOffset, y - 3.2, 1.5, 'S');
              }
            }
            renderRichText(
              item.text,
              marginX + 20 + indentOffset,
              maxWidth - 20 - indentOffset,
              10,
              15,
              [58, 60, 66]
            );
            y += 3.5;
            if (item.children && item.children.length > 0) {
              item.children.forEach((child) => renderPdfList(child, depth + 1));
            }
          });
        };
        renderPdfList(block, 0);
        y += 6;
        break;
      }

      case 'quote': {
        const qText = `"${sanitizePdfText(block.text)}"`;
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(11);
        const qLines = doc.splitTextToSize(qText, maxWidth - 28) as string[];
        const boxH = qLines.length * 16 + 22;
        ensureSpace(boxH + 10);

        doc.setFillColor(247, 248, 250);
        doc.roundedRect(marginX, y - 6, maxWidth, boxH, 6, 6, 'F');
        doc.setFillColor(0, 113, 227);
        doc.rect(marginX, y - 6, 3, boxH, 'F');

        y += 11;
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(11);
        doc.setTextColor(29, 29, 31);
        for (const ql of qLines) {
          doc.text(ql, marginX + 16, y);
          y += 16;
        }
        y += 12;
        break;
      }

      case 'code': {
        const rawLines = block.code.split('\n');
        const wrappedCode: string[] = [];
        doc.setFont('courier', 'normal');
        doc.setFontSize(8.3);
        for (const rl of rawLines) {
          const cleanLine = sanitizePdfText(rl) || ' ';
          const parts = doc.splitTextToSize(cleanLine, maxWidth - 28) as string[];
          wrappedCode.push(...(parts.length ? parts : [' ']));
        }

        const headerLabel = sanitizePdfText(
          block.filename ? `${block.lang.toUpperCase()}  /  ${block.filename}` : block.lang.toUpperCase()
        );

        let idx = 0;
        let isFirstChunk = true;
        while (idx < wrappedCode.length) {
          const availHeight = bottomLimit - y;
          const headerH = 22;
          const minNeeded = headerH + 28;
          if (availHeight < minNeeded) {
            doc.addPage();
            y = topY;
          }
          const remainingLines = Math.max(1, Math.floor((bottomLimit - y - headerH - 12) / 11.5));
          const chunk = wrappedCode.slice(idx, idx + remainingLines);
          const cardH = headerH + chunk.length * 11.5 + 12;

          // Card surface + header bar
          doc.setFillColor(245, 245, 247);
          doc.roundedRect(marginX, y, maxWidth, cardH, 6, 6, 'F');
          doc.setFillColor(235, 236, 240);
          doc.roundedRect(marginX, y, maxWidth, headerH, 6, 6, 'F');
          doc.rect(marginX, y + headerH - 6, maxWidth, 6, 'F');

          doc.setFont('courier', 'bold');
          doc.setFontSize(8);
          doc.setTextColor(0, 92, 190);
          doc.text(isFirstChunk ? headerLabel : `${headerLabel} (continued)`, marginX + 12, y + 14);

          let lineY = y + headerH + 14;
          doc.setFont('courier', 'normal');
          doc.setFontSize(8.3);
          doc.setTextColor(29, 29, 31);
          for (const cl of chunk) {
            doc.text(cl, marginX + 12, lineY);
            lineY += 11.5;
          }

          y += cardH + 10;
          idx += chunk.length;
          isFirstChunk = false;
        }
        y += 4;
        break;
      }

      case 'table': {
        const colCount = Math.max(1, block.headers.length);
        const colW = maxWidth / colCount;

        // Draw table header
        ensureSpace(52);
        doc.setFillColor(239, 240, 244);
        doc.roundedRect(marginX, y, maxWidth, 24, 5, 5, 'F');
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(8.5);
        doc.setTextColor(29, 29, 31);
        block.headers.forEach((h, ci) => {
          const cell = (doc.splitTextToSize(sanitizePdfText(h), colW - 12) as string[])[0] || '';
          doc.text(cell, marginX + ci * colW + 8, y + 15.5);
        });
        y += 26;

        for (let rIdx = 0; rIdx < block.rows.length; rIdx++) {
          const row = block.rows[rIdx];
          const cellLines = row.map((val, ci) => {
            doc.setFont(ci > 0 ? 'courier' : 'helvetica', ci > 0 ? 'normal' : 'bold');
            doc.setFontSize(8.5);
            return doc.splitTextToSize(sanitizePdfText(val), colW - 12) as string[];
          });
          const maxRowLines = Math.max(1, ...cellLines.map((l) => l.length));
          const rowH = maxRowLines * 12.5 + 10;
          ensureSpace(rowH + 4);

          if (rIdx % 2 === 1) {
            doc.setFillColor(248, 248, 250);
            doc.rect(marginX, y, maxWidth, rowH, 'F');
          }

          row.forEach((_, ci) => {
            doc.setFont(ci > 0 ? 'courier' : 'helvetica', ci > 0 ? 'normal' : 'bold');
            doc.setFontSize(8.5);
            doc.setTextColor(ci > 0 ? 66 : 29, ci > 0 ? 66 : 29, ci > 0 ? 69 : 31);
            const lines = cellLines[ci] || [];
            for (let li = 0; li < lines.length; li++) {
              doc.text(lines[li], marginX + ci * colW + 8, y + 13 + li * 12);
            }
          });

          doc.setDrawColor(229, 229, 234);
          doc.setLineWidth(0.5);
          doc.line(marginX, y + rowH, pageWidth - marginX, y + rowH);
          y += rowH;
        }
        y += 14;
        break;
      }

      case 'benchmark': {
        const values = block.rows.map((r) => r.value);
        const maxVal = Math.max(...values, 1);
        const bestVal = block.direction === 'lower' ? Math.min(...values) : Math.max(...values);

        const rowHeights = block.rows.map((r) => (r.note ? 44 : 32));
        const totalH = 44 + rowHeights.reduce((a, b) => a + b, 0) + 10;
        ensureSpace(totalH + 10);

        doc.setFillColor(245, 245, 247);
        doc.roundedRect(marginX, y, maxWidth, totalH, 8, 8, 'F');

        // Header
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(10.5);
        doc.setTextColor(29, 29, 31);
        doc.text(sanitizePdfText(block.title), marginX + 16, y + 20);

        doc.setFont('courier', 'normal');
        doc.setFontSize(8);
        doc.setTextColor(110, 110, 115);
        doc.text(
          block.direction === 'lower' ? 'LOWER IS BETTER' : 'HIGHER IS BETTER',
          pageWidth - marginX - 16,
          y + 20,
          { align: 'right' }
        );

        doc.setDrawColor(225, 225, 230);
        doc.setLineWidth(0.5);
        doc.line(marginX + 16, y + 29, pageWidth - marginX - 16, y + 29);

        let ry = y + 46;
        const barW = maxWidth - 32;

        for (let i = 0; i < block.rows.length; i++) {
          const row = block.rows[i];
          const isBest = row.value === bestVal;
          const pct = Math.max(0.06, Math.min(1, row.value / maxVal));

          doc.setFont('helvetica', isBest ? 'bold' : 'normal');
          doc.setFontSize(9);
          doc.setTextColor(isBest ? 29 : 66, isBest ? 29 : 66, isBest ? 31 : 69);
          doc.text(sanitizePdfText(row.label), marginX + 16, ry);

          doc.setFont('courier', isBest ? 'bold' : 'normal');
          doc.setFontSize(9);
          if (isBest) {
            doc.setTextColor(0, 113, 227);
          } else {
            doc.setTextColor(110, 110, 115);
          }
          doc.text(
            sanitizePdfText(`${row.value} ${block.unit}`),
            pageWidth - marginX - 16,
            ry,
            { align: 'right' }
          );

          // Bar track + fill
          doc.setFillColor(226, 226, 232);
          doc.roundedRect(marginX + 16, ry + 5, barW, 6, 3, 3, 'F');
          if (isBest) {
            doc.setFillColor(0, 113, 227);
          } else {
            doc.setFillColor(168, 168, 176);
          }
          doc.roundedRect(marginX + 16, ry + 5, barW * pct, 6, 3, 3, 'F');

          if (row.note) {
            doc.setFont('helvetica', 'normal');
            doc.setFontSize(7.8);
            doc.setTextColor(110, 110, 115);
            doc.text(sanitizePdfText(row.note), marginX + 16, ry + 21);
          }
          ry += rowHeights[i];
        }

        y += totalH + 14;
        break;
      }

      case 'callout': {
        const cleanBody = sanitizePdfText(block.body);
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(9.5);
        const cLines = doc.splitTextToSize(cleanBody, maxWidth - 32) as string[];
        const label = sanitizePdfText(
          block.title ||
            (block.kind === 'warning'
              ? 'OPERATIONAL NOTE'
              : block.kind === 'tip'
                ? 'ARCHITECTURE NOTE'
                : 'FIELD NOTE')
        ).toUpperCase();
        const cardH = 34 + cLines.length * 14;
        ensureSpace(cardH + 10);

        doc.setFillColor(245, 245, 247);
        doc.roundedRect(marginX, y, maxWidth, cardH, 6, 6, 'F');

        if (block.kind === 'warning') {
          doc.setFillColor(180, 83, 9);
          doc.setTextColor(180, 83, 9);
        } else if (block.kind === 'tip') {
          doc.setFillColor(11, 110, 79);
          doc.setTextColor(11, 110, 79);
        } else {
          doc.setFillColor(0, 113, 227);
          doc.setTextColor(0, 113, 227);
        }
        doc.rect(marginX, y, 3, cardH, 'F');

        doc.setFont('courier', 'bold');
        doc.setFontSize(8);
        doc.text(label, marginX + 16, y + 17);

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(9.5);
        doc.setTextColor(58, 60, 66);
        let cy = y + 33;
        for (const cl of cLines) {
          doc.text(cl, marginX + 16, cy);
          cy += 14;
        }
        y += cardH + 14;
        break;
      }

      default:
        break;
    }
  }

  // Pull quote at end if configured
  if (post.pullQuote) {
    const pqLines = doc.splitTextToSize(`"${sanitizePdfText(post.pullQuote)}"`, maxWidth - 28) as string[];
    const pqH = pqLines.length * 17 + 24;
    ensureSpace(pqH + 16);
    y += 6;
    doc.setDrawColor(210, 210, 215);
    doc.setLineWidth(0.75);
    doc.line(marginX, y, pageWidth - marginX, y);
    y += 20;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(29, 29, 31);
    for (const line of pqLines) {
      doc.text(line, marginX + 14, y);
      y += 17;
    }
    doc.line(marginX, y - 2, pageWidth - marginX, y - 2);
    y += 16;
  }

  // 2-Column Tested Configuration Matrix
  if (post.specs && post.specs.length > 0) {
    const pairs = Math.ceil(post.specs.length / 2);
    ensureSpace(44 + pairs * 34);
    y += 10;
    doc.setDrawColor(210, 210, 215);
    doc.setLineWidth(0.75);
    doc.line(marginX, y, pageWidth - marginX, y);
    y += 18;

    doc.setFont('courier', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(110, 110, 115);
    doc.text('TESTED CONFIGURATION & VERIFICATION MATRIX', marginX, y);
    doc.text(`${post.specs.length} SPECS`, pageWidth - marginX, y, { align: 'right' });
    y += 18;

    const colW = (maxWidth - 20) / 2;
    for (let i = 0; i < post.specs.length; i += 2) {
      ensureSpace(36);
      const pair = [post.specs[i], post.specs[i + 1]];
      pair.forEach((spec, idx) => {
        if (!spec) return;
        const sx = marginX + idx * (colW + 20);
        doc.setFont('courier', 'normal');
        doc.setFontSize(7.5);
        doc.setTextColor(110, 110, 115);
        doc.text(sanitizePdfText(spec.label).toUpperCase(), sx, y);

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(9.5);
        doc.setTextColor(29, 29, 31);
        const val = (doc.splitTextToSize(sanitizePdfText(spec.value), colW) as string[])[0] || '';
        doc.text(val, sx, y + 13);

        doc.setDrawColor(232, 232, 236);
        doc.setLineWidth(0.5);
        doc.line(sx, y + 21, sx + colW, y + 21);
      });
      y += 32;
    }
  }

  // Revision Ledger
  if (post.revisions && post.revisions.length > 0) {
    ensureSpace(44);
    y += 8;
    doc.setDrawColor(215, 215, 220);
    doc.setLineWidth(0.6);
    doc.line(marginX, y, pageWidth - marginX, y);
    y += 16;

    doc.setFont('courier', 'bold');
    doc.setFontSize(8.2);
    doc.setTextColor(92, 94, 102);
    doc.text('REVISION LEDGER', marginX, y);
    y += 14;

    for (const rev of post.revisions) {
      doc.setFont('courier', 'bold');
      doc.setFontSize(8.2);
      doc.setTextColor(0, 113, 227);
      const dStr = sanitizePdfText(formatDisplayDate(rev.date));
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.8);
      doc.setTextColor(58, 60, 66);
      const rLines = doc.splitTextToSize(sanitizePdfText(rev.note), maxWidth - 88) as string[];
      ensureSpace(rLines.length * 13 + 6);
      doc.setFont('courier', 'bold');
      doc.setFontSize(8);
      doc.setTextColor(0, 113, 227);
      doc.text(dStr, marginX, y);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.8);
      doc.setTextColor(58, 60, 66);
      let ry = y;
      for (const rl of rLines) {
        doc.text(rl, marginX + 86, ry);
        ry += 12.5;
      }
      y = ry + 4;
    }
  }

  // Footnotes
  if (post.footnotes && post.footnotes.length > 0) {
    ensureSpace(36);
    y += 12;
    doc.setDrawColor(215, 215, 220);
    doc.setLineWidth(0.6);
    doc.line(marginX, y, pageWidth - marginX, y);
    y += 16;

    doc.setFont('courier', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(110, 110, 115);
    doc.text('REFERENCES & FOOTNOTES', marginX, y);
    y += 14;

    for (const fn of post.footnotes) {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor(88, 90, 96);
      const fLines = doc.splitTextToSize(
        `[${fn.number}] ${sanitizePdfText(fn.text)}`,
        maxWidth
      ) as string[];
      for (const fl of fLines) {
        ensureSpace(12);
        doc.text(fl, marginX, y);
        y += 12;
      }
      y += 3;
    }
  }

  // Running Headers (Pages 2+) & Footers (All Pages)
  const totalPages = doc.getNumberOfPages();
  const shortTitle =
    post.title.length > 64 ? `${sanitizePdfText(post.title.slice(0, 61))}...` : sanitizePdfText(post.title);

  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);

    if (p > 1) {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8);
      doc.setTextColor(134, 134, 139);
      doc.text('TECHJOURNAL /', marginX, 34);
      doc.setFont('helvetica', 'normal');
      doc.text(shortTitle, pageWidth - marginX, 34, { align: 'right' });
      doc.setDrawColor(232, 232, 236);
      doc.setLineWidth(0.5);
      doc.line(marginX, 42, pageWidth - marginX, 42);
    }

    doc.setDrawColor(228, 228, 232);
    doc.setLineWidth(0.5);
    doc.line(marginX, pageHeight - 40, pageWidth - marginX, pageHeight - 40);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(125, 130, 140);
    doc.text('techjournal  |  Independent Technical Publication', marginX, pageHeight - 26);

    doc.setFont('courier', 'normal');
    doc.setFontSize(8);
    doc.text(`Page ${p} of ${totalPages}`, pageWidth - marginX, pageHeight - 26, {
      align: 'right',
    });
  }

  if (options.autoPrint) {
    doc.autoPrint();
  }

  doc.save(`${post.slug}.pdf`);
}

export async function printArticle(post: Post): Promise<'printed' | 'downloaded-fallback'> {
  let printTriggered = false;
  const onBeforePrint = () => {
    printTriggered = true;
  };
  window.addEventListener('beforeprint', onBeforePrint);
  try {
    window.print();
  } catch {
    // Blocked by iframe sandbox or browser policy
  }

  await new Promise<void>((resolve) => window.setTimeout(resolve, 140));
  window.removeEventListener('beforeprint', onBeforePrint);

  if (printTriggered) {
    return 'printed';
  }

  await downloadArticlePdf(post, { autoPrint: true });
  return 'downloaded-fallback';
}
