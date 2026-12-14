import { Post } from '../types/blog';
import {
  CODE_FONT_OPTIONS,
  DEFAULT_APPEARANCE_PREFS,
  LINK_COLOR_OPTIONS,
  SiteAppearancePrefs,
} from './appearance';
import { generateHugoBundleMarkdown } from './hugoMarkdown';
import { buildZipBlob, ZipEntryInput } from './zipBuilder';

export const HUGO_README_MD = `# techjournal (Static Bundle)

A clean, futuristic static technical publication covering AI systems, software engineering reliability, Linux isolation, client silicon, security, and local-first workflows.

## Prerequisites

Install Hugo Extended (v0.128+ recommended for WebP/image processing):

\`\`\`bash
# macOS
brew install hugo

# Arch / Linux
sudo pacman -S hugo   # or apt install hugo
\`\`\`

## Option 1: Embedded Graphical Browser Studio

Run the local preview server with drafts enabled:

\`\`\`bash
hugo server -D
\`\`\`

Open **http://localhost:1313/write/** directly in your browser to read existing posts, edit drafts, insert formatted headings/code/benchmarks/images graphically, preview live, and save directly to \`content/posts/\` (click **Link Project Folder** in Chromium browsers to read & save directly on disk without any extra script).

## Option 2: Run With Local Writer Companion (\`writer.mjs\`)

Start the server together with the zero-dependency local writer companion (requires Node.js 18+):

\`\`\`bash
node writer.mjs
\`\`\`

Open **http://localhost:1313/write/** to browse all \`content/posts/*.md\` files, upload images into \`assets/images/\` (automatically resized & converted to WebP by Hugo), save drafts, publish, or delete posts with 1-click automatic live reload.

## Build for Production

\`\`\`bash
hugo --gc --minify
# Output generated in ./public/
\`\`\`
`;

export const HUGO_ARCHETYPE_DEFAULT = `+++
title = "{{ replace .File.ContentBaseName "-" " " | title }}"
date = {{ .Date }}
draft = true
categories = ["AI Systems"]
tags = ["engineering", "reliability"]
summary = ""
+++

Write your field guide introduction here.

## 01. Architecture & Benchmarks

\`\`\`text
Measured system notes
\`\`\`
`;

export const HUGO_BASEOF_HTML = `<!DOCTYPE html>
<html lang="{{ site.Language.Lang | default "en-us" }}">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <link rel="icon" type="image/svg+xml" href="{{ "favicon.svg" | relURL }}" />
  <link rel="sitemap" type="application/xml" title="Sitemap" href="{{ "sitemap.xml" | relURL }}" />
  <title>{{ if .IsHome }}{{ site.Title }} — {{ site.Params.tagline }}{{ else }}{{ .Title }} — {{ site.Title }}{{ end }}</title>
  <meta name="description" content="{{ with .Params.summary }}{{ . }}{{ else }}{{ site.Params.description }}{{ end }}" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Fira+Code:wght@400..600&family=IBM+Plex+Mono:ital,wght@0,400..600;1,400&family=JetBrains+Mono:ital,wght@0,400..600;1,400&family=Outfit:wght@400;500;600;700;800&family=Source+Code+Pro:wght@400..600&family=Source+Serif+4:ital,opsz,wght@0,8..60,400..600;1,8..60,400..600&display=swap" rel="stylesheet" />
  <link rel="stylesheet" href="{{ "css/swiss.css" | relURL }}" />
  <script>
    (function () {
      var saved = localStorage.getItem('kestrel-theme');
      var prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      if (saved === 'dark' || (!saved && prefersDark)) {
        document.documentElement.classList.add('dark');
      }
      try {
        var prefs = JSON.parse(localStorage.getItem('kestrel-appearance-prefs') || 'null');
        if (prefs) {
          var root = document.documentElement;
          if (prefs.codeFontStack) root.style.setProperty('--code-font', prefs.codeFontStack);
          if (prefs.codeSizePx) root.style.setProperty('--code-size', prefs.codeSizePx + 'px');
          if (prefs.linkLight) root.style.setProperty('--link-light', prefs.linkLight);
          if (prefs.linkDark) root.style.setProperty('--link-dark', prefs.linkDark);
          if (prefs.linkUnderline) root.style.setProperty('--link-decoration', prefs.linkUnderline === 'always' ? 'underline' : 'none');
        }
      } catch (e) {}
    })();
  </script>
</head>
<body>
  {{ partial "header.html" . }}
  <main class="container main-content">
    {{ block "main" . }}{{ end }}
  </main>
  {{ if and (not .IsHome) (ne .RelPermalink "/write/") }}
    {{ partial "newsletter.html" . }}
  {{ end }}
  {{ partial "footer.html" . }}

  <!-- Client-side Search Modal (reads /index.json) -->
  <div id="kestrel-search-backdrop" class="search-backdrop" hidden aria-hidden="true">
    <div class="search-dialog" role="dialog" aria-modal="true" aria-label="Search stories">
      <div class="search-head">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="11" cy="11" r="8"></circle><path d="m21 21-4.3-4.3"></path></svg>
        <input id="kestrel-search-input" type="text" placeholder="Search verification, local 32B AI, bubblewrap, NPU bandwidth, FIDO2, or tags..." autocomplete="off" />
        <button type="button" id="kestrel-search-close" class="search-close-btn" aria-label="Close search">&times;</button>
      </div>
      <div id="kestrel-search-results" class="search-results"></div>
      <div class="search-foot">
        <span id="kestrel-search-count">Searching index...</span>
        <span>ESC to close</span>
      </div>
    </div>
  </div>

  <script>
    function toggleTheme() {
      var isDark = document.documentElement.classList.toggle('dark');
      localStorage.setItem('kestrel-theme', isDark ? 'dark' : 'light');
      syncThemeLabels();
    }
    function syncThemeLabels() {
      var isDark = document.documentElement.classList.contains('dark');
      var sun = document.getElementById('tj-theme-sun');
      var moon = document.getElementById('tj-theme-moon');
      var btn = document.getElementById('tj-theme-btn');
      if (sun) sun.hidden = !isDark;
      if (moon) moon.hidden = isDark;
      if (btn) {
        var label = isDark ? 'Switch to light mode' : 'Switch to dark mode';
        btn.setAttribute('aria-label', label);
        btn.setAttribute('title', label);
      }
    }
    syncThemeLabels();

    (function () {
      var header = document.getElementById('tj-site-header');
      var topicsBtn = document.getElementById('tj-topics-btn');
      var topicsCurtain = document.getElementById('tj-topics-curtain');
      var topicsChevron = document.getElementById('tj-topics-chevron');
      var mobileBtn = document.getElementById('tj-mobile-btn');
      var mobileDrawer = document.getElementById('tj-mobile-drawer');
      var mobileOpenIcon = document.getElementById('tj-mobile-icon-open');
      var mobileCloseIcon = document.getElementById('tj-mobile-icon-close');
      var searchBtn = document.getElementById('kestrel-open-search');

      function setTopicsOpen(open) {
        if (!topicsCurtain || !topicsBtn) return;
        topicsCurtain.hidden = !open;
        topicsBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
        topicsBtn.classList.toggle('is-open', open);
        if (topicsChevron) topicsChevron.classList.toggle('is-open', open);
      }
      function setMobileOpen(open) {
        if (!mobileDrawer || !mobileBtn) return;
        mobileDrawer.hidden = !open;
        mobileBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
        if (mobileOpenIcon) mobileOpenIcon.hidden = open;
        if (mobileCloseIcon) mobileCloseIcon.hidden = !open;
      }
      if (topicsBtn) {
        topicsBtn.addEventListener('click', function () {
          setTopicsOpen(topicsCurtain ? topicsCurtain.hidden : false);
        });
      }
      if (mobileBtn) {
        mobileBtn.addEventListener('click', function () {
          setMobileOpen(mobileDrawer ? mobileDrawer.hidden : false);
        });
      }
      if (searchBtn) {
        searchBtn.addEventListener('click', function () {
          setTopicsOpen(false);
          setMobileOpen(false);
        });
      }
      window.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') {
          setTopicsOpen(false);
          setMobileOpen(false);
        }
      });
      document.addEventListener('mousedown', function (e) {
        if (header && !header.contains(e.target)) {
          setTopicsOpen(false);
          setMobileOpen(false);
        }
      });
    })();

    // Pure-JS multi-page PDF 1.4 generator for offline article downloads
    (function () {
      function pdfSanitize(str) {
        return String(str || '')
          .replace(/[\\u2018\\u2019]/g, "'")
          .replace(/[\\u201C\\u201D]/g, '"')
          .replace(/[\\u2013\\u2014]/g, '-')
          .replace(/\\u2192/g, '->')
          .replace(/\\u2190/g, '<-')
          .replace(/\\u2026/g, '...')
          .replace(/\\u00B7/g, '|')
          .replace(/[^\\x20-\\x7E]/g, ' ')
          .replace(/\\s+/g, ' ')
          .trim();
      }
      function pdfEsc(str) {
        return str.replace(/\\\\/g, '\\\\\\\\').replace(/\\(/g, '\\\\(').replace(/\\)/g, '\\\\)');
      }
      function wrapChars(text, maxChars) {
        var words = pdfSanitize(text).split(' ');
        var lines = [];
        var line = '';
        for (var i = 0; i < words.length; i++) {
          var w = words[i];
          if (!line) { line = w; continue; }
          if ((line + ' ' + w).length <= maxChars) {
            line += ' ' + w;
          } else {
            lines.push(line);
            line = w;
          }
        }
        if (line) lines.push(line);
        return lines;
      }
      function buildArticlePdfBlob(docData) {
        var pageWidth = 612;
        var pageHeight = 792;
        var marginX = 54;
        var maxW = pageWidth - marginX * 2;
        var topY = 728;
        var minY = 62;
        var y = 740;
        var pages = [[]];
        function pCur() { return pages[pages.length - 1]; }
        function ensureY(needed) {
          if (y - needed < minY) {
            pages.push([]);
            y = topY;
          }
        }
        function addText(text, font, size, r, g, b, leading, xOffset, alignRight) {
          ensureY(leading);
          var xPos = alignRight ? (pageWidth - marginX) : (marginX + (xOffset || 0));
          var clean = pdfEsc(pdfSanitize(text));
          if (alignRight) {
            var approxW = clean.length * size * 0.5;
            xPos = Math.max(marginX, pageWidth - marginX - approxW);
          }
          pCur().push('BT /' + font + ' ' + size + ' Tf ' + r + ' ' + g + ' ' + b + ' rg ' + xPos.toFixed(1) + ' ' + y.toFixed(1) + ' Td (' + clean + ') Tj ET');
          y -= leading;
        }
        function addRect(x, ry, w, h, r, g, b) {
          pCur().push(r + ' ' + g + ' ' + b + ' rg ' + x.toFixed(1) + ' ' + ry.toFixed(1) + ' ' + w.toFixed(1) + ' ' + h.toFixed(1) + ' re f');
        }
        function addLine(x1, ly, x2, r, g, b, lw) {
          pCur().push(r + ' ' + g + ' ' + b + ' RG ' + (lw || 0.6) + ' w ' + x1.toFixed(1) + ' ' + ly.toFixed(1) + ' m ' + x2.toFixed(1) + ' ' + ly.toFixed(1) + ' l S');
        }

        // Page 1 Masthead
        addRect(marginX, 758, 42, 2.25, '0.000', '0.443', '0.890');
        addLine(marginX + 46, 759.1, pageWidth - marginX, '0.88', '0.88', '0.90', 0.6);
        pCur().push('BT /F2 10 Tf 0.114 0.114 0.122 rg ' + marginX + ' 740.0 Td (TECHJOURNAL) Tj ET');
        pCur().push('BT /F2 10 Tf 0.000 0.443 0.890 rg ' + (marginX + 75) + ' 740.0 Td ( /) Tj ET');
        var rightMeta = pdfSanitize((docData.date || '') + (docData.readingTime ? '  |  ' + docData.readingTime + ' MIN READ' : ''));
        pCur().push('BT /F1 8.5 Tf 0.43 0.43 0.45 rg ' + Math.max(marginX + 160, pageWidth - marginX - rightMeta.length * 4.5).toFixed(1) + ' 740.0 Td (' + pdfEsc(rightMeta) + ') Tj ET');
        y = 718;

        addText((docData.category || 'Study').toUpperCase(), 'F2', 8.5, 0.000, 0.443, 0.890, 20);
        wrapChars(docData.title || 'Article', 45).forEach(function (tl) { addText(tl, 'F2', 20, 0.114, 0.114, 0.122, 25); });
        y -= 4;
        if (docData.summary) {
          wrapChars(docData.summary, 74).forEach(function (sl) { addText(sl, 'F1', 10.8, 0.25, 0.27, 0.31, 16); });
          y -= 6;
        }
        addLine(marginX, y + 2, pageWidth - marginX, '0.88', '0.88', '0.90', 0.6);
        y -= 13;
        addText('techjournal Editorial Desk', 'F2', 8.5, 0.114, 0.114, 0.122, 11);
        addLine(marginX, y + 2, pageWidth - marginX, '0.88', '0.88', '0.90', 0.6);
        y -= 16;

        // Optional Cover JPEG image XObject (/Im1)
        var coverImg = docData.coverImage || null;
        if (coverImg && coverImg.bytes && coverImg.width && coverImg.height) {
          var imgH = Math.min(230, Math.round((maxW * coverImg.height) / coverImg.width));
          ensureY(imgH + 22);
          var imgBottom = y - imgH;
          pCur().push('q ' + maxW.toFixed(1) + ' 0 0 ' + imgH.toFixed(1) + ' ' + marginX + ' ' + imgBottom.toFixed(1) + ' cm /Im1 Do Q');
          y = imgBottom - 12;
          if (docData.coverCaption) {
            wrapChars(docData.coverCaption, 88).forEach(function (cl) {
              addText(cl, 'F1', 8.2, 0.43, 0.43, 0.45, 11.5);
            });
            y -= 8;
          } else {
            y -= 6;
          }
        }

        var h2Num = 0;
        (docData.blocks || []).forEach(function (blk) {
          if (blk.type === 'h2') {
            h2Num += 1;
            ensureY(54);
            y -= 8;
            var numLabel = (h2Num < 10 ? '0' : '') + h2Num;
            pCur().push('BT /F4 9 Tf 0.000 0.443 0.890 rg ' + marginX + ' ' + y.toFixed(1) + ' Td (' + numLabel + ') Tj ET');
            wrapChars(blk.text, 56).forEach(function (l) { addText(l, 'F2', 13, 0.114, 0.114, 0.122, 17.5, 22); });
            addLine(marginX, y + 8, pageWidth - marginX, '0.88', '0.88', '0.90', 0.6);
            y -= 6;
          } else if (blk.type === 'h3') {
            ensureY(32);
            y -= 4;
            wrapChars(blk.text, 64).forEach(function (l) { addText(l, 'F2', 11.2, 0.114, 0.114, 0.122, 15.5); });
            y -= 2;
          } else if (blk.type === 'quote') {
            var qLines = wrapChars('"' + blk.text + '"', 68);
            var qH = qLines.length * 15.5 + 20;
            ensureY(qH + 8);
            addRect(marginX, y - qH + 12, maxW, qH, '0.968', '0.972', '0.980');
            addRect(marginX, y - qH + 12, 3, qH, '0.000', '0.443', '0.890');
            y -= 4;
            qLines.forEach(function (ql) { addText(ql, 'F2', 10.5, 0.114, 0.114, 0.122, 15.5, 14); });
            y -= 12;
          } else if (blk.type === 'callout') {
            var cLines = wrapChars(blk.text, 74);
            var cH = cLines.length * 14 + 28;
            ensureY(cH + 8);
            addRect(marginX, y - cH + 12, maxW, cH, '0.961', '0.961', '0.969');
            addRect(marginX, y - cH + 12, 3, cH, '0.000', '0.443', '0.890');
            y -= 4;
            addText((blk.title || 'FIELD NOTE').toUpperCase(), 'F4', 8, 0.000, 0.443, 0.890, 14, 14);
            cLines.forEach(function (cl) { addText(cl, 'F1', 9.5, 0.22, 0.24, 0.27, 14, 14); });
            y -= 10;
          } else if (blk.type === 'benchmark' && blk.rows && blk.rows.length) {
            var bH = 38 + blk.rows.length * 32;
            ensureY(bH + 10);
            addRect(marginX, y - bH + 12, maxW, bH, '0.961', '0.961', '0.969');
            y -= 6;
            addText(blk.title || 'Benchmark', 'F2', 10.2, 0.114, 0.114, 0.122, 16, 14);
            addLine(marginX + 14, y + 8, pageWidth - marginX - 14, '0.88', '0.88', '0.90', 0.5);
            y -= 4;
            var maxV = 1;
            blk.rows.forEach(function (r) { if (r.num > maxV) maxV = r.num; });
            blk.rows.forEach(function (r) {
              pCur().push('BT /F1 8.8 Tf 0.20 0.22 0.25 rg ' + (marginX + 14) + ' ' + y.toFixed(1) + ' Td (' + pdfEsc(pdfSanitize(r.label)) + ') Tj ET');
              var vStr = pdfSanitize(r.valText);
              pCur().push('BT /F4 8.8 Tf 0.000 0.443 0.890 rg ' + Math.max(marginX + 200, pageWidth - marginX - 14 - vStr.length * 5.2).toFixed(1) + ' ' + y.toFixed(1) + ' Td (' + pdfEsc(vStr) + ') Tj ET');
              y -= 9;
              var barW = maxW - 28;
              var fillW = Math.max(12, Math.min(barW, barW * (r.num / maxV)));
              addRect(marginX + 14, y, barW, 5.5, '0.88', '0.88', '0.91');
              addRect(marginX + 14, y, fillW, 5.5, '0.000', '0.443', '0.890');
              y -= 21;
            });
            y -= 10;
          } else if (blk.type === 'code') {
            var codeWrapped = [];
            String(blk.text || '').split(/\\r?\\n/).forEach(function (cl) {
              var parts = wrapChars(cl || ' ', 76);
              if (!parts.length) parts = [' '];
              parts.forEach(function (wl) { codeWrapped.push(wl); });
            });
            var idxC = 0;
            while (idxC < codeWrapped.length) {
              var availLines = Math.max(2, Math.floor((y - minY - 26) / 11.5));
              if (availLines < 3) {
                pages.push([]);
                y = topY;
                availLines = Math.floor((y - minY - 26) / 11.5);
              }
              var chunk = codeWrapped.slice(idxC, idxC + availLines);
              var boxH = chunk.length * 11.5 + 22;
              addRect(marginX, y - boxH + 10, maxW, boxH, '0.961', '0.961', '0.969');
              y -= 4;
              chunk.forEach(function (wl) { addText(wl, 'F3', 8.3, 0.114, 0.114, 0.122, 11.5, 12); });
              y -= 10;
              idxC += chunk.length;
            }
            y -= 4;
          } else if (blk.type === 'specs' && blk.items && blk.items.length) {
            ensureY(44);
            y -= 8;
            addLine(marginX, y + 6, pageWidth - marginX, '0.85', '0.85', '0.87', 0.7);
            y -= 10;
            addText('TESTED CONFIGURATION', 'F4', 8.5, 0.43, 0.43, 0.45, 16);
            var colW = (maxW - 20) / 2;
            for (var si = 0; si < blk.items.length; si += 2) {
              ensureY(32);
              var leftS = blk.items[si];
              var rightS = blk.items[si + 1];
              pCur().push('BT /F3 7.5 Tf 0.43 0.43 0.45 rg ' + marginX + ' ' + y.toFixed(1) + ' Td (' + pdfEsc(pdfSanitize(leftS.label).toUpperCase()) + ') Tj ET');
              pCur().push('BT /F2 9 Tf 0.114 0.114 0.122 rg ' + marginX + ' ' + (y - 12).toFixed(1) + ' Td (' + pdfEsc(pdfSanitize(leftS.value)) + ') Tj ET');
              addLine(marginX, y - 19, marginX + colW, '0.90', '0.90', '0.92', 0.5);
              if (rightS) {
                var rx = marginX + colW + 20;
                pCur().push('BT /F3 7.5 Tf 0.43 0.43 0.45 rg ' + rx.toFixed(1) + ' ' + y.toFixed(1) + ' Td (' + pdfEsc(pdfSanitize(rightS.label).toUpperCase()) + ') Tj ET');
                pCur().push('BT /F2 9 Tf 0.114 0.114 0.122 rg ' + rx.toFixed(1) + ' ' + (y - 12).toFixed(1) + ' Td (' + pdfEsc(pdfSanitize(rightS.value)) + ') Tj ET');
                addLine(rx, y - 19, rx + colW, '0.90', '0.90', '0.92', 0.5);
              }
              y -= 30;
            }
          } else {
            wrapChars(blk.text, 80).forEach(function (l) { addText(l, 'F1', 10.2, 0.20, 0.21, 0.24, 15, blk.indent || 0); });
            y -= 6;
          }
        });

        var shortTitle = pdfSanitize((docData.title || '').slice(0, 58) + ((docData.title || '').length > 58 ? '...' : ''));
        for (var pi = 0; pi < pages.length; pi++) {
          if (pi > 0) {
            pages[pi].push('BT /F2 8 Tf 0.52 0.52 0.55 rg ' + marginX + ' 758 Td (TECHJOURNAL /) Tj ET');
            pages[pi].push('BT /F1 8 Tf 0.52 0.52 0.55 rg ' + Math.max(marginX + 120, pageWidth - marginX - shortTitle.length * 4.2).toFixed(1) + ' 758 Td (' + pdfEsc(shortTitle) + ') Tj ET');
            pages[pi].push('0.90 0.90 0.92 RG 0.5 w ' + marginX + ' 750 m ' + (pageWidth - marginX) + ' 750 l S');
          }
          pages[pi].push('0.88 0.88 0.90 RG 0.5 w ' + marginX + ' 42 m ' + (pageWidth - marginX) + ' 42 l S');
          pages[pi].push('BT /F1 8 Tf 0.45 0.47 0.52 rg ' + marginX + ' 28 Td (techjournal  |  Independent Technical Publication) Tj ET');
          var pgLbl = 'Page ' + (pi + 1) + ' of ' + pages.length;
          pages[pi].push('BT /F3 8 Tf 0.45 0.47 0.52 rg ' + (pageWidth - marginX - pgLbl.length * 4.8).toFixed(1) + ' 28 Td (' + pgLbl + ') Tj ET');
        }

        var hasImg = !!(coverImg && coverImg.bytes);
        var nextId = hasImg ? 8 : 7;
        var imgObjId = hasImg ? 7 : 0;
        var objs = [];
        objs.push({ str: '1 0 obj\\n<< /Type /Catalog /Pages 2 0 R >>\\nendobj\\n' });
        var kids = [];
        var pageObjs = [];
        for (var j = 0; j < pages.length; j++) {
          var pageId = nextId++;
          var contentId = nextId++;
          kids.push(pageId + ' 0 R');
          var streamStr = pages[j].join('\\n');
          var xobjEntry = hasImg ? ' /XObject << /Im1 ' + imgObjId + ' 0 R >>' : '';
          pageObjs.push({ str: pageId + ' 0 obj\\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 3 0 R /F2 4 0 R /F3 5 0 R /F4 6 0 R >>' + xobjEntry + ' >> /Contents ' + contentId + ' 0 R >>\\nendobj\\n' });
          pageObjs.push({ str: contentId + ' 0 obj\\n<< /Length ' + streamStr.length + ' >>\\nstream\\n' + streamStr + '\\nendstream\\nendobj\\n' });
        }
        objs.push({ str: '2 0 obj\\n<< /Type /Pages /Kids [' + kids.join(' ') + '] /Count ' + pages.length + ' >>\\nendobj\\n' });
        objs.push({ str: '3 0 obj\\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\\nendobj\\n' });
        objs.push({ str: '4 0 obj\\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\\nendobj\\n' });
        objs.push({ str: '5 0 obj\\n<< /Type /Font /Subtype /Type1 /BaseFont /Courier >>\\nendobj\\n' });
        objs.push({ str: '6 0 obj\\n<< /Type /Font /Subtype /Type1 /BaseFont /Courier-Bold >>\\nendobj\\n' });
        if (hasImg) {
          objs.push({
            head: '7 0 obj\\n<< /Type /XObject /Subtype /Image /Width ' + coverImg.width + ' /Height ' + coverImg.height + ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' + coverImg.bytes.byteLength + ' >>\\nstream\\n',
            bin: coverImg.bytes,
            tail: '\\nendstream\\nendobj\\n'
          });
        }
        objs = objs.concat(pageObjs);

        var parts = ['%PDF-1.4\\n'];
        var byteLen = parts[0].length;
        var offsets = [0];
        for (var k = 0; k < objs.length; k++) {
          offsets.push(byteLen);
          if (objs[k].bin) {
            parts.push(objs[k].head);
            parts.push(objs[k].bin);
            parts.push(objs[k].tail);
            byteLen += objs[k].head.length + objs[k].bin.byteLength + objs[k].tail.length;
          } else {
            parts.push(objs[k].str);
            byteLen += objs[k].str.length;
          }
        }
        var xrefStart = byteLen;
        var xref = 'xref\\n0 ' + (objs.length + 1) + '\\n0000000000 65535 f \\n';
        for (var m = 1; m <= objs.length; m++) {
          xref += String(offsets[m]).padStart(10, '0') + ' 00000 n \\n';
        }
        xref += 'trailer\\n<< /Size ' + (objs.length + 1) + ' /Root 1 0 R >>\\nstartxref\\n' + xrefStart + '\\n%%EOF';
        parts.push(xref);
        return new Blob(parts, { type: 'application/pdf' });
      }
      function extractCoverJpegSync(articleEl) {
        try {
          var img = articleEl && articleEl.querySelector('.article-cover img');
          if (!img || !img.complete || !img.naturalWidth) return null;
          var w = img.naturalWidth;
          var h = img.naturalHeight;
          var maxW = 1280;
          var sc = w > maxW ? maxW / w : 1;
          var cw = Math.max(1, Math.round(w * sc));
          var ch = Math.max(1, Math.round(h * sc));
          var canvas = document.createElement('canvas');
          canvas.width = cw;
          canvas.height = ch;
          var ctx = canvas.getContext('2d');
          if (!ctx) return null;
          ctx.drawImage(img, 0, 0, cw, ch);
          var dataUrl = canvas.toDataURL('image/jpeg', 0.88);
          var b64 = dataUrl.split(',')[1];
          if (!b64) return null;
          var raw = atob(b64);
          var bytes = new Uint8Array(raw.length);
          for (var i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
          return { bytes: bytes, width: cw, height: ch };
        } catch (e) {
          return null;
        }
      }
      function extractBlocksFromArticleEl(articleEl) {
        var blocks = [];
        var principleEl = articleEl.querySelector('.core-principle-box');
        if (principleEl) {
          var pText = principleEl.querySelector('.core-principle-text');
          if (pText && pText.textContent.trim()) {
            blocks.push({ type: 'callout', title: 'Architectural Principle', text: pText.textContent.trim() });
          }
        }
        var prose = articleEl.querySelector('.prose');
        if (prose) {
          Array.prototype.forEach.call(prose.children, function (el) {
            var tag = el.tagName;
            if (tag === 'H2') blocks.push({ type: 'h2', text: el.textContent || '' });
            else if (tag === 'H3') blocks.push({ type: 'h3', text: el.textContent || '' });
            else if (tag === 'PRE') blocks.push({ type: 'code', text: el.textContent || '' });
            else if (tag === 'BLOCKQUOTE') blocks.push({ type: 'quote', text: (el.textContent || '').trim() });
            else if (el.classList && el.classList.contains('callout')) {
              var cTitle = el.querySelector('.callout-title');
              var clone = el.cloneNode(true);
              var ct = clone.querySelector('.callout-title');
              if (ct) ct.remove();
              blocks.push({ type: 'callout', title: cTitle ? cTitle.textContent.trim() : 'Note', text: (clone.textContent || '').trim() });
            } else if (el.classList && el.classList.contains('benchmark-card')) {
              var bTitle = el.querySelector('.benchmark-title');
              var bRows = [];
              Array.prototype.forEach.call(el.querySelectorAll('.benchmark-row'), function (rEl) {
                var lbl = rEl.querySelector('.benchmark-row-top span:first-child');
                var valEl = rEl.querySelector('.benchmark-val');
                var fill = rEl.querySelector('.bench-bar-fill');
                var pct = fill && fill.style && fill.style.width ? parseFloat(fill.style.width) : 50;
                if (lbl && valEl) {
                  bRows.push({ label: lbl.textContent.trim(), valText: valEl.textContent.trim(), num: isNaN(pct) ? 50 : pct });
                }
              });
              blocks.push({ type: 'benchmark', title: bTitle ? bTitle.textContent.trim() : 'Benchmark', rows: bRows });
            } else if (tag === 'UL' || tag === 'OL') {
              Array.prototype.forEach.call(el.querySelectorAll('li'), function (li, idx) {
                var bullet = tag === 'OL' ? (idx + 1) + '. ' : '- ';
                blocks.push({ type: 'p', text: bullet + (li.textContent || ''), indent: 10 });
              });
            } else if (tag === 'TABLE') {
              Array.prototype.forEach.call(el.querySelectorAll('tr'), function (tr) {
                var cells = Array.prototype.map.call(tr.children, function (td) { return td.textContent.trim(); });
                blocks.push({ type: 'p', text: cells.join('  |  '), indent: 6 });
              });
            } else if (el.textContent && el.textContent.trim()) {
              blocks.push({ type: 'p', text: el.textContent.trim() });
            }
          });
        }
        var specs = articleEl.querySelectorAll('.article-specs .specs-cell');
        if (specs && specs.length) {
          var specItems = [];
          Array.prototype.forEach.call(specs, function (cell) {
            var dt = cell.querySelector('dt');
            var dd = cell.querySelector('dd');
            if (dt && dd) specItems.push({ label: dt.textContent.trim(), value: dd.textContent.trim() });
          });
          if (specItems.length) blocks.push({ type: 'specs', items: specItems });
        }
        var revs = articleEl.querySelectorAll('.revision-ledger li');
        if (revs && revs.length) {
          blocks.push({ type: 'h2', text: 'Revision Ledger' });
          Array.prototype.forEach.call(revs, function (rev) {
            if (rev.textContent && rev.textContent.trim()) {
              blocks.push({ type: 'p', text: rev.textContent.trim().replace(/\\s+/g, ' '), indent: 6 });
            }
          });
        }
        return blocks;
      }
      function triggerPdfSave(slug, blob) {
        var url = URL.createObjectURL(blob);
        var a = document.createElement('a');
        a.href = url;
        a.download = (slug || 'techjournal-article') + '.pdf';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
      }
      window.tjDownloadCurrentArticlePdf = function (slug, title, category, dateStr, readingTime, summary) {
        var root = document.querySelector('.article-page');
        var blocks = root ? extractBlocksFromArticleEl(root) : [];
        var coverImg = root ? extractCoverJpegSync(root) : null;
        var capEl = root ? root.querySelector('.article-cover figcaption') : null;
        var blob = buildArticlePdfBlob({
          title: title,
          category: category,
          date: dateStr,
          readingTime: readingTime,
          summary: summary,
          coverImage: coverImg,
          coverCaption: capEl ? capEl.textContent.trim() : '',
          blocks: blocks
        });
        triggerPdfSave(slug, blob);
      };
      window.tjPrintCurrentArticle = function (slug, title, category, dateStr, readingTime, summary) {
        var printOpened = false;
        function onBefore() { printOpened = true; }
        window.addEventListener('beforeprint', onBefore);
        try {
          window.print();
        } catch (e) {}
        setTimeout(function () {
          window.removeEventListener('beforeprint', onBefore);
          if (!printOpened && window.tjDownloadCurrentArticlePdf) {
            window.tjDownloadCurrentArticlePdf(slug, title, category, dateStr, readingTime, summary);
          }
        }, 140);
      };
      window.tjDownloadRemoteArticlePdf = function (item) {
        fetch(item.url)
          .then(function (r) { return r.text(); })
          .then(function (html) {
            var doc = new DOMParser().parseFromString(html, 'text/html');
            var root = doc.querySelector('.article-page');
            var blocks = root ? extractBlocksFromArticleEl(root) : [{ type: 'p', text: item.summary || '' }];
            var blob = buildArticlePdfBlob({ title: item.title, category: item.category, date: item.date, readingTime: item.readingTime, summary: item.summary, blocks: blocks });
            triggerPdfSave(item.slug || 'techjournal-article', blob);
          })
          .catch(function () {
            var blob = buildArticlePdfBlob({ title: item.title, category: item.category, date: item.date, readingTime: item.readingTime, summary: item.summary, blocks: [] });
            triggerPdfSave(item.slug || 'techjournal-article', blob);
          });
      };
    })();

    // Local Reading List (Bookmarks) state + /bookmarks/ view controller
    (function () {
      var BOOKMARKS_KEY = 'techjournal_bookmarks_v1';
      function getBookmarks() {
        try {
          var arr = JSON.parse(localStorage.getItem(BOOKMARKS_KEY) || '[]');
          return Array.isArray(arr) ? arr.filter(function (s) { return typeof s === 'string'; }) : [];
        } catch (e) { return []; }
      }
      function setBookmarks(arr) {
        try { localStorage.setItem(BOOKMARKS_KEY, JSON.stringify(arr)); } catch (e) {}
      }
      function syncBookmarkUi() {
        var saved = getBookmarks();
        var badge = document.getElementById('tj-bookmark-count');
        if (badge) {
          badge.textContent = String(saved.length);
          if (saved.length > 0) badge.removeAttribute('hidden'); else badge.setAttribute('hidden', '');
        }
        var btns = document.querySelectorAll('.tj-bookmark-btn[data-slug]');
        Array.prototype.forEach.call(btns, function (btn) {
          var slug = btn.getAttribute('data-slug');
          var active = saved.indexOf(slug) !== -1;
          btn.classList.toggle('is-saved', active);
          btn.setAttribute('aria-pressed', active ? 'true' : 'false');
          var label = btn.querySelector('.tj-bm-label');
          if (label) label.textContent = active ? 'Saved' : 'Save';
        });
      }
      document.addEventListener('click', function (e) {
        var btn = e.target.closest && e.target.closest('.tj-bookmark-btn[data-slug]');
        if (!btn) return;
        e.preventDefault();
        var slug = btn.getAttribute('data-slug');
        if (!slug) return;
        var saved = getBookmarks();
        var idx = saved.indexOf(slug);
        if (idx !== -1) saved.splice(idx, 1); else saved.unshift(slug);
        setBookmarks(saved);
        syncBookmarkUi();
        if (window.tjRenderBookmarksPage) window.tjRenderBookmarksPage();
      });
      syncBookmarkUi();

      var bmRoot = document.getElementById('tj-bookmarks-root');
      if (bmRoot) {
        var cachedIndex = null;
        function renderBookmarksPage() {
          var saved = getBookmarks();
          if (!cachedIndex) return;
          var bySlug = {};
          cachedIndex.forEach(function (item) { if (item.slug) bySlug[item.slug] = item; });
          var items = saved.map(function (s) { return bySlug[s]; }).filter(Boolean);
          var countEl = document.getElementById('tj-bm-meta');
          var clearBtn = document.getElementById('tj-bm-clear');
          if (clearBtn) clearBtn.hidden = items.length === 0;
          if (countEl) {
            var mins = items.reduce(function (a, b) { return a + (b.readingTime || 5); }, 0);
            countEl.textContent = items.length ? (items.length + ' saved ' + (items.length === 1 ? 'article' : 'articles') + ' · ~' + mins + ' min reading queue') : 'No saved articles yet';
          }
          if (!items.length) {
            bmRoot.innerHTML = '<div class="bookmarks-empty"><h2>Your reading list is empty</h2><p>Save any technical guide across techjournal to keep a private offline-ready reading queue right in your browser.</p><a href="{{ "/" | relURL }}" class="lead-cta" style="margin-top:14px;">Browse Latest Guides &rarr;</a></div>';
            return;
          }
          bmRoot.innerHTML = '<div class="dispatch-list">' + items.map(function (p) {
            return '<article class="dispatch-row">' +
              '<div class="dispatch-meta"><span class="cat-badge cat-' + String(p.category || 'engineering').toLowerCase().replace(/[^a-z0-9]+/g, '-') + '">' + String(p.category || '') + '</span><span>&middot;</span><span>' + String(p.date || '') + '</span></div>' +
              '<div class="dispatch-copy"><h3><a href="' + p.url + '">' + String(p.title || '') + '</a></h3><p>' + String(p.summary || '') + '</p></div>' +
              '<div class="dispatch-actions">' +
                '<button type="button" class="mini-action-btn" data-pdf-slug="' + p.slug + '">PDF</button>' +
                '<button type="button" class="mini-action-btn is-saved tj-bookmark-btn" data-slug="' + p.slug + '">Remove</button>' +
              '</div>' +
            '</article>';
          }).join('') + '</div>';
        }
        window.tjRenderBookmarksPage = renderBookmarksPage;
        bmRoot.addEventListener('click', function (e) {
          var pdfBtn = e.target.closest && e.target.closest('[data-pdf-slug]');
          if (!pdfBtn || !cachedIndex) return;
          var s = pdfBtn.getAttribute('data-pdf-slug');
          var item = cachedIndex.find(function (x) { return x.slug === s; });
          if (item && window.tjDownloadRemoteArticlePdf) window.tjDownloadRemoteArticlePdf(item);
        });
        var clearBtn = document.getElementById('tj-bm-clear');
        if (clearBtn) {
          clearBtn.addEventListener('click', function () {
            setBookmarks([]);
            syncBookmarkUi();
            renderBookmarksPage();
          });
        }
        fetch('{{ "index.json" | relURL }}')
          .then(function (r) { return r.json(); })
          .then(function (data) { cachedIndex = Array.isArray(data) ? data : []; renderBookmarksPage(); })
          .catch(function () { cachedIndex = []; renderBookmarksPage(); });
      }
    })();

    (function () {
      var backdrop = document.getElementById('kestrel-search-backdrop');
      var input = document.getElementById('kestrel-search-input');
      var resultsEl = document.getElementById('kestrel-search-results');
      var countEl = document.getElementById('kestrel-search-count');
      var openBtn = document.getElementById('kestrel-open-search');
      var closeBtn = document.getElementById('kestrel-search-close');
      var indexCache = null;

      function esc(s) {
        return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
      }
      function slugCat(c) {
        return String(c || 'tech').toLowerCase().replace(/[^a-z0-9]+/g, '-');
      }
      function renderResults(q) {
        var list = indexCache || [];
        var query = (q || '').trim().toLowerCase();
        var matches = !query ? list.slice(0, 6) : list.filter(function (p) {
          return (
            String(p.title || '').toLowerCase().indexOf(query) !== -1 ||
            String(p.summary || '').toLowerCase().indexOf(query) !== -1 ||
            String(p.category || '').toLowerCase().indexOf(query) !== -1 ||
            (Array.isArray(p.tags) && p.tags.join(' ').toLowerCase().indexOf(query) !== -1)
          );
        });
        countEl.textContent = list.length + ' stories indexed';
        if (!matches.length) {
          resultsEl.innerHTML = '<div class="search-empty">No stories matched &ldquo;' + esc(q) + '&rdquo;.</div>';
          return;
        }
        resultsEl.innerHTML = matches.map(function (p) {
          return '<a class="search-item" href="' + esc(p.url) + '">' +
            '<div class="search-item-meta">' +
              '<span class="cat-badge cat-' + slugCat(p.category) + '">' + esc(p.category || 'Tech') + '</span>' +
              '<span>&middot;</span><span>' + esc(p.date) + '</span>' +
              (p.readingTime ? '<span>&middot;</span><span>' + p.readingTime + ' min read</span>' : '') +
            '</div>' +
            '<div class="search-item-title">' + esc(p.title) + '</div>' +
            (p.summary ? '<div class="search-item-sum">' + esc(p.summary) + '</div>' : '') +
          '</a>';
        }).join('');
      }
      function openSearch() {
        backdrop.removeAttribute('hidden');
        backdrop.setAttribute('aria-hidden', 'false');
        input.value = '';
        setTimeout(function () { input.focus(); }, 15);
        if (indexCache) {
          renderResults('');
        } else {
          fetch('{{ "index.json" | relURL }}')
            .then(function (r) { return r.json(); })
            .then(function (data) {
              indexCache = Array.isArray(data) ? data : [];
              renderResults(input.value);
            })
            .catch(function () {
              indexCache = [];
              renderResults(input.value);
            });
        }
      }
      function closeSearch() {
        backdrop.setAttribute('hidden', '');
        backdrop.setAttribute('aria-hidden', 'true');
      }
      if (openBtn) openBtn.addEventListener('click', openSearch);
      if (closeBtn) closeBtn.addEventListener('click', closeSearch);
      backdrop.addEventListener('click', function (e) { if (e.target === backdrop) closeSearch(); });
      input.addEventListener('input', function () { renderResults(input.value); });
      window.addEventListener('keydown', function (e) {
        if ((e.metaKey || e.ctrlKey) && !e.shiftKey && e.key.toLowerCase() === 'k') {
          e.preventDefault();
          if (backdrop.hasAttribute('hidden')) openSearch(); else closeSearch();
        } else if (e.key === 'Escape' && !backdrop.hasAttribute('hidden')) {
          closeSearch();
        }
      });
    })();

    // Newsletter smooth jump + live Google Sheets Apps Script submission
    (function () {
      window.tjScrollToNewsletter = function () {
        var topicsCurtain = document.getElementById('tj-topics-curtain');
        var topicsBtn = document.getElementById('tj-topics-btn');
        var mobileDrawer = document.getElementById('tj-mobile-drawer');
        var mobileBtn = document.getElementById('tj-mobile-btn');
        if (topicsCurtain) topicsCurtain.hidden = true;
        if (topicsBtn) {
          topicsBtn.setAttribute('aria-expanded', 'false');
          topicsBtn.classList.remove('is-open');
        }
        if (mobileDrawer) mobileDrawer.hidden = true;
        if (mobileBtn) mobileBtn.setAttribute('aria-expanded', 'false');

        var target = document.getElementById('newsletter-signup');
        if (!target) {
          window.location.href = '{{ "/" | relURL }}#newsletter-signup';
          return;
        }
        target.scrollIntoView({ behavior: 'smooth', block: 'center' });
        setTimeout(function () {
          var emailInput = document.getElementById('newsletter-email');
          if (emailInput) emailInput.focus({ preventScroll: true });
        }, 280);
      };

      var form = document.getElementById('tj-newsletter-form');
      if (!form) return;
      var emailEl = document.getElementById('newsletter-email');
      var nameEl = document.getElementById('newsletter-name');
      var deskEl = document.getElementById('newsletter-desk');
      var submitBtn = document.getElementById('tj-newsletter-submit');
      var submitLbl = document.getElementById('tj-newsletter-submit-label');
      var feedbackEl = document.getElementById('tj-newsletter-feedback');
      var emailPattern = /^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/;

      function showFeedback(isError, text) {
        if (!feedbackEl) return;
        feedbackEl.className = 'newsletter-feedback ' + (isError ? 'is-error' : 'is-success');
        feedbackEl.setAttribute('role', isError ? 'alert' : 'status');
        feedbackEl.textContent = text;
        feedbackEl.hidden = false;
      }

      form.addEventListener('submit', function (e) {
        e.preventDefault();
        if (feedbackEl) feedbackEl.hidden = true;

        var email = (emailEl && emailEl.value ? emailEl.value : '').trim().toLowerCase();
        if (!emailPattern.test(email)) {
          showFeedback(true, 'Please enter a valid email address.');
          if (emailEl) emailEl.focus();
          return;
        }

        var webhookUrl = (form.getAttribute('data-webhook') || '').trim();
        if (!webhookUrl) {
          showFeedback(true, 'Newsletter webhook endpoint is not configured.');
          return;
        }

        var payload = {
          email: email,
          name: nameEl && nameEl.value ? nameEl.value.trim() : '',
          desk: deskEl && deskEl.value ? deskEl.value : 'All Desks',
          subscribedAt: new Date().toISOString(),
          source: window.location.pathname || '/'
        };

        if (submitBtn) submitBtn.disabled = true;
        if (submitLbl) submitLbl.textContent = 'Subscribing...';

        fetch(webhookUrl, {
          method: 'POST',
          mode: 'no-cors',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify(payload)
        })
          .then(function () {
            if (emailEl) emailEl.value = '';
            if (nameEl) nameEl.value = '';
            showFeedback(false, 'Subscribed ' + email + '. Thank you for joining the Field Dispatch.');
          })
          .catch(function () {
            showFeedback(true, 'Could not submit subscription right now. Please try again.');
          })
          .finally(function () {
            if (submitBtn) submitBtn.disabled = false;
            if (submitLbl) submitLbl.textContent = 'Subscribe to Dispatch';
          });
      });
    })();
  </script>
  {{ if hugo.IsServer }}
  <script>
    window.addEventListener('keydown', function (e) {
      if ((e.metaKey || e.ctrlKey) && e.shiftKey && e.key.toLowerCase() === 'e') {
        e.preventDefault();
        window.location.href = '{{ "/write/" | relURL }}';
      }
    });
  </script>
  {{ end }}
</body>
</html>
`;

export const HUGO_HEADER_HTML = `{{ $rel := .RelPermalink }}
{{ $isLatest := or .IsHome (and (eq .Section "posts") (ne $rel "/posts/")) }}
{{ $isTopics := and (in $rel "/categories/") (and (not (in $rel "/categories/ai-systems")) (not (in $rel "/categories/engineering"))) }}
{{ $isSeries := in $rel "/series" }}
{{ $isAI := in $rel "/categories/ai-systems" }}
{{ $isEng := in $rel "/categories/engineering" }}
<header class="site-header" id="tj-site-header">
  <div class="container header-grid">
    <a href="{{ "/" | relURL }}" class="brand">
      <span class="brand-word">techjournal</span><span class="brand-slash" aria-hidden="true">/</span>
    </a>

    <nav class="site-nav" aria-label="Primary navigation">
      <a href="{{ "/" | relURL }}" class="{{ if $isLatest }}is-active{{ end }}">Latest</a>
      <button type="button" id="tj-topics-btn" class="nav-drop-btn {{ if $isTopics }}is-active{{ end }}" aria-expanded="false" aria-controls="tj-topics-curtain">
        <span>Topics</span>
        <svg id="tj-topics-chevron" class="nav-chevron" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m6 9 6 6 6-6"></path></svg>
      </button>
      <a href="{{ "/series/" | relURL }}" class="{{ if $isSeries }}is-active{{ end }}">Series</a>
      <a href="{{ "/categories/ai-systems/" | relURL }}" class="{{ if $isAI }}is-active{{ end }}">AI Systems</a>
      <a href="{{ "/categories/engineering/" | relURL }}" class="{{ if $isEng }}is-active{{ end }}">Engineering</a>
    </nav>

    <div class="header-actions">
      <a href="{{ "/bookmarks/" | relURL }}" class="icon-nav-btn {{ if in $rel "/bookmarks" }}is-active{{ end }}" aria-label="Open saved reading list" title="Reading List">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z"></path></svg>
        <span id="tj-bookmark-count" class="bookmark-count-ink" hidden>0</span>
      </a>
      <button type="button" id="tj-theme-btn" class="icon-nav-btn" onclick="toggleTheme()" aria-label="Switch color theme" title="Toggle theme">
        <svg id="tj-theme-sun" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true" hidden><circle cx="12" cy="12" r="4"></circle><path d="M12 2v2"></path><path d="M12 20v2"></path><path d="m4.93 4.93 1.41 1.41"></path><path d="m17.66 17.66 1.41 1.41"></path><path d="M2 12h2"></path><path d="M20 12h2"></path><path d="m6.34 17.66-1.41 1.41"></path><path d="m19.07 4.93-1.41 1.41"></path></svg>
        <svg id="tj-theme-moon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"></path></svg>
      </button>
      <button type="button" id="kestrel-open-search" class="search-trigger" aria-label="Search guides">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="11" cy="11" r="8"></circle><path d="m21 21-4.3-4.3"></path></svg>
        <span class="search-label">Search</span>
        <kbd>&#8984;K</kbd>
      </button>
      <button type="button" class="header-subscribe-btn" onclick="window.tjScrollToNewsletter && window.tjScrollToNewsletter()">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect width="20" height="16" x="2" y="4" rx="2"></rect><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"></path></svg>
        <span>Subscribe</span>
      </button>
      <button type="button" id="tj-mobile-btn" class="mobile-menu-btn" aria-label="Open navigation menu" aria-expanded="false">
        <svg id="tj-mobile-icon-open" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><line x1="4" x2="20" y1="12" y2="12"></line><line x1="4" x2="20" y1="6" y2="6"></line><line x1="4" x2="20" y1="18" y2="18"></line></svg>
        <svg id="tj-mobile-icon-close" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true" hidden><path d="M18 6 6 18"></path><path d="m6 6 12 12"></path></svg>
      </button>
    </div>
  </div>

  <div id="tj-topics-curtain" class="topics-curtain" hidden>
    <div class="container curtain-inner">
      <div class="curtain-grid">
        <a href="{{ "/categories/ai-systems/" | relURL }}" class="curtain-item {{ if in $rel "/categories/ai-systems" }}is-active{{ end }}">
          <div class="curtain-item-head"><span>AI Systems</span><span aria-hidden="true">&nearr;</span></div>
          <p>Local inference math, quantization limits, and production reliability.</p>
        </a>
        <a href="{{ "/categories/engineering/" | relURL }}" class="curtain-item {{ if in $rel "/categories/engineering" }}is-active{{ end }}">
          <div class="curtain-item-head"><span>Engineering</span><span aria-hidden="true">&nearr;</span></div>
          <p>Deterministic verification gates, observability, and local-first code.</p>
        </a>
        <a href="{{ "/categories/linux/" | relURL }}" class="curtain-item {{ if in $rel "/categories/linux" }}is-active{{ end }}">
          <div class="curtain-item-head"><span>Linux</span><span aria-hidden="true">&nearr;</span></div>
          <p>Kernel namespaces, sandboxing, Wayland compositors, and workstation craft.</p>
        </a>
        <a href="{{ "/categories/silicon/" | relURL }}" class="curtain-item {{ if in $rel "/categories/silicon" }}is-active{{ end }}">
          <div class="curtain-item-head"><span>Silicon</span><span aria-hidden="true">&nearr;</span></div>
          <p>Memory bandwidth physics, prefill bottlenecks, and workstation sizing.</p>
        </a>
        <a href="{{ "/categories/security/" | relURL }}" class="curtain-item {{ if in $rel "/categories/security" }}is-active{{ end }}">
          <div class="curtain-item-head"><span>Security</span><span aria-hidden="true">&nearr;</span></div>
          <p>Cryptographic provenance, passkey identity, and phishing defense.</p>
        </a>
        <a href="{{ "/categories/workflows/" | relURL }}" class="curtain-item {{ if in $rel "/categories/workflows" }}is-active{{ end }}">
          <div class="curtain-item-head"><span>Workflows</span><span aria-hidden="true">&nearr;</span></div>
          <p>Durable local-first knowledge tools designed for human judgment.</p>
        </a>
      </div>
      <div class="curtain-foot">
        <div class="curtain-foot-links">
          <a href="{{ "/posts/" | relURL }}">Full Archive &rarr;</a>
          <a href="{{ "/bookmarks/" | relURL }}">Saved Reading List &rarr;</a>
        </div>
        <span>ESC to dismiss</span>
      </div>
    </div>
  </div>

  <div id="tj-mobile-drawer" class="mobile-drawer" hidden>
    <div class="container mobile-drawer-inner">
      <nav class="mobile-primary-links" aria-label="Mobile navigation">
        <a href="{{ "/" | relURL }}" class="{{ if $isLatest }}is-active{{ end }}">Latest</a>
        <a href="{{ "/series/" | relURL }}" class="{{ if $isSeries }}is-active{{ end }}">Series</a>
        <a href="{{ "/categories/ai-systems/" | relURL }}" class="{{ if $isAI }}is-active{{ end }}">AI Systems</a>
        <a href="{{ "/categories/engineering/" | relURL }}" class="{{ if $isEng }}is-active{{ end }}">Engineering</a>
        <a href="{{ "/bookmarks/" | relURL }}" class="{{ if in $rel "/bookmarks" }}is-active{{ end }}">Reading List</a>
      </nav>
      <div class="mobile-desks">
        <div class="mobile-desks-label">Editorial Desks</div>
        <div class="mobile-desks-grid">
          <a href="{{ "/categories/ai-systems/" | relURL }}" class="{{ if in $rel "/categories/ai-systems" }}is-active{{ end }}">AI Systems</a>
          <a href="{{ "/categories/engineering/" | relURL }}" class="{{ if in $rel "/categories/engineering" }}is-active{{ end }}">Engineering</a>
          <a href="{{ "/categories/linux/" | relURL }}" class="{{ if in $rel "/categories/linux" }}is-active{{ end }}">Linux</a>
          <a href="{{ "/categories/silicon/" | relURL }}" class="{{ if in $rel "/categories/silicon" }}is-active{{ end }}">Silicon</a>
          <a href="{{ "/categories/security/" | relURL }}" class="{{ if in $rel "/categories/security" }}is-active{{ end }}">Security</a>
          <a href="{{ "/categories/workflows/" | relURL }}" class="{{ if in $rel "/categories/workflows" }}is-active{{ end }}">Workflows</a>
        </div>
      </div>
      <button type="button" class="mobile-subscribe-btn" onclick="window.tjScrollToNewsletter && window.tjScrollToNewsletter()">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect width="20" height="16" x="2" y="4" rx="2"></rect><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"></path></svg>
        <span>Subscribe to Dispatch</span>
      </button>
    </div>
  </div>
</header>
`;

export const HUGO_FOOTER_HTML = `<footer class="site-footer">
  <div class="container colophon-wrap">
    <div class="colophon-grid">
      <div class="colophon-brand">
        <div class="footer-brand-line">
          <span class="footer-logo">{{ site.Title }}</span>
          <span class="footer-slash" aria-hidden="true">/</span>
        </div>
        <p class="colophon-desc">Independent engineering monographs, reproducible hardware benchmarks, and systems architecture field guides.</p>
        <a href="mailto:info@techjournal.com" class="colophon-mail">info@techjournal.com</a>
      </div>

      <div class="colophon-cols">
        <div>
          <div class="colophon-heading">Editorial Desks</div>
          <ul class="colophon-links">
            <li><a href="{{ "/categories/ai-systems/" | relURL }}">AI Systems</a></li>
            <li><a href="{{ "/categories/engineering/" | relURL }}">Engineering</a></li>
            <li><a href="{{ "/categories/linux/" | relURL }}">Linux</a></li>
            <li><a href="{{ "/categories/silicon/" | relURL }}">Silicon</a></li>
            <li><a href="{{ "/categories/security/" | relURL }}">Security</a></li>
            <li><a href="{{ "/categories/workflows/" | relURL }}">Workflows</a></li>
          </ul>
        </div>
        <div>
          <div class="colophon-heading">Directories</div>
          <ul class="colophon-links">
            <li><a href="{{ "/" | relURL }}">Front Page</a></li>
            <li><a href="{{ "/series/" | relURL }}">Research Series</a></li>
            <li><a href="{{ "/posts/" | relURL }}">Archive</a></li>
            <li><a href="{{ "/bookmarks/" | relURL }}">Saved Reading List</a></li>
            <li><a href="{{ "/sitemap/" | relURL }}">Sitemap</a></li>
          </ul>
        </div>
        <div>
          <div class="colophon-heading">Publication</div>
          <ul class="colophon-links">
            <li><a href="#newsletter-signup" onclick="if(window.tjScrollToNewsletter){event.preventDefault();window.tjScrollToNewsletter();}">Newsletter</a></li>
            <li><a href="{{ "/about/" | relURL }}">About</a></li>
            <li><a href="{{ "/privacy/" | relURL }}">Privacy Policy</a></li>
            <li><a href="{{ "/terms/" | relURL }}">Terms of Use</a></li>
            <li><a href="{{ "sitemap.xml" | relURL }}">XML Sitemap</a></li>
            <li><a href="{{ "index.xml" | relURL }}">RSS Feed</a></li>
          </ul>
        </div>
      </div>
    </div>

    <div class="colophon-bottom">
      <span>&copy; 2026 techjournal. Independent Technical Publication.</span>
      <span class="colophon-note">Zero trackers &middot; Offline PDF editions</span>
    </div>
  </div>
</footer>
`;

export const HUGO_NEWSLETTER_HTML = `{{- $webhook := site.Params.newsletterWebhook | default "https://script.google.com/macros/s/AKfycbwd84JCpEBnTLTZJ_vx0koxPivzW_dVmAzHDKNLfTyX1iZ3Pv6M-cDx7-dytSwikfsuwA/exec" -}}
<section id="newsletter-signup" class="newsletter-section{{ if .IsHome }} newsletter-embedded{{ end }}" aria-labelledby="newsletter-heading">
  <div class="newsletter-card">
    <div class="newsletter-grid">
      <div class="newsletter-pitch">
        <div class="newsletter-kicker">
          <span class="newsletter-dot" aria-hidden="true"></span>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect width="20" height="16" x="2" y="4" rx="2"></rect><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"></path></svg>
          <span>Field Dispatch Newsletter</span>
        </div>
        <h2 id="newsletter-heading" class="newsletter-title">
          Get new systems monographs &amp; hardware benchmarks.
        </h2>
        <p class="newsletter-desc">
          Independent research dispatches sent only when new studies or major benchmark revisions ship. Zero trackers, zero third-party ad networks.
        </p>
      </div>

      <div class="newsletter-form-wrap">
        <form id="tj-newsletter-form" class="newsletter-form" data-webhook="{{ $webhook }}" novalidate>
          <div class="newsletter-fields">
            <div class="newsletter-field newsletter-field-email">
              <label for="newsletter-email">Email Address *</label>
              <input id="newsletter-email" name="email" type="email" required placeholder="engineer@company.com" autocomplete="email" />
            </div>
            <div class="newsletter-field newsletter-field-name">
              <label for="newsletter-name">Name (Optional)</label>
              <input id="newsletter-name" name="name" type="text" placeholder="Alex Chen" autocomplete="name" />
            </div>
            <div class="newsletter-field newsletter-field-desk">
              <label for="newsletter-desk">Focus Track</label>
              <select id="newsletter-desk" name="desk">
                <option value="All Desks">All Desks</option>
                <option value="AI Systems">AI Systems</option>
                <option value="Engineering">Engineering</option>
                <option value="Linux">Linux</option>
                <option value="Silicon">Silicon</option>
                <option value="Security">Security</option>
                <option value="Workflows">Workflows</option>
              </select>
            </div>
          </div>

          <div class="newsletter-form-foot">
            <span class="newsletter-note">Unsubscribe anytime &middot; No tracking pixels</span>
            <button type="submit" id="tj-newsletter-submit" class="subscribe-cta-btn">
              <span id="tj-newsletter-submit-label">Subscribe to Dispatch</span>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="M5 12h14"></path><path d="m12 5 7 7-7 7"></path></svg>
            </button>
          </div>
        </form>

        <div id="tj-newsletter-feedback" class="newsletter-feedback" role="status" hidden></div>
      </div>
    </div>
  </div>
</section>
`;

export const HUGO_IMAGE_PARTIAL_HTML = `{{- $src := .src | default "" -}}
{{- $alt := .alt | default "" -}}
{{- $slot := .slot | default "card" -}}
{{- $eager := .eager | default false -}}
{{- $class := .class | default "" -}}
{{- $clean := strings.TrimPrefix "/" $src -}}
{{- $clean = strings.TrimPrefix "assets/" $clean -}}
{{- $res := "" -}}
{{- if $clean -}}
  {{- $res = resources.Get $clean -}}
  {{- if not $res -}}
    {{- with .page -}}
      {{- $res = .Resources.Get $clean -}}
    {{- end -}}
  {{- end -}}
{{- end -}}
{{- if $res -}}
  {{- $isSvgOrGif := or (eq $res.MediaType.SubType "svg") (eq $res.MediaType.SubType "gif") -}}
  {{- if $isSvgOrGif -}}
    <img src="{{ $res.RelPermalink }}" alt="{{ $alt }}" loading="{{ if $eager }}eager{{ else }}lazy{{ end }}" decoding="async"{{ if $class }} class="{{ $class }}"{{ end }} />
  {{- else if eq $slot "thumb" -}}
    {{- $w1 := $res.Fill "160x100 Center webp q74" -}}
    {{- $w2 := $res.Fill "320x200 Center webp q74" -}}
    {{- $j2 := $res.Fill "320x200 Center jpg q76" -}}
    <picture>
      <source type="image/webp" srcset="{{ $w1.RelPermalink }} 160w, {{ $w2.RelPermalink }} 320w" sizes="140px" />
      <img src="{{ $j2.RelPermalink }}" alt="{{ $alt }}" width="{{ $j2.Width }}" height="{{ $j2.Height }}" loading="lazy" decoding="async"{{ if $class }} class="{{ $class }}"{{ end }} />
    </picture>
  {{- else if eq $slot "hero" -}}
    {{- $w1 := $res.Fill "640x360 Center webp q76" -}}
    {{- $w2 := $res.Fill "1120x630 Center webp q80" -}}
    {{- $j1 := $res.Fill "640x360 Center jpg q78" -}}
    {{- $j2 := $res.Fill "1120x630 Center jpg q80" -}}
    <picture>
      <source type="image/webp" srcset="{{ $w1.RelPermalink }} 640w, {{ $w2.RelPermalink }} 1120w" sizes="(max-width: 768px) 100vw, 760px" />
      <img src="{{ $j2.RelPermalink }}" srcset="{{ $j1.RelPermalink }} 640w, {{ $j2.RelPermalink }} 1120w" sizes="(max-width: 768px) 100vw, 760px" alt="{{ $alt }}" width="{{ $j2.Width }}" height="{{ $j2.Height }}" loading="{{ if $eager }}eager{{ else }}lazy{{ end }}" decoding="async"{{ if $eager }} fetchpriority="high"{{ end }}{{ if $class }} class="{{ $class }}"{{ end }} />
    </picture>
  {{- else if eq $slot "prose" -}}
    {{- $targetW := 920 -}}
    {{- if lt $res.Width $targetW }}{{ $targetW = $res.Width }}{{ end -}}
    {{- $smallW := 480 -}}
    {{- if lt $targetW $smallW }}{{ $smallW = $targetW }}{{ end -}}
    {{- $wSmall := $res.Resize (printf "%dx webp q76" $smallW) -}}
    {{- $wLarge := $res.Resize (printf "%dx webp q80" $targetW) -}}
    {{- $jLarge := $res.Resize (printf "%dx jpg q80" $targetW) -}}
    <picture>
      <source type="image/webp" srcset="{{ $wSmall.RelPermalink }} {{ $wSmall.Width }}w, {{ $wLarge.RelPermalink }} {{ $wLarge.Width }}w" sizes="(max-width: 768px) 100vw, 680px" />
      <img src="{{ $jLarge.RelPermalink }}" alt="{{ $alt }}" width="{{ $jLarge.Width }}" height="{{ $jLarge.Height }}" loading="lazy" decoding="async" style="height:auto;"{{ if $class }} class="{{ $class }}"{{ end }} />
    </picture>
  {{- else -}}
    {{- $w1 := $res.Fill "480x300 Center webp q76" -}}
    {{- $w2 := $res.Fill "760x475 Center webp q78" -}}
    {{- $j1 := $res.Fill "480x300 Center jpg q76" -}}
    {{- $j2 := $res.Fill "760x475 Center jpg q78" -}}
    <picture>
      <source type="image/webp" srcset="{{ $w1.RelPermalink }} 480w, {{ $w2.RelPermalink }} 760w" sizes="(max-width: 768px) 100vw, 520px" />
      <img src="{{ $j2.RelPermalink }}" srcset="{{ $j1.RelPermalink }} 480w, {{ $j2.RelPermalink }} 760w" sizes="(max-width: 768px) 100vw, 520px" alt="{{ $alt }}" width="{{ $j2.Width }}" height="{{ $j2.Height }}" loading="{{ if $eager }}eager{{ else }}lazy{{ end }}" decoding="async"{{ if $eager }} fetchpriority="high"{{ end }}{{ if $class }} class="{{ $class }}"{{ end }} />
    </picture>
  {{- end -}}
{{- else if $src -}}
  {{- $resolvedSrc := $src -}}
  {{- if not (or (hasPrefix $src "http://") (hasPrefix $src "https://") (hasPrefix $src "data:")) -}}
    {{- $resolvedSrc = $src | relURL -}}
  {{- end -}}
  <img src="{{ $resolvedSrc }}" alt="{{ $alt }}" loading="{{ if $eager }}eager{{ else }}lazy{{ end }}" decoding="async" referrerpolicy="no-referrer"{{ if $eager }} fetchpriority="high"{{ end }}{{ if $class }} class="{{ $class }}"{{ end }} />
{{- end -}}
`;

export const HUGO_RENDER_IMAGE_HTML = `{{- $alt := .Text | default "" -}}
{{- $title := .Title | default "" -}}
{{- $src := .Destination | default "" -}}
{{- if .IsBlock -}}
<figure class="prose-figure">
  {{ partial "responsive-image.html" (dict "src" $src "alt" $alt "slot" "prose" "page" .Page) }}
  {{- with $title }}<figcaption>{{ . }}</figcaption>{{ else }}{{- with $alt }}<figcaption>{{ . }}</figcaption>{{ end -}}{{ end -}}
</figure>
{{- else -}}
  {{ partial "responsive-image.html" (dict "src" $src "alt" $alt "slot" "prose" "page" .Page) }}
{{- end -}}
`;

export const HUGO_LIST_HTML = `{{ define "main" }}
{{ if .IsHome }}
  {{ $posts := where site.RegularPages "Section" "posts" }}
  {{ if gt (len $posts) 0 }}
    {{ $lead := index $posts 0 }}
    {{ range $posts }}
      {{ if eq .Params.featured "lead" }}{{ $lead = . }}{{ end }}
    {{ end }}

    {{ $secondary := slice }}
    {{ range $posts }}
      {{ if and (ne .RelPermalink $lead.RelPermalink) (eq .Params.featured "secondary") (lt (len $secondary) 2) }}
        {{ $secondary = $secondary | append . }}
      {{ end }}
    {{ end }}
    {{ if eq (len $secondary) 0 }}
      {{ range $posts }}
        {{ if and (ne .RelPermalink $lead.RelPermalink) (lt (len $secondary) 2) }}
          {{ $secondary = $secondary | append . }}
        {{ end }}
      {{ end }}
    {{ end }}

    {{ $used := slice $lead.RelPermalink }}
    {{ range $secondary }}{{ $used = $used | append .RelPermalink }}{{ end }}
    {{ $dispatches := slice }}
    {{ range $posts }}
      {{ if not (in $used .RelPermalink) }}
        {{ $dispatches = $dispatches | append . }}
      {{ end }}
    {{ end }}

    {{ $railPosts := slice }}
    {{ range $posts }}
      {{ if and (ne .RelPermalink $lead.RelPermalink) (lt (len $railPosts) 4) }}
        {{ $railPosts = $railPosts | append . }}
      {{ end }}
    {{ end }}

    {{ $leadCat := "Engineering" }}
    {{ with $lead.Params.categories }}{{ $leadCat = index . 0 }}{{ end }}
    {{ $leadSlug := "" }}
    {{ with $lead.Params.slug }}{{ $leadSlug = . }}{{ else }}{{ with $lead.File }}{{ $leadSlug = .ContentBaseName }}{{ end }}{{ end }}
    {{ $leadImg := "" }}
    {{ with $lead.Params.cover }}{{ with .image }}{{ $leadImg = . }}{{ end }}{{ end }}
    {{ $leadStage := $lead.Params.growthStage | default "" }}
    {{ if not $leadStage }}{{ if and (not $lead.Lastmod.IsZero) ($lead.Lastmod.After $lead.Date) }}{{ $leadStage = "Budding" }}{{ else }}{{ $leadStage = "Seedling" }}{{ end }}{{ end }}
    {{ $leadTended := $lead.Date }}{{ if and (not $lead.Lastmod.IsZero) ($lead.Lastmod.After $lead.Date) }}{{ $leadTended = $lead.Lastmod }}{{ end }}

    <div class="edition-strip">
      <div class="edition-left">
        <span class="edition-dot" aria-hidden="true"></span>
        <span>Issue 2026 / Systems &middot; Silicon &middot; Linux Architecture</span>
      </div>
      <div class="edition-right">
        <span>{{ len $posts }} Indexed Monographs</span>
        <button type="button" class="edition-subscribe-btn" onclick="window.tjScrollToNewsletter && window.tjScrollToNewsletter()">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect width="20" height="16" x="2" y="4" rx="2"></rect><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"></path></svg>
          <span>Subscribe</span>
        </button>
        <a href="{{ "/posts/" | relURL }}" class="edition-index-link">Index &rarr;</a>
      </div>
    </div>

    <section class="broadsheet-split" aria-label="Front page cover story and latest dispatches">
      <div class="broadsheet-grid">
        <div class="broadsheet-lead">
          <div>
            <div class="lead-meta">
              <span class="stage-bar stage-{{ $leadStage | lower }}" aria-hidden="true"></span>
              <span class="cover-kicker">Cover Story</span>
              <span aria-hidden="true">/</span>
              <span class="cat-badge cat-{{ $leadCat | urlize }}">{{ $leadCat }}</span>
              <span aria-hidden="true">/</span>
              <time datetime="{{ $leadTended.Format "2006-01-02" }}">Updated {{ $leadTended.Format "Jan 2, 2006" }}</time>
              <span aria-hidden="true">/</span>
              <span>{{ $lead.ReadingTime }} min read</span>
            </div>
            <h1 class="broadsheet-title"><a href="{{ $lead.RelPermalink }}">{{ $lead.Title }}</a></h1>
            {{ with $lead.Params.summary }}<p class="lead-summary">{{ . }}</p>{{ end }}
            <div class="broadsheet-media">
              {{ if $leadImg }}
              <a href="{{ $lead.RelPermalink }}" class="lead-img-frame broadsheet-img">
                {{ partial "responsive-image.html" (dict "src" $leadImg "alt" ($lead.Params.cover.alt | default $lead.Title) "slot" "hero" "eager" true "page" $lead) }}
              </a>
              {{ else }}
              <a href="{{ $lead.RelPermalink }}" class="lead-fallback-frame">
                <span class="cat-badge cat-{{ $leadCat | urlize }}">techjournal &middot; {{ $leadCat }}</span>
                <strong>{{ $lead.Title }}</strong>
              </a>
              {{ end }}
            </div>
          </div>

          <div>
            {{ with $lead.Params.specs }}
            <dl class="broadsheet-specs-grid">
              {{ range first 4 . }}
              <div class="lead-spec-item">
                <dt>{{ .label }}</dt>
                <dd>{{ .value }}</dd>
              </div>
              {{ end }}
            </dl>
            {{ end }}
            <div class="lead-bottom">
              <div style="display:flex;align-items:center;gap:12px;">
                <a href="{{ $lead.RelPermalink }}" class="lead-cta">Read Cover Story &rarr;</a>
                <button type="button" class="mini-action-btn tj-bookmark-btn" data-slug="{{ $leadSlug }}"><span class="tj-bm-label">Save</span></button>
              </div>
              {{ with $lead.Params.tags }}
              <span class="lead-tags">{{ delimit (first 3 .) " · " }}</span>
              {{ end }}
            </div>
          </div>
        </div>

        <aside class="latest-rail" aria-label="Latest engineering stories">
          <div class="latest-rail-head">
            <h2>The Latest</h2>
            <a href="{{ "/posts/" | relURL }}">Full Archive &rarr;</a>
          </div>
          <div class="latest-rail-list">
            {{ range $rIdx, $rPage := $railPosts }}
            {{ $rCat := "Engineering" }}
            {{ with $rPage.Params.categories }}{{ $rCat = index . 0 }}{{ end }}
            {{ $rSlug := "" }}
            {{ with $rPage.Params.slug }}{{ $rSlug = . }}{{ else }}{{ with $rPage.File }}{{ $rSlug = .ContentBaseName }}{{ end }}{{ end }}
            {{ $rStage := $rPage.Params.growthStage | default "" }}
            {{ if not $rStage }}{{ if and (not $rPage.Lastmod.IsZero) ($rPage.Lastmod.After $rPage.Date) }}{{ $rStage = "Budding" }}{{ else }}{{ $rStage = "Seedling" }}{{ end }}{{ end }}
            {{ $rTended := $rPage.Date }}{{ if and (not $rPage.Lastmod.IsZero) ($rPage.Lastmod.After $rPage.Date) }}{{ $rTended = $rPage.Lastmod }}{{ end }}
            <article class="rail-item">
              <div class="rail-item-meta">
                <div style="display:flex;align-items:center;gap:6px;">
                  <span class="index-num">{{ printf "%02d" (add $rIdx 2) }}</span>
                  <span aria-hidden="true">/</span>
                  <span class="cat-badge cat-{{ $rCat | urlize }}">{{ $rCat }}</span>
                </div>
                <span class="stage-bar stage-{{ $rStage | lower }}" aria-hidden="true"></span>
              </div>
              <h3><a href="{{ $rPage.RelPermalink }}">{{ $rPage.Title }}</a></h3>
              {{ with $rPage.Params.summary }}<p>{{ . }}</p>{{ end }}
              <div class="rail-item-foot">
                <time datetime="{{ $rTended.Format "2006-01-02" }}">Updated {{ $rTended.Format "Jan 2, 2006" }} &middot; {{ $rPage.ReadingTime }}m</time>
                <button type="button" class="rail-save-btn tj-bookmark-btn" data-slug="{{ $rSlug }}"><span class="tj-bm-label">Save</span></button>
              </div>
            </article>
            {{ end }}
          </div>
          <div class="latest-rail-foot">
            <a href="{{ "/series/" | relURL }}">Research Series &rarr;</a>
            <a href="{{ "/bookmarks/" | relURL }}">Reading List &rarr;</a>
          </div>
        </aside>
      </div>
    </section>

    {{ partial "newsletter.html" . }}

    {{ if gt (len $secondary) 0 }}
    <section class="obsidian-spotlight" aria-label="Special architecture and benchmark studies">
      <div class="obsidian-head">
        <div>
          <div class="obsidian-kicker">Special Reports</div>
          <h2>Architecture &amp; Empirical Benchmarks</h2>
        </div>
        <span class="obsidian-note">Verified Engineering Playbooks</span>
      </div>
      <div class="obsidian-grid">
        {{ range $sIdx, $sPage := $secondary }}
        {{ $sCat := "Engineering" }}
        {{ with $sPage.Params.categories }}{{ $sCat = index . 0 }}{{ end }}
        {{ $sSlug := "" }}
        {{ with $sPage.Params.slug }}{{ $sSlug = . }}{{ else }}{{ with $sPage.File }}{{ $sSlug = .ContentBaseName }}{{ end }}{{ end }}
        {{ $sImg := "" }}
        {{ with $sPage.Params.cover }}{{ with .image }}{{ $sImg = . }}{{ end }}{{ end }}
        {{ $sStage := $sPage.Params.growthStage | default "" }}
        {{ if not $sStage }}{{ if and (not $sPage.Lastmod.IsZero) ($sPage.Lastmod.After $sPage.Date) }}{{ $sStage = "Budding" }}{{ else }}{{ $sStage = "Seedling" }}{{ end }}{{ end }}
        {{ $sTended := $sPage.Date }}{{ if and (not $sPage.Lastmod.IsZero) ($sPage.Lastmod.After $sPage.Date) }}{{ $sTended = $sPage.Lastmod }}{{ end }}
        <article class="obsidian-item">
          <div>
            <a href="{{ $sPage.RelPermalink }}" class="obsidian-media">
              {{ if $sImg }}
              {{ partial "responsive-image.html" (dict "src" $sImg "alt" ($sPage.Params.cover.alt | default $sPage.Title) "slot" "card" "page" $sPage) }}
              {{ else }}
              <span class="feature-img-fallback">{{ $sCat }}</span>
              {{ end }}
            </a>
            <div class="obsidian-meta">
              <span class="stage-bar stage-{{ $sStage | lower }}" aria-hidden="true"></span>
              <span class="obsidian-num">{{ printf "%02d" (add $sIdx 2) }}</span>
              <span aria-hidden="true">/</span>
              <span class="obsidian-cat">{{ $sCat }}</span>
              <span aria-hidden="true">/</span>
              <time datetime="{{ $sTended.Format "2006-01-02" }}">Updated {{ $sTended.Format "Jan 2, 2006" }}</time>
              <span aria-hidden="true">/</span>
              <span>{{ $sPage.ReadingTime }} min read</span>
            </div>
            <h3><a href="{{ $sPage.RelPermalink }}">{{ $sPage.Title }}</a></h3>
            {{ with $sPage.Params.summary }}<p>{{ . }}</p>{{ end }}
          </div>
          <div class="obsidian-foot">
            <a href="{{ $sPage.RelPermalink }}" class="obsidian-link">Read full study &rarr;</a>
            <button type="button" class="obsidian-save-btn tj-bookmark-btn" data-slug="{{ $sSlug }}"><span class="tj-bm-label">Save</span></button>
          </div>
        </article>
        {{ end }}
      </div>
    </section>
    {{ end }}

    {{ with site.Taxonomies.series }}
    <section class="tracks-band" aria-label="Curated research tracks">
      <div class="tracks-head">
        <h2>Curated Research Tracks</h2>
        <a href="{{ "/series/" | relURL }}">All Series &rarr;</a>
      </div>
      <div class="tracks-grid">
        {{ $tIdx := 0 }}
        {{ range first 4 .ByCount }}
        {{ $tIdx = add $tIdx 1 }}
        <a href="{{ .Page.RelPermalink }}" class="track-item">
          <div class="track-meta">
            <span>Track {{ printf "%02d" $tIdx }}</span>
            <span>{{ .Count }} {{ if eq .Count 1 }}study{{ else }}studies{{ end }}</span>
          </div>
          <div class="track-title">{{ .Page.Title }}</div>
        </a>
        {{ end }}
      </div>
    </section>
    {{ end }}

    {{ if gt (len $dispatches) 0 }}
    <section class="dispatch-band" aria-label="Technical research index">
      <div class="band-head band-head-ruled band-head-wrap">
        <div>
          <h2>Research Index</h2>
          <span class="band-submeta">{{ len $dispatches }} entries</span>
        </div>
        <nav class="dispatch-topics" aria-label="Filter research index by topic">
          <a href="{{ "/" | relURL }}" class="is-active">All</a>
          <a href="{{ "/categories/ai-systems/" | relURL }}">AI Systems</a>
          <a href="{{ "/categories/engineering/" | relURL }}">Engineering</a>
          <a href="{{ "/categories/linux/" | relURL }}">Linux</a>
          <a href="{{ "/categories/silicon/" | relURL }}">Silicon</a>
          <a href="{{ "/categories/security/" | relURL }}">Security</a>
          <a href="{{ "/categories/workflows/" | relURL }}">Workflows</a>
        </nav>
      </div>
      <div class="dispatch-list">
        {{ range $dIdx, $dPage := $dispatches }}
        {{ $dCat := "Engineering" }}
        {{ with $dPage.Params.categories }}{{ $dCat = index . 0 }}{{ end }}
        {{ $dSlug := "" }}
        {{ with $dPage.Params.slug }}{{ $dSlug = . }}{{ else }}{{ with $dPage.File }}{{ $dSlug = .ContentBaseName }}{{ end }}{{ end }}
        {{ $dImg := "" }}
        {{ with $dPage.Params.cover }}{{ with .image }}{{ $dImg = . }}{{ end }}{{ end }}
        {{ $dStage := $dPage.Params.growthStage | default "" }}
        {{ if not $dStage }}{{ if and (not $dPage.Lastmod.IsZero) ($dPage.Lastmod.After $dPage.Date) }}{{ $dStage = "Budding" }}{{ else }}{{ $dStage = "Seedling" }}{{ end }}{{ end }}
        {{ $dTended := $dPage.Date }}{{ if and (not $dPage.Lastmod.IsZero) ($dPage.Lastmod.After $dPage.Date) }}{{ $dTended = $dPage.Lastmod }}{{ end }}
        <article class="dispatch-row dispatch-row-thumb">
          <div class="dispatch-meta">
            <div style="display:flex;align-items:center;gap:6px;">
              <span class="index-num">{{ printf "%02d" (add $dIdx 1) }}</span>
              <span aria-hidden="true">/</span>
              <span class="cat-badge cat-{{ $dCat | urlize }}">{{ $dCat }}</span>
            </div>
            <div class="dispatch-stage-line">
              <span class="stage-bar stage-{{ $dStage | lower }}" aria-hidden="true"></span>
              <time datetime="{{ $dTended.Format "2006-01-02" }}">Updated {{ $dTended.Format "Jan 2, 2006" }}</time>
            </div>
          </div>
          <div class="dispatch-copy">
            <h3><a href="{{ $dPage.RelPermalink }}">{{ $dPage.Title }}</a></h3>
            {{ with $dPage.Params.summary }}<p>{{ . }}</p>{{ end }}
          </div>
          {{ if $dImg }}
          <a href="{{ $dPage.RelPermalink }}" class="dispatch-thumb">
            {{ partial "responsive-image.html" (dict "src" $dImg "alt" ($dPage.Params.cover.alt | default $dPage.Title) "slot" "thumb" "page" $dPage) }}
          </a>
          {{ end }}
          <div class="dispatch-actions">
            <span class="dispatch-time">{{ $dPage.ReadingTime }}m</span>
            <button type="button" class="mini-action-btn tj-bookmark-btn" data-slug="{{ $dSlug }}"><span class="tj-bm-label">Save</span></button>
          </div>
        </article>
        {{ end }}
      </div>
    </section>
    {{ end }}
  {{ end }}

{{ else if eq .RelPermalink "/bookmarks/" }}
  <header class="section-header" style="display:flex;flex-wrap:wrap;align-items:flex-end;justify-content:space-between;gap:16px;">
    <div>
      <div id="tj-bm-meta" class="section-kicker">Saved Reading List &middot; Browser-Local</div>
      <h1 class="section-title">Bookmarked Guides</h1>
      <p class="section-desc">Keep long-form field guides queued privately on this device and export any saved piece cleanly as PDF.</p>
    </div>
    <button type="button" id="tj-bm-clear" class="mini-action-btn" hidden>Clear Reading List</button>
  </header>
  <div id="tj-bookmarks-root">
    <p class="section-desc">Loading reading list...</p>
  </div>

{{ else if eq .Kind "taxonomy" }}
  <header class="section-header">
    <div class="section-kicker">{{ len .Pages }} {{ if eq (len .Pages) 1 }}Topic{{ else }}Topics{{ end }} &middot; techjournal</div>
    <h1 class="section-title">{{ .Title }}</h1>
  </header>
  <div class="dispatch-list">
    {{ range .Pages }}
    <article class="dispatch-row">
      <div class="dispatch-meta">
        <span class="cat-badge">{{ $.Title | singularize }}</span>
      </div>
      <div class="dispatch-copy">
        <h3><a href="{{ .RelPermalink }}">{{ .Title }}</a></h3>
      </div>
      <div class="dispatch-actions">
        <span class="dispatch-time">{{ len .Pages }} {{ if eq (len .Pages) 1 }}guide{{ else }}guides{{ end }}</span>
      </div>
    </article>
    {{ end }}
  </div>

{{ else }}
  {{ $pages := .Pages }}
  {{ if eq (len $pages) 0 }}
    <article class="reading-shell">
      <header class="article-header">
        <div class="article-meta">
          <span class="cat-badge">techjournal</span>
        </div>
        <h1>{{ .Title }}</h1>
        {{ with .Params.summary }}<p class="article-deck">{{ . }}</p>{{ end }}
      </header>
      {{ if eq .RelPermalink "/about/" }}
      <div class="about-logo-specimen" aria-label="techjournal publication emblem">
        <svg width="88" height="88" viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="techjournal monogram">
          <rect x="2" y="2" width="60" height="60" rx="6" fill="#0A0A0C" />
          <path d="M16 21H36V25.5H28.5V46H23.5V25.5H16V21Z" fill="#FFFFFF" />
          <path d="M44.5 21H48.5L38.5 46H34.5L44.5 21Z" fill="#0052FF" />
        </svg>
        <div class="about-logo-lockup">
          <span class="about-logo-word">techjournal<span class="slash">/</span></span>
          <span class="about-logo-sub">Independent Technical Publication</span>
        </div>
      </div>
      {{ end }}
      <div class="prose">
        {{ .Content }}
      </div>
    </article>
  {{ else }}
    <header class="section-header">
      <div class="section-kicker">{{ len $pages }} {{ if eq (len $pages) 1 }}Study{{ else }}Studies{{ end }} &middot; Map of Content</div>
      <h1 class="section-title">{{ .Title }}</h1>
      {{ with .Params.summary }}<p class="section-desc">{{ . }}</p>{{ end }}
    </header>

    {{ $secLead := index $pages 0 }}
    {{ range $pages }}
      {{ if eq (.Params.growthStage | default "") "Evergreen" }}{{ $secLead = . }}{{ end }}
    {{ end }}
    {{ $secCat := "Engineering" }}
    {{ with $secLead.Params.categories }}{{ $secCat = index . 0 }}{{ end }}
    {{ $secSlug := "" }}
    {{ with $secLead.Params.slug }}{{ $secSlug = . }}{{ else }}{{ with $secLead.File }}{{ $secSlug = .ContentBaseName }}{{ end }}{{ end }}
    {{ $secImg := "" }}
    {{ with $secLead.Params.cover }}{{ with .image }}{{ $secImg = . }}{{ end }}{{ end }}
    {{ $secStage := $secLead.Params.growthStage | default "" }}
    {{ if not $secStage }}{{ if and (not $secLead.Lastmod.IsZero) ($secLead.Lastmod.After $secLead.Date) }}{{ $secStage = "Budding" }}{{ else }}{{ $secStage = "Seedling" }}{{ end }}{{ end }}
    {{ $secTended := $secLead.Date }}{{ if and (not $secLead.Lastmod.IsZero) ($secLead.Lastmod.After $secLead.Date) }}{{ $secTended = $secLead.Lastmod }}{{ end }}

    {{ if gt (len $pages) 1 }}
    <section class="moc-panel" aria-label="{{ .Title }} reading sequence">
      <div class="moc-panel-head">
        <div class="moc-kicker">Recommended Reading Sequence</div>
        <a href="{{ $secLead.RelPermalink }}" class="quiet-nav-link">Start Here Anchor &rarr;</a>
      </div>
      <ol class="moc-steps-grid">
        {{ range $mIdx, $mPage := first 4 $pages }}
        {{ $mStage := $mPage.Params.growthStage | default "Seedling" }}
        <li class="moc-step">
          <div class="moc-step-meta">
            <span>{{ printf "%02d" (add $mIdx 1) }}</span>
            <span class="stage-bar stage-{{ $mStage | lower }}" aria-hidden="true"></span>
          </div>
          <a href="{{ $mPage.RelPermalink }}" class="moc-step-title">{{ $mPage.Title }}</a>
        </li>
        {{ end }}
      </ol>
    </section>
    {{ end }}

    <section class="section-lead-split">
      <div class="lead-hero-copy">
        <div>
          <div class="lead-meta">
            <span class="stage-bar stage-{{ $secStage | lower }}" aria-hidden="true"></span>
            <span class="cover-kicker">Start Here</span>
            <span aria-hidden="true">/</span>
            <time datetime="{{ $secTended.Format "2006-01-02" }}">Updated {{ $secTended.Format "Jan 2, 2006" }}</time>
            <span aria-hidden="true">/</span>
            <span>{{ $secLead.ReadingTime }} min read</span>
          </div>
          <h2 class="section-lead-title"><a href="{{ $secLead.RelPermalink }}">{{ $secLead.Title }}</a></h2>
          {{ with $secLead.Params.summary }}<p class="lead-summary">{{ . }}</p>{{ end }}
        </div>
        <div style="margin-top:20px;display:flex;align-items:center;gap:10px;">
          <a href="{{ $secLead.RelPermalink }}" class="lead-cta">Read Anchor Study &rarr;</a>
          {{ if $secSlug }}
          <button type="button" class="mini-action-btn tj-bookmark-btn" data-slug="{{ $secSlug }}"><span class="tj-bm-label">Save</span></button>
          {{ end }}
        </div>
      </div>
      <div class="lead-hero-media">
        {{ if $secImg }}
        <a href="{{ $secLead.RelPermalink }}" class="lead-img-frame">
          {{ partial "responsive-image.html" (dict "src" $secImg "alt" ($secLead.Params.cover.alt | default $secLead.Title) "slot" "card" "eager" true "page" $secLead) }}
        </a>
        {{ else }}
        <a href="{{ $secLead.RelPermalink }}" class="lead-fallback-frame">
          <span class="cat-badge cat-{{ $secCat | urlize }}">Field Bench &middot; {{ $secCat }}</span>
          <strong>{{ $secLead.Title }}</strong>
        </a>
        {{ end }}
      </div>
    </section>

    {{ $secRest := slice }}
    {{ range $pages }}
      {{ if ne .RelPermalink $secLead.RelPermalink }}{{ $secRest = $secRest | append . }}{{ end }}
    {{ end }}
    {{ if gt (len $secRest) 0 }}
    <div class="dispatch-list">
      {{ range $secRest }}
      {{ $dCat := "Engineering" }}
      {{ with .Params.categories }}{{ $dCat = index . 0 }}{{ end }}
      {{ $dSlug := "" }}
      {{ with .Params.slug }}{{ $dSlug = . }}{{ else }}{{ with .File }}{{ $dSlug = .ContentBaseName }}{{ end }}{{ end }}
      {{ $dStage := .Params.growthStage | default "" }}
      {{ if not $dStage }}{{ if and (not .Lastmod.IsZero) (.Lastmod.After .Date) }}{{ $dStage = "Budding" }}{{ else }}{{ $dStage = "Seedling" }}{{ end }}{{ end }}
      {{ $dTended := .Date }}{{ if and (not .Lastmod.IsZero) (.Lastmod.After .Date) }}{{ $dTended = .Lastmod }}{{ end }}
      <article class="dispatch-row">
        <div class="dispatch-meta">
          <span class="stage-bar stage-{{ $dStage | lower }}" aria-hidden="true"></span>
          <span class="cat-badge cat-{{ $dCat | urlize }}">{{ $dCat }}</span>
          <span aria-hidden="true">/</span>
          <time datetime="{{ $dTended.Format "2006-01-02" }}">Updated {{ $dTended.Format "Jan 2, 2006" }}</time>
        </div>
        <div class="dispatch-copy">
          <h3><a href="{{ .RelPermalink }}">{{ .Title }}</a></h3>
          {{ with .Params.summary }}<p>{{ . }}</p>{{ end }}
        </div>
        <div class="dispatch-actions">
          <span class="dispatch-time">{{ .ReadingTime }} min</span>
          {{ if $dSlug }}
          <button type="button" class="mini-action-btn tj-bookmark-btn" data-slug="{{ $dSlug }}"><span class="tj-bm-label">Save</span></button>
          {{ end }}
        </div>
      </article>
      {{ end }}
    </div>
    {{ end }}
  {{ end }}
{{ end }}
{{ end }}
`;

export const HUGO_SINGLE_HTML = `{{ define "main" }}
{{ $cat := .Section | title }}
{{ with .Params.categories }}{{ $cat = index . 0 }}{{ end }}
{{ $artSlug := "" }}
{{ with .Params.slug }}{{ $artSlug = . }}{{ else }}{{ with .File }}{{ $artSlug = .ContentBaseName }}{{ end }}{{ end }}
{{ $stage := .Params.growthStage | default "" }}
{{ if not $stage }}{{ if and (not .Lastmod.IsZero) (.Lastmod.After .Date) }}{{ $stage = "Budding" }}{{ else }}{{ $stage = "Seedling" }}{{ end }}{{ end }}
{{ $tended := .Date }}{{ if and (not .Lastmod.IsZero) (.Lastmod.After .Date) }}{{ $tended = .Lastmod }}{{ end }}
{{ $backlinks := slice }}
{{ range where site.RegularPages "Section" "posts" }}
  {{ if and (ne .RelPermalink $.RelPermalink) $artSlug (in .RawContent $artSlug) }}
    {{ $backlinks = $backlinks | append . }}
  {{ end }}
{{ end }}
<div id="kestrel-read-progress" aria-hidden="true"><div id="kestrel-read-bar"></div></div>
<article class="article-page article-wide">
  <div class="print-masthead" aria-hidden="true">
    <span class="print-brand">techjournal<span class="slash">/</span></span>
    <span class="print-kicker">Independent Technical Monograph</span>
  </div>
  <div class="article-top-nav">
    <a href="{{ "/" | relURL }}" class="quiet-nav-link">&larr; Front Page</a>
    <div class="article-actions-row">
      <button type="button" class="mini-action-btn tj-bookmark-btn" data-slug="{{ $artSlug }}"><span class="tj-bm-label">Save</span></button>
      <button type="button" class="mini-action-btn" onclick="window.tjPrintCurrentArticle({{ $artSlug | jsonify }}, {{ .Title | jsonify }}, {{ $cat | jsonify }}, {{ $tended.Format "Jan 2, 2006" | jsonify }}, {{ .ReadingTime }}, {{ (.Params.summary | default "") | jsonify }})">Print</button>
      <button type="button" class="mini-action-btn" onclick="window.tjDownloadCurrentArticlePdf({{ $artSlug | jsonify }}, {{ .Title | jsonify }}, {{ $cat | jsonify }}, {{ $tended.Format "Jan 2, 2006" | jsonify }}, {{ .ReadingTime }}, {{ (.Params.summary | default "") | jsonify }})">Download PDF</button>
    </div>
  </div>

  <header class="article-header">
    <div class="article-meta">
      <span class="stage-bar stage-{{ $stage | lower }}" aria-hidden="true"></span>
      <span class="cat-badge cat-{{ $cat | urlize }}">{{ $cat }}</span>
      <span>/</span>
      <time datetime="{{ $tended.Format "2006-01-02" }}">Updated {{ $tended.Format "Jan 2, 2006" }}</time>
      {{ if .Lastmod.After .Date }}
      <span>/</span>
      <span>Published {{ .Date.Format "Jan 2, 2006" }}</span>
      {{ end }}
      <span>/</span>
      <span>{{ .ReadingTime }} min read</span>
      {{ with .Params.desk }}<span>/</span><span>{{ . }}</span>{{ end }}
    </div>
    <h1>{{ .Title }}</h1>
    {{ with .Params.summary }}<p class="article-deck">{{ . }}</p>{{ end }}
  </header>

  {{ with .Params.cover }}
    {{ with .image }}
    <figure class="article-cover">
      {{ partial "responsive-image.html" (dict "src" . "alt" ($.Params.cover.alt | default $.Title) "slot" "hero" "eager" true "page" $) }}
      {{ with $.Params.cover.caption }}<figcaption>{{ . }}</figcaption>{{ end }}
    </figure>
    {{ end }}
  {{ end }}

  <div class="article-layout">
    <div class="article-main">
      {{ with .Params.corePrinciple }}
      <section class="core-principle-box" aria-label="Architectural principle">
        <div class="core-principle-kicker">Architectural Principle</div>
        <p class="core-principle-text">{{ . }}</p>
      </section>
      {{ end }}

      <div class="prose article-dropcap">
        {{ .Content }}
      </div>

      {{ with .Params.specs }}
      <section id="tested-configuration" class="article-specs" aria-label="Verified baseline">
        <div class="specs-head">
          <h2>Verified Baseline &middot; Version-Pinned Specs</h2>
          <span>{{ len . }} specs</span>
        </div>
        <dl class="specs-grid">
          {{ range . }}
          <div class="specs-cell">
            <dt>{{ .label }}</dt>
            <dd>{{ .value }}</dd>
          </div>
          {{ end }}
        </dl>
      </section>
      {{ end }}

      {{ with .Params.revisions }}
      <section id="revision-ledger" class="revision-ledger" aria-label="Revision ledger">
        <div class="specs-head">
          <h2>Revision Ledger</h2>
          <span>{{ len . }} {{ if eq (len .) 1 }}update{{ else }}updates{{ end }}</span>
        </div>
        <ul>
          {{ range . }}
          <li>
            <time datetime="{{ .date }}">{{ .date }}</time>
            <span>{{ .note }}</span>
          </li>
          {{ end }}
        </ul>
      </section>
      {{ end }}

      {{ if gt (len $backlinks) 0 }}
      <section id="garden-connections" class="garden-connections" aria-label="Referenced by other studies">
        <div class="specs-head">
          <h2>Referenced By ({{ len $backlinks }})</h2>
          <span>Cross-Referenced Studies</span>
        </div>
        <ul class="backlinks-list">
          {{ range $backlinks }}
          {{ $bCat := "Engineering" }}
          {{ with .Params.categories }}{{ $bCat = index . 0 }}{{ end }}
          {{ $bStage := .Params.growthStage | default "Seedling" }}
          <li>
            <a href="{{ .RelPermalink }}" class="backlink-title">{{ .Title }}</a>
            <span class="backlink-meta"><span class="stage-bar stage-{{ $bStage | lower }}" aria-hidden="true"></span> {{ $bCat }}</span>
          </li>
          {{ end }}
        </ul>
      </section>
      {{ end }}
    </div>

    <aside class="article-rail" aria-label="Study sections">
      <div class="rail-maturity-block">
        <div style="display:flex;align-items:center;justify-content:space-between;">
          <div class="rail-toc-kicker" style="margin-bottom:0;">Revision Depth</div>
          <span class="stage-bar stage-{{ $stage | lower }}" style="width:28px;" aria-hidden="true"></span>
        </div>
        <div class="rail-maturity-dates">
          <div>Updated: {{ $tended.Format "Jan 2, 2006" }}</div>
          <div>Published: {{ .Date.Format "Jan 2, 2006" }}</div>
        </div>
      </div>
      {{ if .TableOfContents }}
      <div class="rail-toc-block">
        <div class="rail-toc-kicker">In This Study</div>
        <div class="rail-toc-nav">{{ .TableOfContents }}</div>
      </div>
      {{ end }}
      {{ with .Params.series }}
      <div class="rail-series-block">
        <div class="rail-toc-kicker">Research Track</div>
        <div class="rail-series-title">{{ index . 0 }}</div>
      </div>
      {{ end }}
      <div class="rail-newsletter-block">
        <div class="rail-newsletter-kicker">Field Dispatch</div>
        <p class="rail-newsletter-copy">Receive new monographs &amp; hardware test notes by email.</p>
        <button type="button" class="rail-subscribe-btn" onclick="window.tjScrollToNewsletter && window.tjScrollToNewsletter()">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect width="20" height="16" x="2" y="4" rx="2"></rect><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"></path></svg>
          <span>Subscribe</span>
        </button>
      </div>
    </aside>
  </div>

  <footer class="article-footer">
    <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px;">
      <div class="article-footer-meta">
        <strong>techjournal</strong>
        {{ with .Params.tags }}
        <span>&middot;</span>
        <span>{{ delimit (first 4 .) " · " }}</span>
        {{ end }}
      </div>
      <div class="article-actions-row">
        <button type="button" class="mini-action-btn tj-bookmark-btn" data-slug="{{ $artSlug }}"><span class="tj-bm-label">Save</span></button>
        <button type="button" class="mini-action-btn" onclick="window.tjPrintCurrentArticle({{ $artSlug | jsonify }}, {{ .Title | jsonify }}, {{ $cat | jsonify }}, {{ $tended.Format "Jan 2, 2006" | jsonify }}, {{ .ReadingTime }}, {{ (.Params.summary | default "") | jsonify }})">Print</button>
        <button type="button" class="mini-action-btn" onclick="window.tjDownloadCurrentArticlePdf({{ $artSlug | jsonify }}, {{ .Title | jsonify }}, {{ $cat | jsonify }}, {{ $tended.Format "Jan 2, 2006" | jsonify }}, {{ .ReadingTime }}, {{ (.Params.summary | default "") | jsonify }})">Download PDF</button>
      </div>
    </div>
    {{ if or .NextInSection .PrevInSection }}
    <div class="article-pager">
      <div>
        {{ with .NextInSection }}
        <a href="{{ .RelPermalink }}" class="pager-link">
          <span class="pager-dir">&larr; Newer Study</span>
          <strong>{{ .Title }}</strong>
        </a>
        {{ end }}
      </div>
      <div class="pager-right">
        {{ with .PrevInSection }}
        <a href="{{ .RelPermalink }}" class="pager-link">
          <span class="pager-dir">Older Study &rarr;</span>
          <strong>{{ .Title }}</strong>
        </a>
        {{ end }}
      </div>
    </div>
    {{ end }}
  </footer>
</article>
<script>
  (function () {
    var bar = document.getElementById('kestrel-read-bar');
    if (!bar) return;
    function updateBar() {
      var h = document.documentElement.scrollHeight - window.innerHeight;
      var pct = h > 0 ? Math.min(100, Math.max(0, (window.scrollY / h) * 100)) : 0;
      bar.style.width = pct + '%';
    }
    window.addEventListener('scroll', updateBar, { passive: true });
    updateBar();
  })();
</script>
{{ end }}
`;

export const HUGO_404_HTML = `{{ define "main" }}
<section class="section-header">
  <div class="section-kicker">404 &middot; Page Not Found</div>
  <h1 class="section-title">That guide or route was not found.</h1>
</section>
<div class="prose" style="max-width: 580px;">
  <p>Return to <a href="{{ "/" | relURL }}">Latest Guides</a>, check your <a href="{{ "/bookmarks/" | relURL }}">Bookmarks</a>, or browse the <a href="{{ "/posts/" | relURL }}">Archive</a>.</p>
</div>
{{ end }}
`;

export const HUGO_SHORTCODE_NOTE = `<aside class="callout">
  <div class="callout-title">{{ with .Get "title" }}{{ . }}{{ else }}Note{{ end }}</div>
  <div class="callout-body">{{ .Inner | markdownify }}</div>
</aside>
`;

export const HUGO_SHORTCODE_TIP = `<aside class="callout callout-tip">
  <div class="callout-title">{{ with .Get "title" }}{{ . }}{{ else }}Tip{{ end }}</div>
  <div class="callout-body">{{ .Inner | markdownify }}</div>
</aside>
`;

export const HUGO_SHORTCODE_WARNING = `<aside class="callout callout-warn">
  <div class="callout-title">{{ with .Get "title" }}{{ . }}{{ else }}Operational Warning{{ end }}</div>
  <div class="callout-body">{{ .Inner | markdownify }}</div>
</aside>
`;

export const HUGO_SHORTCODE_BENCHMARK = `<section class="benchmark-card">
  <div class="benchmark-header">
    <h4 class="benchmark-title">{{ with .Get "title" }}{{ . }}{{ else }}Benchmark Comparison{{ end }}</h4>
    <span class="benchmark-kicker">{{ if eq (.Get "direction") "lower" }}Lower is better{{ else }}Higher is better{{ end }}</span>
  </div>
  <div class="benchmark-rows">
    {{- $unit := .Get "unit" | default "" -}}
    {{- $lines := split (trim .Inner "\\n") "\\n" -}}
    {{- $max := 1.0 -}}
    {{- range $lines -}}
      {{- $line := trim . " \\r" -}}
      {{- if $line -}}
        {{- $parts := split $line "|" -}}
        {{- if gt (len $parts) 1 -}}
          {{- $clean := replace (trim (index $parts 1) " ") "," "" -}}
          {{- $val := float $clean -}}
          {{- if gt $val $max -}}{{ $max = $val }}{{- end -}}
        {{- end -}}
      {{- end -}}
    {{- end -}}
    {{- range $lines -}}
      {{- $line := trim . " \\r" -}}
      {{- if $line -}}
        {{- $parts := split $line "|" -}}
        {{- if gt (len $parts) 1 -}}
          {{- $valStr := trim (index $parts 1) " " -}}
          {{- $valNum := float (replace $valStr "," "") -}}
          {{- $pct := math.Round (mul (div $valNum $max) 100) -}}
          {{- if lt $pct 6 -}}{{ $pct = 6 }}{{- end -}}
          <div class="benchmark-row">
            <div class="benchmark-row-top">
              <span>{{ trim (index $parts 0) " " }}</span>
              <span class="benchmark-val">{{ $valStr }} {{ $unit }}</span>
            </div>
            <div class="bench-bar-track"><div class="bench-bar-fill" style="width: {{ $pct }}%;"></div></div>
            {{ if gt (len $parts) 2 }}<div class="benchmark-note">{{ trim (index $parts 2) " " }}</div>{{ end }}
          </div>
        {{- end -}}
      {{- end -}}
    {{- end -}}
  </div>
</section>
`;

export const HUGO_INDEX_JSON = `{{- $items := slice -}}
{{- range where site.RegularPages "Section" "posts" -}}
  {{- $cat := "Engineering" -}}
  {{- with .Params.categories -}}{{ $cat = index . 0 }}{{- end -}}
  {{- $slug := "" -}}
  {{- with .Params.slug -}}{{- $slug = . -}}{{- else -}}{{- with .File -}}{{- $slug = .ContentBaseName -}}{{- end -}}{{- end -}}
  {{- $tended := .Date -}}{{- if and (not .Lastmod.IsZero) (.Lastmod.After .Date) -}}{{- $tended = .Lastmod -}}{{- end -}}
  {{- $stage := .Params.growthStage | default "Seedling" -}}
  {{- $items = $items | append (dict "slug" $slug "title" .Title "url" .RelPermalink "date" ($tended.Format "Jan 2, 2006") "growthStage" $stage "category" $cat "readingTime" .ReadingTime "summary" (.Params.summary | default "") "tags" (.Params.tags | default slice)) -}}
{{- end -}}
{{- $items | jsonify -}}
`;

export const HUGO_SITEMAP_XML = `{{ printf "<?xml version=\\"1.0\\" encoding=\\"utf-8\\" standalone=\\"yes\\"?>" | safeHTML }}
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  {{- range site.Pages -}}
    {{- $disabled := false -}}
    {{- with .Params.sitemap -}}{{- if .disable -}}{{- $disabled = true -}}{{- end -}}{{- end -}}
    {{- if and (not $disabled) (ne .Kind "404") (not (in .RelPermalink "/write")) (not (in .RelPermalink "/bookmarks")) -}}
  <url>
    <loc>{{ .Permalink }}</loc>
    {{- if not .Lastmod.IsZero }}
    <lastmod>{{ .Lastmod.Format "2006-01-02T15:04:05-07:00" }}</lastmod>
    {{- else if not .Date.IsZero }}
    <lastmod>{{ .Date.Format "2006-01-02T15:04:05-07:00" }}</lastmod>
    {{- end }}
    <changefreq>{{ if .IsHome }}daily{{ else if eq .Section "posts" }}monthly{{ else }}weekly{{ end }}</changefreq>
    <priority>{{ if .IsHome }}1.0{{ else if eq .Section "posts" }}0.8{{ else }}0.6{{ end }}</priority>
  </url>
    {{- end -}}
  {{- end -}}
</urlset>
`;

export const HUGO_ROBOTS_TXT = `User-agent: *
Allow: /
Disallow: /write/
Disallow: /bookmarks/

Sitemap: {{ "sitemap.xml" | absURL }}
`;

export const HUGO_SWISS_CSS = `:root {
  --bg: #ffffff;
  --surface: #f6f7f9;
  --surface-alt: #e6e8ee;
  --ink: #0a0a0c;
  --prose-ink: #232429;
  --muted: #4b4d56;
  --rule: rgba(10, 10, 12, 0.16);
  --rule-strong: rgba(10, 10, 12, 0.28);
  --accent: #0052ff;
  --signal: #e12d1b;
  --emerald: #047857;
  --emerald-hover: #065f46;
  --emerald-ink: #ffffff;
  --accent-contrast: #ffffff;
  --code-font: "JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace;
  --code-size: 13px;
  --link-light: #0052ff;
  --link-dark: #3b82f6;
  --link-decoration: none;
  --font-display: "Outfit", -apple-system, BlinkMacSystemFont, sans-serif;
  --font-sans: "Outfit", -apple-system, BlinkMacSystemFont, sans-serif;
  --font-serif: "Source Serif 4", Georgia, "Times New Roman", serif;
}

html.dark {
  --bg: #071122;
  --surface: #0d1b33;
  --surface-alt: #132645;
  --ink: #f3f6fc;
  --prose-ink: #d4dfee;
  --muted: #93a6c6;
  --rule: rgba(148, 178, 230, 0.18);
  --rule-strong: rgba(148, 178, 230, 0.32);
  --accent: #3b82f6;
  --signal: #ff5a47;
  --emerald: #10b981;
  --emerald-hover: #34d399;
  --emerald-ink: #052e16;
  --accent-contrast: #071122;
}

* { box-sizing: border-box; margin: 0; padding: 0; }

body {
  background-color: var(--bg);
  color: var(--ink);
  font-family: var(--font-sans);
  font-optical-sizing: auto;
  font-feature-settings: "cv02", "cv03", "cv04", "cv11";
  line-height: 1.7;
  letter-spacing: -0.004em;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
  text-rendering: optimizeLegibility;
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}

img {
  image-rendering: -webkit-optimize-contrast;
}

h1, h2, h3, .font-display {
  font-family: var(--font-display);
  font-optical-sizing: auto;
  text-wrap: balance;
}

.container {
  max-width: 1160px;
  width: 100%;
  margin: 0 auto;
  padding: 0 24px;
}

/* Unified 56px Crisp Architectural Navigation + Topics Curtain */
.site-header {
  position: sticky;
  top: 0;
  z-index: 40;
  border-bottom: 1px solid var(--rule);
  background: rgba(255, 255, 255, 0.97);
  backdrop-filter: blur(12px);
}
html.dark .site-header {
  background: rgba(7, 17, 34, 0.97);
}

.header-grid {
  height: 56px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 28px;
}

.brand {
  display: inline-flex;
  align-items: baseline;
  gap: 2px;
  text-decoration: none;
  flex-shrink: 0;
}
.brand-word {
  font-family: var(--font-display);
  font-weight: 800;
  font-size: 1.0625rem;
  line-height: 1;
  text-transform: uppercase;
  letter-spacing: 0.14em;
  color: var(--ink);
  transition: color 0.15s ease;
}
.brand-slash {
  font-family: var(--font-display);
  font-weight: 800;
  font-size: 1.0625rem;
  line-height: 1;
  color: var(--accent);
}
.brand:hover .brand-word { color: var(--accent); }

.site-nav {
  display: flex;
  align-items: center;
  gap: 32px;
}
.site-nav a,
.nav-drop-btn {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 6px 0;
  border: 0;
  background: transparent;
  font-family: inherit;
  font-size: 0.8125rem;
  font-weight: 500;
  letter-spacing: -0.01em;
  color: var(--muted);
  text-decoration: none;
  white-space: nowrap;
  flex-shrink: 0;
  cursor: pointer;
  transition: color 0.15s ease;
}
.site-nav a:hover,
.nav-drop-btn:hover,
.site-nav a.is-active {
  color: var(--ink);
}
.site-nav a.is-active {
  font-weight: 600;
}
.nav-drop-btn.is-active,
.nav-drop-btn.is-open {
  color: var(--accent);
  font-weight: 600;
}
.nav-chevron {
  transition: transform 0.2s ease;
}
.nav-chevron.is-open {
  transform: rotate(180deg);
}

.header-actions {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
}
.icon-nav-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 8px;
  border-radius: 2px;
  border: 1px solid transparent;
  background: transparent;
  color: var(--muted);
  text-decoration: none;
  cursor: pointer;
  white-space: nowrap;
  transition: color 0.15s ease, border-color 0.15s ease, background-color 0.15s ease;
}
.icon-nav-btn:hover {
  color: var(--ink);
  border-color: var(--rule);
}
.icon-nav-btn.is-active {
  color: var(--accent);
  border-color: var(--rule);
  background: var(--surface);
}
.bookmark-count-ink {
  font-family: var(--code-font);
  font-size: 0.6875rem;
  font-variant-numeric: tabular-nums;
  color: var(--accent);
  font-weight: 600;
}

.header-subscribe-btn,
.mobile-subscribe-btn,
.subscribe-cta-btn,
.rail-subscribe-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  border: 0;
  border-radius: 2px;
  background: var(--emerald);
  color: var(--emerald-ink);
  font-family: var(--font-sans);
  font-size: 0.75rem;
  font-weight: 700;
  white-space: nowrap;
  flex-shrink: 0;
  cursor: pointer;
  transition: background-color 0.15s ease, opacity 0.15s ease;
}
.header-subscribe-btn {
  padding: 6px 14px;
}
.mobile-subscribe-btn {
  width: 100%;
  padding: 10px 16px;
}
.subscribe-cta-btn {
  padding: 10px 20px;
}
.rail-subscribe-btn {
  width: 100%;
  padding: 8px 14px;
}
.header-subscribe-btn:hover,
.mobile-subscribe-btn:hover,
.subscribe-cta-btn:hover,
.rail-subscribe-btn:hover {
  background: var(--emerald-hover);
}
.subscribe-cta-btn:disabled {
  opacity: 0.6;
  cursor: default;
}

.mobile-menu-btn {
  display: none;
  align-items: center;
  justify-content: center;
  padding: 7px;
  border-radius: 2px;
  border: 1px solid var(--rule);
  background: transparent;
  color: var(--ink);
  cursor: pointer;
}
.mobile-menu-btn:hover {
  background: var(--surface);
}

.topics-curtain {
  border-top: 1px solid rgba(255, 255, 255, 0.14);
  border-bottom: 2px solid #0052ff;
  background: #0b182e;
  color: #f7f7f9;
  box-shadow: 0 18px 40px rgba(3, 9, 20, 0.28);
}
html.dark .topics-curtain {
  background: #10203b;
  border-bottom-color: #3b82f6;
  box-shadow: 0 22px 50px rgba(3, 9, 20, 0.75);
}
.topics-curtain[hidden],
.mobile-drawer[hidden] {
  display: none;
}
.curtain-inner {
  padding-top: 26px;
  padding-bottom: 26px;
}
.curtain-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  border: 1px solid rgba(255, 255, 255, 0.16);
  border-radius: 2px;
  overflow: hidden;
}
.curtain-item {
  display: block;
  padding: 18px 20px;
  border-right: 1px solid rgba(255, 255, 255, 0.12);
  border-bottom: 1px solid rgba(255, 255, 255, 0.12);
  text-decoration: none;
  transition: background-color 0.15s ease;
}
.curtain-item:hover,
.curtain-item.is-active {
  background: rgba(255, 255, 255, 0.06);
}
.curtain-item-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-family: var(--font-display);
  font-size: 0.9375rem;
  font-weight: 700;
  color: #f5f5f7;
  margin-bottom: 4px;
  transition: color 0.15s ease;
}
.curtain-item.is-active .curtain-item-head,
.curtain-item:hover .curtain-item-head {
  color: #60a5fa;
}
.curtain-item p {
  font-size: 0.75rem;
  line-height: 1.55;
  color: #a1a1aa;
}
.curtain-foot {
  margin-top: 18px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 0.75rem;
  color: #a1a1aa;
}
.curtain-foot-links {
  display: flex;
  align-items: center;
  gap: 24px;
}
.curtain-foot-links a {
  color: #f5f5f7;
  font-weight: 600;
  text-decoration: none;
}
.curtain-foot-links a:hover {
  color: #60a5fa;
}
.curtain-foot span {
  font-family: var(--code-font);
  font-size: 0.6875rem;
  color: #8e9099;
}

.mobile-drawer {
  border-top: 1px solid var(--rule);
  background: rgba(255, 255, 255, 0.98);
  max-height: 80vh;
  overflow-y: auto;
}
html.dark .mobile-drawer {
  background: rgba(7, 17, 34, 0.98);
}
.mobile-drawer-inner {
  padding-top: 18px;
  padding-bottom: 24px;
  display: flex;
  flex-direction: column;
  gap: 22px;
}
.mobile-primary-links {
  display: flex;
  flex-direction: column;
}
.mobile-primary-links a {
  padding: 12px 0;
  border-bottom: 1px solid var(--rule);
  font-family: var(--font-display);
  font-size: 1rem;
  font-weight: 600;
  color: var(--ink);
  text-decoration: none;
}
.mobile-primary-links a.is-active {
  color: var(--accent);
}
.mobile-desks-label {
  font-family: var(--code-font);
  font-size: 0.6875rem;
  text-transform: uppercase;
  letter-spacing: 0.12em;
  color: var(--muted);
  margin-bottom: 10px;
}
.mobile-desks-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
}
.mobile-desks-grid a {
  padding: 10px 14px;
  border-radius: 2px;
  border: 1px solid var(--rule);
  background: var(--surface);
  color: var(--ink);
  font-size: 0.75rem;
  font-weight: 600;
  text-decoration: none;
}
.mobile-desks-grid a.is-active {
  background: #0052ff;
  border-color: #0052ff;
  color: #ffffff;
}
html.dark .mobile-desks-grid a.is-active {
  background: #3b82f6;
  border-color: #3b82f6;
  color: #ffffff;
}
.dispatch-actions, .article-actions-row {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  justify-content: flex-end;
}
.mini-action-btn {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 6px 12px;
  border-radius: 2px;
  border: 1px solid rgba(0, 82, 255, 0.28);
  background: #f4f7ff;
  color: #0041cc;
  font-family: var(--font-sans);
  font-size: 0.75rem;
  font-weight: 500;
  cursor: pointer;
  white-space: nowrap;
  transition: color 0.15s ease, border-color 0.15s ease, background-color 0.15s ease;
}
.mini-action-btn:hover { border-color: rgba(0, 82, 255, 0.55); background: #e6eeff; }
.mini-action-btn.is-saved {
  color: #ffffff;
  border-color: #0052ff;
  background: #0052ff;
}
html.dark .mini-action-btn {
  border-color: var(--rule);
  background: var(--surface);
  color: var(--ink);
}
html.dark .mini-action-btn:hover {
  border-color: #3b82f6;
  color: #60a5fa;
}
html.dark .mini-action-btn.is-saved {
  color: #ffffff;
  border-color: #3b82f6;
  background: #3b82f6;
}
.bookmarks-empty {
  border-radius: 2px;
  border: 1px solid var(--rule);
  background: var(--surface);
  padding: 44px 32px;
  max-width: 600px;
}
.bookmarks-empty h2 {
  font-size: 1.45rem;
  font-weight: 700;
  margin-bottom: 8px;
}
.bookmarks-empty p {
  font-size: 0.92rem;
  color: var(--prose-ink);
}

.search-trigger {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 6px 11px;
  border-radius: 2px;
  border: 1px solid rgba(0, 82, 255, 0.28);
  background: #f4f7ff;
  color: #0041cc;
  font-family: inherit;
  font-size: 0.75rem;
  font-weight: 500;
  cursor: pointer;
  white-space: nowrap;
  transition: border-color 0.15s ease, background-color 0.15s ease;
}
.search-trigger:hover { border-color: rgba(0, 82, 255, 0.55); background: #e6eeff; }
.search-trigger svg { color: #0052ff; }
.search-trigger kbd {
  font-family: var(--code-font);
  font-size: 0.65rem;
  color: #0041cc;
  background: #ffffff;
  border: 1px solid rgba(0, 82, 255, 0.22);
  padding: 1px 4px;
  border-radius: 2px;
}
html.dark .search-trigger {
  border-color: var(--rule);
  background: var(--surface);
  color: var(--ink);
}
html.dark .search-trigger:hover {
  border-color: #3b82f6;
  background: var(--surface);
}
html.dark .search-trigger svg { color: var(--muted); }
html.dark .search-trigger kbd {
  color: var(--muted);
  background: var(--bg);
  border-color: var(--rule);
}

.dispatch-topics {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 20px;
}
.dispatch-topics a {
  position: relative;
  padding: 6px 0;
  font-size: 0.78rem;
  font-weight: 500;
  color: var(--muted);
  text-decoration: none;
  white-space: nowrap;
  transition: color 0.15s ease;
}
.dispatch-topics a:hover { color: var(--ink); }
.dispatch-topics a.is-active {
  color: var(--ink);
  font-weight: 700;
}
.dispatch-topics a.is-active::after {
  content: "";
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  height: 2px;
  background: var(--accent);
}
.band-head-wrap {
  flex-wrap: wrap;
  align-items: flex-end;
  gap: 16px;
}
.band-submeta {
  display: block;
  margin-top: 3px;
}

/* Swiss Edition Strip */
.edition-strip {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding-bottom: 12px;
  margin-bottom: 24px;
  border-bottom: 2px solid var(--ink);
  font-family: var(--code-font);
  font-size: 0.6875rem;
  text-transform: uppercase;
  letter-spacing: 0.14em;
  color: var(--muted);
}
.edition-left {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-weight: 700;
  color: var(--ink);
}
.edition-dot {
  display: inline-block;
  width: 7px;
  height: 7px;
  background: var(--signal);
  flex-shrink: 0;
}
.edition-right {
  display: inline-flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 14px;
}
.edition-subscribe-btn {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 3px 10px;
  border-radius: 2px;
  border: 0;
  background: var(--emerald);
  color: var(--emerald-ink);
  font-family: var(--code-font);
  font-size: 0.65rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.1em;
  cursor: pointer;
  transition: background-color 0.15s ease;
}
.edition-subscribe-btn:hover {
  background: var(--emerald-hover);
}
.edition-index-link {
  color: var(--accent);
  font-weight: 700;
  text-decoration: none;
}
.edition-index-link:hover {
  text-decoration: underline;
  text-underline-offset: 4px;
}

/* Swiss Ink Hierarchy */
.cat-badge {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-family: var(--code-font);
  font-size: 0.6875rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: var(--accent);
}
.index-num {
  font-family: var(--code-font);
  font-weight: 600;
  color: var(--muted);
  font-variant-numeric: tabular-nums;
}
.cat-ai-systems { color: #0052ff; }
.cat-engineering { color: #4338ca; }
.cat-linux { color: #00875a; }
.cat-silicon { color: #7c3aed; }
.cat-security { color: #0a0a0c; }
.cat-workflows { color: #0284c7; }

html.dark .cat-ai-systems { color: #3b82f6; }
html.dark .cat-engineering { color: #818cf8; }
html.dark .cat-linux { color: #30d158; }
html.dark .cat-silicon { color: #c084fc; }
html.dark .cat-security { color: #e4e4e7; }
html.dark .cat-workflows { color: #38bdf8; }

.main-content {
  flex: 1;
  padding-top: 44px;
  padding-bottom: 80px;
}

/* Band 1: Swiss Broadsheet Split */
.broadsheet-split {
  padding-bottom: 56px;
  border-bottom: 1px solid var(--rule);
  margin-bottom: 64px;
}
.broadsheet-grid {
  display: grid;
  grid-template-columns: repeat(12, minmax(0, 1fr));
  gap: 0;
  align-items: stretch;
}
.broadsheet-lead {
  grid-column: span 8;
  padding-right: 40px;
  border-right: 1px solid var(--rule);
  display: flex;
  flex-direction: column;
  justify-content: space-between;
}
.cover-kicker {
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.1em;
  color: var(--ink);
}
.broadsheet-title {
  font-size: clamp(2.15rem, 4.4vw, 3.35rem);
  font-weight: 800;
  line-height: 1.02;
  letter-spacing: -0.04em;
  margin-bottom: 16px;
}
.broadsheet-title a { color: var(--ink); text-decoration: none; }
.broadsheet-title a:hover { color: var(--accent); }
.lead-summary {
  font-family: var(--font-serif);
  font-size: 1.125rem;
  line-height: 1.6;
  letter-spacing: -0.004em;
  color: var(--prose-ink);
  max-width: 62ch;
  margin-bottom: 24px;
}
.broadsheet-media { margin-bottom: 28px; }
.lead-img-frame {
  display: block;
  width: 100%;
  aspect-ratio: 16 / 10;
  border-radius: 2px;
  border: 1px solid var(--rule);
  overflow: hidden;
  background: var(--surface);
}
.broadsheet-img { aspect-ratio: 16 / 9; }
.lead-img-frame picture,
.broadsheet-img picture { display: block; width: 100%; height: 100%; }
.lead-img-frame img,
.broadsheet-img img { width: 100%; height: 100%; object-fit: cover; display: block; }
.broadsheet-specs-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  border: 1px solid var(--rule);
  border-radius: 2px;
  overflow: hidden;
  background: var(--surface);
  margin-bottom: 18px;
}
.lead-spec-item {
  padding: 14px 16px;
  border-right: 1px solid var(--rule);
}
.lead-spec-item:last-child { border-right: 0; }
.lead-spec-item dt {
  font-family: var(--code-font);
  font-size: 0.65rem;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: var(--muted);
  margin-bottom: 4px;
}
.lead-spec-item dd {
  font-size: 0.84rem;
  font-weight: 600;
  color: var(--ink);
  font-variant-numeric: tabular-nums;
}
.lead-cta {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 9px 18px;
  border-radius: 2px;
  background: #0052ff;
  color: #ffffff;
  font-size: 0.78rem;
  font-weight: 600;
  text-decoration: none;
  transition: background-color 0.15s ease;
}
.lead-cta:hover { background: #0041cc; color: #ffffff; }
html.dark .lead-cta { background: #3b82f6; color: #ffffff; }
html.dark .lead-cta:hover { background: #60a5fa; color: #ffffff; }
.latest-rail {
  grid-column: span 4;
  padding-left: 36px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
}
.latest-rail-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  padding-bottom: 14px;
  border-top: 2px solid var(--accent);
  padding-top: 12px;
  border-bottom: 1px solid var(--rule);
}
.latest-rail-head h2 {
  font-family: var(--font-display);
  font-size: 0.75rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.14em;
  color: var(--ink);
}
.latest-rail-head a {
  font-family: var(--code-font);
  font-size: 0.72rem;
  color: var(--accent);
  text-decoration: none;
}
.latest-rail-head a:hover { text-decoration: underline; text-underline-offset: 4px; }
.rail-item {
  padding: 18px 0;
  border-bottom: 1px solid var(--rule);
}
.rail-item-meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-family: var(--code-font);
  font-size: 0.6875rem;
  color: var(--muted);
  margin-bottom: 6px;
}
.rail-item h3 {
  font-size: 1.05rem;
  font-weight: 700;
  line-height: 1.24;
  letter-spacing: -0.022em;
  margin-bottom: 6px;
}
.rail-item h3 a { color: var(--ink); text-decoration: none; }
.rail-item h3 a:hover { color: var(--accent); }
.rail-item p {
  font-family: var(--font-serif);
  font-size: 0.8125rem;
  line-height: 1.52;
  color: var(--muted);
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  margin-bottom: 8px;
}
.rail-item-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-family: var(--code-font);
  font-size: 0.6875rem;
  color: var(--muted);
}
.rail-save-btn {
  border: 0;
  background: transparent;
  color: var(--muted);
  font-family: inherit;
  font-size: 0.6875rem;
  cursor: pointer;
  padding: 0;
}
.rail-save-btn:hover, .rail-save-btn.is-saved { color: var(--accent); font-weight: 600; }
.latest-rail-foot {
  display: flex;
  justify-content: space-between;
  padding-top: 16px;
  font-size: 0.75rem;
}
.latest-rail-foot a { color: var(--ink); text-decoration: none; font-weight: 600; }
.latest-rail-foot a:hover { color: var(--accent); }

/* Band 2: High-Contrast Obsidian Special Reports */
.obsidian-spotlight {
  border-radius: 2px;
  border: 1px solid rgba(255, 255, 255, 0.16);
  background: #09152b;
  color: #f7f7f9;
  padding: 44px 40px;
  margin-bottom: 64px;
}
html.dark .obsidian-spotlight {
  background: #0d1b33;
}
.obsidian-head {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
  padding-bottom: 22px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.14);
}
.obsidian-kicker {
  font-family: var(--code-font);
  font-size: 0.6875rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.14em;
  color: #3b82f6;
  margin-bottom: 4px;
}
.obsidian-head h2 {
  font-size: clamp(1.5rem, 2.8vw, 1.875rem);
  font-weight: 700;
  letter-spacing: -0.03em;
  color: #f5f5f7;
}
.obsidian-note {
  font-family: var(--code-font);
  font-size: 0.75rem;
  color: #a1a1aa;
}
.obsidian-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 44px;
  padding-top: 34px;
}
.obsidian-item {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
}
.obsidian-media {
  display: block;
  width: 100%;
  aspect-ratio: 16 / 10;
  border-radius: 2px;
  border: 1px solid rgba(255, 255, 255, 0.16);
  overflow: hidden;
  background: #122340;
  margin-bottom: 20px;
}
.obsidian-media picture {
  display: block;
  width: 100%;
  height: 100%;
}
.obsidian-media img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
  transition: transform 0.55s cubic-bezier(0.22, 1, 0.36, 1);
}
.obsidian-item:hover .obsidian-media img { transform: scale(1.02); }
.obsidian-meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  font-family: var(--code-font);
  font-size: 0.72rem;
  color: #a1a1aa;
  margin-bottom: 10px;
}
.obsidian-num { font-weight: 600; color: #f5f5f7; }
.obsidian-cat { font-weight: 600; text-transform: uppercase; letter-spacing: 0.06em; color: #60a5fa; }
.obsidian-item h3 {
  font-size: clamp(1.3rem, 2.2vw, 1.625rem);
  font-weight: 700;
  line-height: 1.14;
  letter-spacing: -0.03em;
  margin-bottom: 10px;
}
.obsidian-item h3 a { color: #f5f5f7; text-decoration: none; }
.obsidian-item h3 a:hover { color: #3b82f6; }
.obsidian-item p {
  font-family: var(--font-serif);
  font-size: 0.98rem;
  line-height: 1.62;
  letter-spacing: -0.003em;
  color: #d4d4d8;
  margin-bottom: 20px;
}
.obsidian-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-top: 14px;
  border-top: 1px solid rgba(255, 255, 255, 0.14);
  font-size: 0.75rem;
}
.obsidian-link { color: #60a5fa; font-weight: 600; text-decoration: none; }
.obsidian-link:hover { text-decoration: underline; text-underline-offset: 4px; }
.obsidian-save-btn {
  border: 0;
  background: transparent;
  color: #a1a1aa;
  font-family: inherit;
  font-size: 0.75rem;
  font-weight: 500;
  cursor: pointer;
}
.obsidian-save-btn:hover, .obsidian-save-btn.is-saved { color: #60a5fa; }

/* Band 3: Curated Research Tracks */
.tracks-band { margin-bottom: 64px; }
.tracks-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  padding-bottom: 14px;
  margin-bottom: 20px;
  border-bottom: 1px solid var(--rule);
}
.tracks-head h2 { font-size: 1.125rem; font-weight: 700; letter-spacing: -0.025em; }
.tracks-head a { font-size: 0.75rem; color: var(--accent); text-decoration: none; font-weight: 600; }
.tracks-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  border: 1px solid var(--rule);
  border-radius: 2px;
  overflow: hidden;
}
.track-item {
  display: block;
  padding: 20px;
  border-right: 1px solid var(--rule);
  text-decoration: none;
  transition: background-color 0.15s ease;
}
.track-item:last-child { border-right: 0; }
.track-item:hover { background: var(--surface); }
.track-meta {
  display: flex;
  justify-content: space-between;
  font-family: var(--code-font);
  font-size: 0.6875rem;
  color: var(--muted);
  margin-bottom: 10px;
}
.track-title {
  font-family: var(--font-display);
  font-size: 0.96rem;
  font-weight: 700;
  line-height: 1.28;
  color: var(--ink);
}
.track-item:hover .track-title { color: var(--accent); }

/* Tier 3: Dispatches List & Section Pages */
.dispatch-list { display: flex; flex-direction: column; }
.dispatch-row {
  display: grid;
  grid-template-columns: 230px 1fr 140px;
  gap: 24px;
  padding: 24px 0;
  border-bottom: 1px solid var(--rule);
  align-items: center;
}
.dispatch-row-thumb {
  grid-template-columns: 220px 1fr 140px 92px;
}
.dispatch-thumb {
  display: block;
  width: 100%;
  aspect-ratio: 16 / 10;
  border-radius: 2px;
  border: 1px solid var(--rule);
  overflow: hidden;
  background: var(--surface);
}
.dispatch-thumb picture {
  display: block;
  width: 100%;
  height: 100%;
}
.dispatch-thumb img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}
.dispatch-meta {
  display: flex;
  align-items: center;
  gap: 7px;
  font-size: 0.72rem;
  color: var(--muted);
  font-variant-numeric: tabular-nums;
}
.dispatch-copy h3 {
  font-size: 1.2rem;
  font-weight: 700;
  line-height: 1.24;
  letter-spacing: -0.018em;
  margin-bottom: 5px;
}
.dispatch-copy h3 a { color: var(--ink); text-decoration: none; }
.dispatch-copy h3 a:hover { color: var(--accent); }
.dispatch-copy p { font-family: var(--font-serif); font-size: 0.9375rem; line-height: 1.58; letter-spacing: -0.003em; color: var(--prose-ink); }
.dispatch-time {
  text-align: right;
  font-family: var(--code-font);
  font-size: 0.72rem;
  color: var(--muted);
  font-variant-numeric: tabular-nums;
}

.section-header {
  padding-bottom: 32px;
  border-bottom: 1px solid var(--rule);
  margin-bottom: 40px;
}
.section-kicker {
  font-family: var(--code-font);
  font-size: 0.7rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.14em;
  color: var(--accent);
  margin-bottom: 10px;
}
.section-title {
  font-size: clamp(2.1rem, 4.4vw, 3.1rem);
  font-weight: 700;
  line-height: 1.06;
  letter-spacing: -0.028em;
  margin-bottom: 12px;
}
.section-desc { font-size: 1.02rem; color: var(--prose-ink); max-width: 62ch; }
.section-lead-split {
  display: grid;
  grid-template-columns: repeat(12, minmax(0, 1fr));
  gap: 36px;
  padding-bottom: 40px;
  border-bottom: 1px solid var(--rule);
  margin-bottom: 16px;
  align-items: center;
}
.section-lead-title {
  font-size: clamp(1.6rem, 2.8vw, 2.15rem);
  font-weight: 700;
  line-height: 1.14;
  letter-spacing: -0.022em;
  margin-bottom: 14px;
}
.section-lead-title a { color: var(--ink); text-decoration: none; }
.section-lead-title a:hover { color: var(--accent); }

/* Single Story & Asymmetric Reading Rail */
#kestrel-read-progress {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  height: 2px;
  z-index: 50;
  pointer-events: none;
}
#kestrel-read-bar {
  width: 0%;
  height: 100%;
  background: var(--accent);
  transition: width 0.08s linear;
}

.article-page, .reading-shell {
  max-width: 700px;
  margin: 0 auto;
}
.about-logo-specimen {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 18px;
  padding: 40px 24px;
  margin-bottom: 36px;
  border: 1px solid var(--rule);
  border-radius: 2px;
  background: var(--surface-alt);
  text-align: center;
}
.about-logo-lockup {
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.about-logo-word {
  font-family: var(--font-display);
  font-size: 1.25rem;
  font-weight: 800;
  letter-spacing: 0.16em;
  text-transform: uppercase;
  color: var(--ink);
}
.about-logo-word .slash {
  color: var(--accent);
}
.about-logo-sub {
  font-family: var(--code-font);
  font-size: 0.6875rem;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: var(--muted);
}
.article-page.article-wide {
  max-width: 1060px;
}
.article-layout {
  display: grid;
  grid-template-columns: repeat(12, minmax(0, 1fr));
  gap: 44px;
  align-items: start;
}
.article-main {
  grid-column: span 8;
  max-width: 680px;
}
.article-rail {
  grid-column: span 4;
  position: sticky;
  top: 84px;
  padding: 20px;
  border: 1px solid var(--rule);
  border-radius: 2px;
  background: var(--surface-alt);
  display: flex;
  flex-direction: column;
  gap: 20px;
}
.rail-toc-kicker {
  font-family: var(--code-font);
  font-size: 0.6875rem;
  text-transform: uppercase;
  letter-spacing: 0.12em;
  color: var(--muted);
  margin-bottom: 12px;
}
.rail-toc-nav ul { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 9px; }
.rail-toc-nav ul ul { display: none; }
.rail-toc-nav a {
  font-size: 0.78rem;
  line-height: 1.38;
  font-weight: 500;
  color: var(--muted);
  text-decoration: none;
}
.rail-toc-nav a:hover { color: var(--ink); }
.rail-series-block { padding-top: 20px; border-top: 1px solid var(--rule); }
.rail-series-title { font-family: var(--font-display); font-size: 0.875rem; font-weight: 600; color: var(--ink); }
.rail-newsletter-block {
  padding-top: 20px;
  border-top: 1px solid var(--rule);
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.rail-newsletter-kicker {
  font-family: var(--code-font);
  font-size: 0.6875rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.12em;
  color: var(--emerald);
}
.rail-newsletter-copy {
  font-size: 0.78rem;
  line-height: 1.48;
  color: var(--prose-ink);
}
.article-dropcap > p:first-of-type::first-letter {
  font-family: var(--font-display);
  font-size: 3.1rem;
  font-weight: 800;
  line-height: 0.85;
  float: left;
  margin-right: 0.65rem;
  margin-top: 0.25rem;
  color: var(--ink);
}
.article-top-nav {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 36px;
}
.quiet-nav-link {
  font-size: 0.78rem;
  font-weight: 500;
  color: var(--muted);
  text-decoration: none;
}
.quiet-nav-link:hover { color: var(--ink); }

.article-header {
  padding-bottom: 32px;
  border-bottom: 1px solid var(--rule);
  margin-bottom: 36px;
}
.article-meta {
  font-family: var(--code-font);
  font-size: 0.72rem;
  color: var(--muted);
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 14px;
}
.article-header h1 {
  font-family: var(--font-display);
  font-size: clamp(2rem, 3.6vw, 2.55rem);
  font-weight: 700;
  line-height: 1.1;
  letter-spacing: -0.028em;
  margin-bottom: 16px;
}
.article-deck { font-family: var(--font-serif); font-size: 1.22rem; font-weight: 400; line-height: 1.56; letter-spacing: -0.005em; color: var(--prose-ink); }
.article-desk { margin-top: 14px; font-family: var(--code-font); font-size: 0.72rem; color: var(--muted); }

.article-cover { margin: 0 0 40px; }
.article-cover picture { display: block; width: 100%; }
.article-cover img {
  width: 100%;
  height: auto;
  aspect-ratio: 16 / 9;
  object-fit: cover;
  border-radius: 2px;
  border: 1px solid var(--rule);
  background: var(--surface);
  display: block;
}
.article-cover figcaption { margin-top: 10px; font-family: var(--code-font); font-size: 0.75rem; color: var(--muted); }

.prose {
  font-family: var(--font-sans);
  font-size: 1.03rem;
  font-weight: 420;
  line-height: 1.74;
  color: var(--prose-ink);
}
.prose h2 {
  font-family: var(--font-display);
  font-size: 1.48rem;
  font-weight: 700;
  line-height: 1.22;
  letter-spacing: -0.025em;
  color: var(--ink);
  margin-top: 44px;
  margin-bottom: 16px;
  padding-bottom: 10px;
  border-bottom: 1px solid var(--rule);
}
.prose h3 {
  font-family: var(--font-display);
  font-size: 1.18rem;
  font-weight: 700;
  line-height: 1.3;
  letter-spacing: -0.015em;
  color: var(--ink);
  margin-top: 28px;
  margin-bottom: 10px;
}
.prose p { margin-bottom: 20px; color: var(--prose-ink); }
.prose strong { color: var(--ink); font-weight: 600; }
.prose a {
  color: var(--link-light);
  text-decoration: var(--link-decoration);
  text-underline-offset: 4px;
}
.prose a:hover { text-decoration: underline; }
html.dark .prose a { color: var(--link-dark); }

.prose pre {
  font-family: var(--code-font);
  font-size: var(--code-size);
  line-height: 1.65;
  background: var(--surface);
  color: var(--ink);
  border: 1px solid var(--rule);
  border-radius: 3px;
  padding: 20px;
  overflow-x: auto;
  margin: 24px 0;
}
.prose code {
  font-family: var(--code-font);
  font-size: 0.86em;
  background: var(--surface);
  color: var(--ink);
  padding: 2px 6px;
  border: 1px solid var(--rule);
  border-radius: 3px;
}
.prose pre code { background: none; border: 0; padding: 0; font-size: inherit; }

.prose table {
  font-family: var(--font-sans);
  width: 100%;
  border-collapse: collapse;
  margin: 28px 0;
  font-size: 0.875rem;
}
.prose th, .prose td {
  border-bottom: 1px solid var(--rule);
  padding: 12px 14px;
  text-align: left;
}
.prose th { color: var(--ink); font-weight: 600; border-top: 1px solid var(--rule); }
.prose td { color: var(--prose-ink); }

.callout {
  font-family: var(--font-sans);
  background: var(--surface);
  border: 1px solid var(--rule);
  border-radius: 3px;
  padding: 20px 24px;
  margin: 28px 0;
}
.callout-title {
  font-family: var(--code-font);
  font-size: 0.7rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  margin-bottom: 6px;
  color: var(--accent);
}
.callout-tip .callout-title { color: #00875a; }
html.dark .callout-tip .callout-title { color: #30d158; }
.callout-warn .callout-title { color: #e12d1b; }
html.dark .callout-warn .callout-title { color: #ff5a47; }

.benchmark-card {
  font-family: var(--font-sans);
  background: var(--surface);
  border: 1px solid var(--rule);
  border-radius: 3px;
  padding: 24px;
  margin: 32px 0;
}
.benchmark-header {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  gap: 12px;
  padding-bottom: 14px;
  border-bottom: 1px solid var(--rule);
  margin-bottom: 18px;
}
.benchmark-kicker {
  font-family: var(--code-font);
  font-size: 0.68rem;
  text-transform: uppercase;
  letter-spacing: 0.1em;
  color: var(--muted);
}
.benchmark-title { font-family: var(--font-display); font-size: 1.08rem; font-weight: 700; color: var(--ink); }
.benchmark-rows { display: flex; flex-direction: column; gap: 16px; }
.benchmark-row-top { display: flex; justify-content: space-between; font-size: 0.875rem; font-weight: 500; color: var(--ink); }
.benchmark-val { font-family: var(--code-font); color: var(--accent); font-weight: 600; }
.benchmark-note { font-family: var(--code-font); font-size: 0.72rem; color: var(--muted); margin-top: 4px; }

.bench-bar-track {
  width: 100%;
  height: 6px;
  border-radius: 1px;
  background: var(--surface-alt);
  overflow: hidden;
  margin-top: 8px;
}
.bench-bar-fill {
  height: 100%;
  border-radius: 1px;
  background: var(--accent);
}

.article-specs {
  margin-top: 48px;
  padding-top: 32px;
  border-top: 1px solid var(--rule);
}
.specs-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 18px;
}
.specs-head h2 {
  font-family: var(--code-font);
  font-size: 0.7rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.12em;
  color: var(--ink);
}
.specs-head span {
  font-family: var(--code-font);
  font-size: 0.7rem;
  color: var(--muted);
}
.specs-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  border: 1px solid var(--rule);
  border-radius: 3px;
  background: var(--surface);
  overflow: hidden;
}
.specs-cell {
  padding: 14px 16px;
  border-bottom: 1px solid var(--rule);
  border-right: 1px solid var(--rule);
}
.specs-grid dt {
  font-family: var(--code-font);
  font-size: 0.68rem;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: var(--muted);
  margin-bottom: 3px;
}
.specs-grid dd {
  font-size: 0.875rem;
  font-weight: 500;
  color: var(--ink);
  font-variant-numeric: tabular-nums;
}

.article-footer {
  margin-top: 56px;
  padding-top: 28px;
  border-top: 1px solid var(--rule);
}
.article-footer-meta { font-size: 0.78rem; color: var(--muted); display: flex; flex-wrap: wrap; gap: 8px; }
.article-footer-meta strong { color: var(--ink); }
.article-pager {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 24px;
  margin-top: 28px;
  padding-top: 24px;
  border-top: 1px solid var(--rule);
}
.pager-right { text-align: right; }
.pager-link { display: inline-flex; flex-direction: column; gap: 4px; text-decoration: none; color: var(--ink); }
.pager-dir { font-size: 0.72rem; color: var(--muted); }
.pager-link strong { font-family: var(--font-display); font-size: 0.98rem; font-weight: 700; }
.pager-link:hover strong { color: var(--accent); }

/* Search Modal */
.search-backdrop {
  position: fixed;
  inset: 0;
  z-index: 60;
  background: rgba(3, 9, 20, 0.58);
  backdrop-filter: blur(8px);
  display: flex;
  align-items: flex-start;
  justify-content: center;
  padding: 72px 16px 24px;
}
.search-backdrop[hidden] { display: none; }
.search-dialog {
  width: 100%;
  max-width: 640px;
  border-radius: 2px;
  border: 1px solid var(--rule-strong);
  background: var(--bg);
  overflow: hidden;
  box-shadow: 0 24px 60px rgba(0, 0, 0, 0.24);
}
.search-head {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 14px 18px;
  border-bottom: 1px solid var(--rule);
  color: var(--muted);
}
.search-head input {
  flex: 1;
  background: transparent;
  border: 0;
  color: var(--ink);
  font-family: inherit;
  font-size: 0.9rem;
  outline: none;
}
.search-close-btn {
  background: none;
  border: 0;
  color: var(--muted);
  font-size: 1.25rem;
  line-height: 1;
  cursor: pointer;
}
.search-results { max-height: 400px; overflow-y: auto; }
.search-item {
  display: block;
  padding: 14px 20px;
  border-bottom: 1px solid var(--rule);
  text-decoration: none;
}
.search-item:hover { background: var(--surface); }
.search-item-meta { display: flex; gap: 7px; font-size: 0.7rem; color: var(--muted); margin-bottom: 3px; }
.search-item-title { font-family: var(--font-display); font-weight: 700; font-size: 0.98rem; color: var(--ink); }
.search-item-sum { font-size: 0.78rem; color: var(--prose-ink); margin-top: 2px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.search-empty { padding: 40px 20px; text-align: center; font-size: 0.875rem; color: var(--muted); }
.search-foot {
  display: flex;
  justify-content: space-between;
  padding: 10px 18px;
  background: var(--surface);
  font-family: var(--code-font);
  font-size: 0.68rem;
  color: var(--muted);
}

/* Architectural 3-Column Colophon Footer */
.site-footer {
  border-top: 2px solid var(--ink);
  background: var(--surface);
  padding: 56px 0 36px;
  font-size: 0.75rem;
  color: var(--muted);
}
.colophon-grid {
  display: grid;
  grid-template-columns: 5fr 7fr;
  gap: 40px;
  padding-bottom: 44px;
  border-bottom: 1px solid var(--rule);
}
.footer-brand-line { display: inline-flex; align-items: center; gap: 4px; margin-bottom: 14px; }
.footer-logo { font-family: var(--font-display); font-size: 1rem; font-weight: 800; text-transform: uppercase; letter-spacing: 0.14em; color: var(--ink); }
.footer-slash { color: var(--accent); font-size: 1rem; font-weight: 800; }
.colophon-desc { font-size: 0.875rem; line-height: 1.6; color: var(--prose-ink); max-width: 34ch; margin-bottom: 14px; }
.colophon-mail { font-family: var(--code-font); font-size: 0.75rem; color: var(--ink); text-decoration: none; }
.colophon-mail:hover { color: var(--accent); }
.colophon-cols { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 28px; }
.colophon-heading { font-family: var(--code-font); font-size: 0.6875rem; text-transform: uppercase; letter-spacing: 0.12em; color: var(--muted); margin-bottom: 14px; }
.colophon-links { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 10px; }
.colophon-links a { color: var(--prose-ink); text-decoration: none; }
.colophon-links a:hover { color: var(--accent); }
.colophon-bottom {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 12px;
  padding-top: 24px;
}
.colophon-note { font-family: var(--code-font); font-size: 0.6875rem; }

.prose blockquote {
  margin: 28px 0;
  padding: 20px 8px;
  border-top: 1px solid var(--rule);
  border-bottom: 1px solid var(--rule);
  font-family: var(--font-display);
  font-style: normal;
  font-size: 1.22rem;
  font-weight: 500;
  letter-spacing: -0.015em;
  line-height: 1.45;
  color: var(--ink);
}
.prose ul, .prose ol { margin: 16px 0 20px 24px; }
.prose li { margin-bottom: 6px; }
.prose-figure { margin: 28px 0; }
.prose-figure picture { display: block; width: 100%; }
.prose img,
.prose-figure img {
  display: block;
  width: 100%;
  max-width: 100%;
  height: auto;
  max-height: 520px;
  object-fit: cover;
  border-radius: 2px;
  border: 1px solid var(--rule);
  background: var(--surface);
}
.prose p > img { margin: 24px 0; }
.prose-figure figcaption {
  margin-top: 8px;
  font-family: var(--code-font);
  font-size: 0.75rem;
  color: var(--muted);
}
.prose hr { border: 0; border-top: 1px solid var(--rule); margin: 32px 0; }

/* Embedded Graphical Markdown Studio (/write/) */
.hero-kicker {
  font-family: var(--code-font);
  font-size: 0.7rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.14em;
  color: var(--accent);
  margin-bottom: 6px;
}
.hero-title { font-weight: 700; letter-spacing: -0.025em; color: var(--ink); }
.writer-studio { display: flex; flex-direction: column; gap: 20px; }
.writer-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  gap: 16px;
  flex-wrap: wrap;
  padding-bottom: 20px;
  border-bottom: 1px solid var(--rule);
}
.writer-actions { display: flex; gap: 8px; flex-wrap: wrap; align-items: center; }

.btn-primary {
  background: var(--accent);
  color: var(--accent-contrast);
  border: 0;
  border-radius: 9999px;
  padding: 8px 18px;
  font-size: 0.75rem;
  font-weight: 600;
  cursor: pointer;
  white-space: nowrap;
}
.btn-primary:hover { filter: brightness(0.92); }
.btn-secondary {
  background: var(--surface);
  color: var(--ink);
  border: 0;
  border-radius: 9999px;
  padding: 8px 15px;
  font-size: 0.75rem;
  font-weight: 500;
  cursor: pointer;
  white-space: nowrap;
}
.btn-secondary:hover { background: var(--surface-alt); }
.btn-danger {
  background: transparent;
  color: #b45309;
  border: 1px solid rgba(180, 83, 9, 0.35);
  border-radius: 9999px;
  padding: 8px 13px;
  font-size: 0.75rem;
  font-weight: 500;
  cursor: pointer;
  white-space: nowrap;
}
html.dark .btn-danger { color: #ffd60a; border-color: rgba(255, 214, 10, 0.35); }

.writer-status-bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 12px;
  padding: 14px 18px;
  border-radius: 16px;
  background: var(--surface);
  font-size: 0.75rem;
  color: var(--muted);
}
.writer-status-bar strong, .writer-status-bar code { color: var(--ink); }
.writer-status-bar.ok { color: #0b6e4f; }
html.dark .writer-status-bar.ok { color: #30d158; }
.writer-status-bar.warn { color: #b45309; }
html.dark .writer-status-bar.warn { color: #ffd60a; }

.writer-library {
  border-radius: 20px;
  background: var(--surface);
  padding: 20px;
}
.library-top { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 12px; margin-bottom: 14px; }
.library-tabs { display: inline-flex; gap: 4px; padding: 3px; border-radius: 9999px; background: var(--bg); }
.library-tab { background: transparent; border: 0; border-radius: 9999px; padding: 5px 13px; font-size: 0.75rem; font-weight: 500; color: var(--muted); cursor: pointer; }
.library-tab.active { background: var(--surface); color: var(--ink); font-weight: 600; }
.library-search { border: 0; background: var(--bg); color: var(--ink); border-radius: 9999px; padding: 7px 14px; font-size: 0.8125rem; min-width: 220px; }
.library-list { display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: 12px; max-height: 300px; overflow-y: auto; }
.library-item { display: flex; flex-direction: column; justify-content: space-between; gap: 8px; padding: 14px 16px; border: 1px solid transparent; border-radius: 14px; background: var(--bg); text-align: left; }
.library-item.active { border-color: var(--accent); }
.library-item-meta { font-family: var(--code-font); font-size: 0.7rem; color: var(--muted); display: flex; gap: 6px; flex-wrap: wrap; }
.library-item-title { font-size: 0.875rem; font-weight: 600; color: var(--ink); line-height: 1.35; }
.library-item-actions { display: flex; gap: 10px; align-items: center; margin-top: 4px; }
.library-link-btn { background: none; border: 0; padding: 0; font-size: 0.75rem; font-weight: 500; color: var(--accent); cursor: pointer; text-decoration: none; }
.library-link-btn.danger { color: #b45309; }
html.dark .library-link-btn.danger { color: #ffd60a; }

.writer-meta-card { border-radius: 20px; background: var(--surface); padding: 20px 22px; }
.writer-meta-grid { display: grid; grid-template-columns: repeat(12, minmax(0, 1fr)); gap: 14px; }
.field-8 { grid-column: span 8; }
.field-6 { grid-column: span 6; }
.field-4 { grid-column: span 4; }
.field-12 { grid-column: span 12; }
.field label { display: block; font-size: 0.72rem; font-weight: 500; color: var(--muted); margin-bottom: 5px; }
.field input, .field select {
  width: 100%;
  border: 0;
  border-radius: 12px;
  background: var(--bg);
  color: var(--ink);
  padding: 9px 14px;
  font-size: 0.875rem;
  font-family: inherit;
}
.details-toggle { margin-top: 12px; background: none; border: 0; padding: 0; font-size: 0.75rem; font-weight: 500; color: var(--accent); cursor: pointer; }
.specs-builder { grid-column: span 12; padding-top: 12px; border-top: 1px solid var(--rule); display: flex; flex-direction: column; gap: 8px; }
.spec-row-edit { display: grid; grid-template-columns: 1fr 1.6fr auto; gap: 8px; }
.spec-row-edit input { border: 0; border-radius: 10px; background: var(--bg); color: var(--ink); padding: 7px 12px; font-size: 0.8125rem; }

.writer-toolbar-bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;
  padding: 10px 14px;
  border-radius: 16px;
  background: var(--surface);
  position: relative;
}
.toolbar-group { display: flex; flex-wrap: wrap; gap: 4px; align-items: center; }
.toolbar-sep { width: 1px; height: 18px; background: var(--rule); margin: 0 4px; }
.fmt-btn { border: 0; background: transparent; color: var(--ink); border-radius: 9999px; padding: 5px 10px; font-size: 0.75rem; font-weight: 500; cursor: pointer; white-space: nowrap; }
.fmt-btn:hover { background: var(--bg); }
.fmt-btn.accent { color: var(--accent); }
.writer-popover { border-radius: 16px; background: var(--surface); padding: 18px; display: flex; flex-direction: column; gap: 12px; }
.popover-row { display: grid; grid-template-columns: repeat(auto-fit, minmax(160px, 1fr)); gap: 10px; }
.popover-row input, .popover-row select { border: 0; border-radius: 10px; background: var(--bg); color: var(--ink); padding: 8px 12px; font-size: 0.8125rem; }

.writer-workspace { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; align-items: stretch; }
.writer-workspace.mode-write, .writer-workspace.mode-preview, .writer-workspace.mode-toml { grid-template-columns: minmax(0, 700px); justify-content: center; }
.writer-textarea {
  width: 100%;
  min-height: 540px;
  border: 0;
  border-radius: 20px;
  background: var(--surface);
  color: var(--ink);
  font-family: var(--code-font);
  font-size: var(--code-size);
  line-height: 1.72;
  padding: 24px;
  resize: vertical;
}
.writer-textarea:focus { outline: 2px solid var(--accent); outline-offset: -1px; }
.writer-textarea.drag-over { box-shadow: 0 0 0 3px rgba(0, 113, 227, 0.25); }
.writer-preview { border: 1px solid var(--rule); border-radius: 20px; padding: 28px; min-height: 540px; max-height: 760px; overflow-y: auto; background: var(--bg); }
.preview-cover { width: 100%; aspect-ratio: 16 / 9; object-fit: cover; border-radius: 16px; margin-bottom: 24px; background: var(--surface); }

/* Field Dispatch Newsletter Signup Card */
.newsletter-section {
  max-width: 1160px;
  width: 100%;
  margin: 0 auto 40px;
  padding: 0 24px;
  scroll-margin-top: 80px;
}
.newsletter-section.newsletter-embedded {
  max-width: 100%;
  margin: 0 0 64px;
  padding: 0;
}
.newsletter-card {
  border-radius: 2px;
  border: 1px solid rgba(0, 82, 255, 0.35);
  border-top: 3px solid var(--accent);
  background: #eef3ff;
  box-shadow: 0 8px 24px rgba(0, 82, 255, 0.06);
  overflow: hidden;
}
html.dark .newsletter-card {
  border-color: rgba(59, 130, 246, 0.40);
  border-top-color: #3b82f6;
  background: #0d1b33;
  box-shadow: 0 12px 32px rgba(3, 9, 20, 0.5);
}
.newsletter-grid {
  padding: 36px;
  display: grid;
  grid-template-columns: 5fr 7fr;
  gap: 44px;
  align-items: start;
}
.newsletter-pitch {
  display: flex;
  flex-direction: column;
  gap: 14px;
}
.newsletter-kicker {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-family: var(--code-font);
  font-size: 0.6875rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.14em;
  color: var(--accent);
}
html.dark .newsletter-kicker { color: #60a5fa; }
.newsletter-dot {
  display: inline-block;
  width: 8px;
  height: 8px;
  background: var(--emerald);
  flex-shrink: 0;
}
.newsletter-title {
  font-family: var(--font-display);
  font-size: clamp(1.45rem, 2.4vw, 1.75rem);
  font-weight: 800;
  line-height: 1.1;
  letter-spacing: -0.03em;
  color: var(--ink);
}
.newsletter-desc {
  font-family: var(--font-serif);
  font-size: 0.9375rem;
  line-height: 1.6;
  color: var(--prose-ink);
}
.newsletter-form-wrap {
  display: flex;
  flex-direction: column;
  gap: 14px;
}
.newsletter-form {
  display: flex;
  flex-direction: column;
  gap: 14px;
}
.newsletter-fields {
  display: grid;
  grid-template-columns: 2fr 1fr 1fr;
  gap: 12px;
}
.newsletter-field label {
  display: block;
  font-family: var(--code-font);
  font-size: 0.6875rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: var(--muted);
  margin-bottom: 6px;
}
.newsletter-field input,
.newsletter-field select {
  width: 100%;
  padding: 10px 14px;
  font-family: inherit;
  font-size: 0.875rem;
  border-radius: 2px;
  border: 1px solid rgba(10, 10, 12, 0.22);
  background: #ffffff;
  color: var(--ink);
  transition: border-color 0.15s ease, box-shadow 0.15s ease;
}
html.dark .newsletter-field input,
html.dark .newsletter-field select {
  border-color: rgba(255, 255, 255, 0.20);
  background: #071122;
  color: var(--ink);
}
.newsletter-field input::placeholder { color: #8e9099; }
.newsletter-field input:focus,
.newsletter-field select:focus {
  outline: none;
  border-color: var(--emerald);
  box-shadow: 0 0 0 2px rgba(4, 120, 87, 0.25);
}
html.dark .newsletter-field input:focus,
html.dark .newsletter-field select:focus {
  box-shadow: 0 0 0 2px rgba(16, 185, 129, 0.30);
}
.newsletter-form-foot {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding-top: 2px;
}
.newsletter-note {
  font-family: var(--code-font);
  font-size: 0.75rem;
  color: var(--muted);
}
.newsletter-feedback {
  padding: 12px 14px;
  border-radius: 2px;
  font-size: 0.78rem;
  font-weight: 500;
  line-height: 1.45;
}
.newsletter-feedback[hidden] { display: none; }
.newsletter-feedback.is-success {
  border: 1px solid rgba(4, 120, 87, 0.35);
  background: #ecfdf5;
  color: #065f46;
}
html.dark .newsletter-feedback.is-success {
  border-color: rgba(16, 185, 129, 0.35);
  background: rgba(16, 185, 129, 0.12);
  color: #34d399;
}
.newsletter-feedback.is-error {
  border: 1px solid rgba(225, 45, 27, 0.35);
  background: #fff5f4;
  color: #b42318;
}
html.dark .newsletter-feedback.is-error {
  border-color: rgba(255, 90, 71, 0.35);
  background: rgba(225, 45, 27, 0.12);
  color: #ff8a7a;
}

@media (max-width: 768px) {
  .site-nav,
  .topics-curtain,
  .search-trigger .search-label,
  .search-trigger kbd {
    display: none !important;
  }
  .mobile-menu-btn {
    display: inline-flex;
  }
}

@media (max-width: 900px) {
  .broadsheet-lead {
    grid-column: span 12;
    padding-right: 0;
    border-right: 0;
    padding-bottom: 32px;
    border-bottom: 1px solid var(--rule);
  }
  .latest-rail {
    grid-column: span 12;
    padding-left: 0;
    padding-top: 28px;
  }
  .broadsheet-specs-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .obsidian-spotlight { padding: 32px 22px; }
  .obsidian-grid { grid-template-columns: 1fr; gap: 32px; }
  .tracks-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 20px; }
  .dispatch-row, .dispatch-row-thumb { grid-template-columns: 1fr; gap: 10px; }
  .dispatch-thumb { display: none; }
  .dispatch-time { text-align: left; }
  .section-lead-split { grid-template-columns: 1fr; gap: 24px; }
  .article-main { grid-column: span 12; max-width: 100%; }
  .article-rail { display: none; }
  .newsletter-grid { grid-template-columns: 1fr; gap: 24px; padding: 24px; }
  .newsletter-fields { grid-template-columns: 1fr; }
  .colophon-grid, .colophon-cols { grid-template-columns: 1fr; gap: 28px; }
  .writer-workspace { grid-template-columns: 1fr; }
  .field-8, .field-6, .field-4 { grid-column: span 12; }
  .specs-grid, .article-pager { grid-template-columns: 1fr; }
  .pager-right { text-align: left; }
  .spec-row-edit { grid-template-columns: 1fr; }
}

.print-masthead { display: none; }

@page {
  size: letter;
  margin: 0.68in 0.68in 0.72in;
}

@media print {
  html, html.dark, body {
    background: #ffffff !important;
    color: #1d1d1f !important;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }
  .site-header,
  .site-footer,
  .newsletter-section,
  .article-top-nav,
  .article-rail,
  .article-actions-row,
  .article-pager,
  #kestrel-read-progress,
  .code-copy-btn {
    display: none !important;
  }
  .print-masthead {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    padding-bottom: 10px;
    margin-bottom: 24px;
    border-bottom: 1px solid rgba(0, 0, 0, 0.14);
  }
  .print-brand {
    font-family: var(--font-display);
    font-size: 0.9rem;
    font-weight: 800;
    letter-spacing: 0.14em;
    text-transform: uppercase;
    color: #1d1d1f;
  }
  .print-brand .slash { color: #0052ff; }
  .print-kicker {
    font-family: var(--code-font);
    font-size: 0.65rem;
    letter-spacing: 0.1em;
    text-transform: uppercase;
    color: #5c5e66;
  }
  .main-content,
  .article-page,
  .article-page.article-wide,
  .article-main {
    max-width: 100% !important;
    padding: 0 !important;
    margin: 0 !important;
  }
  .article-layout { display: block !important; }
  .article-cover img { max-height: 3.3in; width: 100%; object-fit: cover; }
  .prose, .prose p, .prose li {
    color: #2c2d33 !important;
    font-size: 10.5pt !important;
    line-height: 1.62 !important;
  }
  .prose h2, .prose h3, .prose h4 {
    color: #0a0a0c !important;
    break-after: avoid;
    page-break-after: avoid;
  }
  .prose pre, .callout, .core-principle-box, .benchmark-card, .article-specs, .revision-ledger, .garden-connections, .prose blockquote, .prose table, figure {
    background: #f4f4f6 !important;
    color: #0a0a0c !important;
    break-inside: avoid;
    page-break-inside: avoid;
  }
  figure { background: transparent !important; }
  .prose pre { white-space: pre-wrap !important; word-break: break-word !important; border: 1px solid rgba(0, 0, 0, 0.14); }
}

/* Color-Only Depth Bars & Swiss Editorial Components */
.stage-bar {
  display: inline-block;
  width: 18px;
  height: 3px;
  flex-shrink: 0;
  vertical-align: middle;
}
.stage-evergreen { background: #00875a; }
html.dark .stage-evergreen { background: #30d158; }
.stage-budding { background: #0052ff; }
html.dark .stage-budding { background: #3b82f6; }
.stage-seedling { background: #8e8e93; }
html.dark .stage-seedling { background: #71717a; }

.dispatch-stage-line {
  font-size: 0.7rem;
  margin-top: 4px;
  display: flex;
  align-items: center;
  gap: 7px;
}

.moc-panel {
  border-radius: 3px;
  border: 1px solid var(--rule);
  background: var(--surface);
  padding: 24px 28px;
  margin-bottom: 36px;
}
.moc-panel-head {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  gap: 16px;
  padding-bottom: 14px;
  margin-bottom: 18px;
  border-bottom: 1px solid var(--rule);
}
.moc-kicker {
  font-family: var(--code-font);
  font-size: 0.68rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.12em;
  color: var(--accent);
}
.moc-steps-grid {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  border: 1px solid var(--rule);
  border-radius: 3px;
  background: var(--bg);
  overflow: hidden;
}
.moc-step {
  padding: 16px;
  border-right: 1px solid var(--rule);
}
.moc-step:last-child { border-right: 0; }
.moc-step-meta {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-family: var(--code-font);
  font-size: 0.68rem;
  margin-bottom: 6px;
}
.moc-step-title {
  font-family: var(--font-display);
  font-size: 0.92rem;
  font-weight: 600;
  line-height: 1.32;
  color: var(--ink);
  text-decoration: none;
}
.moc-step-title:hover { color: var(--accent); }

.core-principle-box {
  border-radius: 3px;
  border: 1px solid var(--rule);
  background: var(--surface);
  padding: 18px 22px;
  margin-bottom: 28px;
}
.core-principle-kicker {
  font-family: var(--code-font);
  font-size: 0.68rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.1em;
  color: var(--accent);
  margin-bottom: 6px;
}
.core-principle-text {
  margin: 0;
  font-size: 0.95rem;
  line-height: 1.58;
  color: var(--ink);
}

.revision-ledger, .garden-connections {
  margin-top: 40px;
  padding-top: 28px;
  border-top: 1px solid var(--rule);
}
.revision-ledger ul, .backlinks-list {
  list-style: none;
  margin: 14px 0 0;
  padding: 0;
}
.revision-ledger li {
  display: flex;
  gap: 16px;
  padding: 8px 0;
  font-size: 0.85rem;
  color: var(--prose-ink);
  border-bottom: 1px solid var(--rule);
}
.revision-ledger li time {
  font-family: var(--code-font);
  font-size: 0.78rem;
  color: var(--muted);
  white-space: nowrap;
}
.backlinks-list li {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  gap: 16px;
  padding: 10px 0;
  border-bottom: 1px solid var(--rule);
}
.backlink-title {
  font-family: var(--font-display);
  font-weight: 600;
  font-size: 0.95rem;
  color: var(--ink);
  text-decoration: none;
}
.backlink-title:hover { color: var(--accent); }
.backlink-meta {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-family: var(--code-font);
  font-size: 0.72rem;
  color: var(--muted);
  white-space: nowrap;
}
.rail-maturity-block {
  padding-bottom: 18px;
  border-bottom: 1px solid var(--rule);
}
.rail-maturity-dates {
  margin-top: 8px;
  font-family: var(--code-font);
  font-size: 0.72rem;
  color: var(--muted);
  line-height: 1.5;
}
@media (max-width: 900px) {
  .moc-steps-grid { grid-template-columns: 1fr; }
  .moc-step { border-right: 0; border-bottom: 1px solid var(--rule); }
  .moc-step:last-child { border-bottom: 0; }
  .tracks-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .track-item { border-bottom: 1px solid var(--rule); }
}
`;

export const HUGO_BOOKMARKS_MD = `+++
title = "Bookmarked Guides"
date = 2026-12-01T08:00:00Z
summary = "Your private local reading list of saved field guides from techjournal, stored strictly on your device."
+++
`;

export const HUGO_ABOUT_MD = `+++
title = "About techjournal"
date = 2026-12-01T08:00:00Z
summary = "techjournal is an independent systems and engineering publication focused on practical problem-solving, empirical hardware benchmarks, and durable craft."
+++

**techjournal** is an independent engineering and systems publication dedicated to reproducible benchmarks, practical architecture, and empirical field testing.

Every study we publish addresses the practical operational challenges software and infrastructure teams encounter in daily production: auditing machine-authored pull requests through deterministic test harnesses, running local open-weight models economically without recurring cloud dependency, isolating autonomous command runners away from sensitive workstation credentials, sizing memory bandwidth honestly against real hardware physics, and preserving durable systems engineering discipline across the entire stack.

## Editorial Principles

- **Empirical Verification Over Summaries:** Every guide pairs architectural analysis with reproducible commands, measured benchmarks, or explicit failure checklists rather than rewritten press notes.
- **Useful Alongside AI:** Instead of publishing shallow trivia an assistant can answer in three seconds, we investigate trade-offs, hardware physics, edge-case hardening, and operational debugging craft.
- **Built for Offline Reading:** Every guide can be bookmarked into your private reading list or saved cleanly as a formatted PDF for offline reference.

## Coverage Desks

- **AI Systems:** Local 32B quantization, KV-cache memory planning, production rate-limit hardening, and hybrid privacy routing.
- **Engineering:** Property testing, diff mutation gates, production observability, flamegraphs, and root-cause debugging.
- **Linux:** Kernel user namespaces, \`bubblewrap\` workstation sandboxes, cgroups v2 limits, and safe agent execution.
- **Silicon, Security & Workflows:** Unified memory bandwidth vs TOPS physics, phishing-resistant FIDO2 hardware keys, and durable SQLite FTS5 local-first vaults.

## Communication & Editorial Charter

- **General Communication:** [info@techjournal.com](mailto:info@techjournal.com)
- **Editorial Desk:** [editorial@techjournal.dev](mailto:editorial@techjournal.dev)

As a living reference monograph series, techjournal treats every field guide as continuously maintained engineering documentation rather than a disposable feed item. Whenever kernel interfaces evolve, new silicon architectures arrive on our test bench, or readers report subtler edge cases from production deployments, we re-measure the underlying numbers, revise the affected playbooks, and record each refinement transparently so practitioners can rely on these pages as a durable, long-term technical archive free from sponsored hype or algorithmic noise.
`;

export const HUGO_PRIVACY_MD = `+++
title = "Privacy Policy"
date = 2026-12-01T08:00:00Z
summary = "techjournal is an independent publication engineered with zero behavioral tracking. Your reading preferences and bookmarked reading list remain strictly inside your own browser."
+++

## 1. Information We Do Not Collect

techjournal does not require user accounts, newsletter sign-in walls, or tracking pixels to read any field guide or download any PDF. We do not deploy third-party ad networks, cross-site fingerprinting scripts, or behavioral analytics beacons.

## 2. Browser-Local Storage

To preserve your comfort settings without a remote account server, techjournal uses standard browser storage solely on your device for:

- **Theme preference** (light mineral mode or obsidian dark mode).
- **Bookmarked Reading List** (the list of guides you save to read later stays strictly local to your browser).
- **Display preferences** if adjusted in reader settings.

None of these entries leave your browser or transmit to external servers. Clearing site data in your browser removes them immediately.

## 3. External Links & Independence

techjournal operates as an independent publication and does not embed third-party ad networks or cross-site tracking scripts. When visiting external websites referenced in articles, please review their respective privacy policies.

## 4. Server Access Logs & Contact

When techjournal is served over HTTPS, standard web server infrastructure may temporarily process request IP addresses and user-agent headers strictly for transport security and uptime diagnostics. For general communication and privacy inquiries, write to [info@techjournal.com](mailto:info@techjournal.com) (or [editorial@techjournal.dev](mailto:editorial@techjournal.dev) for editorial matters).
`;

export const HUGO_TERMS_MD = `+++
title = "Terms of Use"
date = 2026-12-01T08:00:00Z
summary = "Conditions governing reading, PDF downloads, benchmark interpretation, and editorial reuse across techjournal."
+++

## 1. Publication Scope & Independence

techjournal is published as an independent engineering publication. All benchmarks, hardening checklists, and hardware evaluations reflect reproducible measurements on documented configurations.

## 2. Intellectual Property & Fair Citation

Written reporting, benchmark datasets, downloadable PDF editions, and original figures on techjournal belong to techjournal unless otherwise noted. You are welcome to link to any guide, quote brief excerpts with clear attribution to techjournal, and adapt published shell commands, SQL schemas, or verification scripts in your own engineering workflows. Automated bulk scraping to republish full articles is prohibited.

## 3. Configuration Snippets & System Warranty

Shell commands, kernel sandbox wrappers, database settings, and security scripts are provided "as is" for engineering reference. Always back up production systems and verify changes in staging before deploying to live infrastructure.

## 4. Corrections & Updates

Toolchains, models, kernels, and threat landscapes evolve continuously. Significant post-publication revisions are documented with an updated modification date. Reach general communication at [info@techjournal.com](mailto:info@techjournal.com) or send technical errata to [editorial@techjournal.dev](mailto:editorial@techjournal.dev).
`;

export const HUGO_SITEMAP_MD = `+++
title = "Publication Sitemap"
date = 2026-12-01T08:00:00Z
summary = "Complete architectural index of editorial hubs, topic desks, research tracks, and every published guide on techjournal."
+++
`;

export const HUGO_SITEMAP_HTML = `{{ define "main" }}
<header class="section-header">
  <div class="section-kicker">Directory &middot; Sitemap</div>
  <div style="display:flex;flex-wrap:wrap;align-items:flex-end;justify-content:space-between;gap:16px;">
    <div>
      <h1 class="section-title">{{ .Title }}</h1>
      {{ with .Params.summary }}<p class="section-desc">{{ . }}</p>{{ end }}
    </div>
    <a href="{{ "sitemap.xml" | relURL }}" class="mini-action-btn" target="_blank" rel="noopener noreferrer">/sitemap.xml &rarr;</a>
  </div>
</header>

<section style="margin-bottom:48px;">
  <div class="tracks-head">
    <h2>Primary Hubs &amp; Directories</h2>
    <span style="font-family:var(--code-font);font-size:0.75rem;color:var(--muted);">Core Architecture</span>
  </div>
  <div class="dispatch-list">
    <div class="dispatch-row"><div class="dispatch-meta">Route</div><div class="dispatch-copy"><h3><a href="{{ "/" | relURL }}">Front Page</a></h3><p>Lead monograph, dispatch rail, and obsidian special reports.</p></div><div class="dispatch-time">/</div></div>
    <div class="dispatch-row"><div class="dispatch-meta">Route</div><div class="dispatch-copy"><h3><a href="{{ "/series/" | relURL }}">Research Series</a></h3><p>Multi-part thematic study tracks.</p></div><div class="dispatch-time">/series/</div></div>
    <div class="dispatch-row"><div class="dispatch-meta">Route</div><div class="dispatch-copy"><h3><a href="{{ "/posts/" | relURL }}">Complete Archive</a></h3><p>Chronological catalog of all published field guides.</p></div><div class="dispatch-time">/posts/</div></div>
    <div class="dispatch-row"><div class="dispatch-meta">Route</div><div class="dispatch-copy"><h3><a href="{{ "/bookmarks/" | relURL }}">Saved Reading List</a></h3><p>Browser-local offline reading queue.</p></div><div class="dispatch-time">/bookmarks/</div></div>
    <div class="dispatch-row"><div class="dispatch-meta">Route</div><div class="dispatch-copy"><h3><a href="{{ "/about/" | relURL }}">About &amp; Charter</a></h3><p>Editorial standards and coverage scope.</p></div><div class="dispatch-time">/about/</div></div>
  </div>
</section>

<section style="margin-bottom:48px;">
  <div class="tracks-head">
    <h2>Editorial Desks &amp; Field Guides</h2>
    <span style="font-family:var(--code-font);font-size:0.75rem;color:var(--muted);">By Topic Desk</span>
  </div>
  {{ range $name, $taxonomy := site.Taxonomies.categories }}
  <div style="margin-bottom:36px;">
    <div style="display:flex;justify-content:space-between;align-items:baseline;padding-bottom:10px;border-bottom:1px solid var(--rule);margin-bottom:10px;">
      <a href="{{ (printf "/categories/%s/" ($name | urlize)) | relURL }}" class="cat-badge cat-{{ $name | urlize }}" style="text-decoration:none;font-size:0.85rem;">{{ $name | title }}</a>
      <span style="font-family:var(--code-font);font-size:0.75rem;color:var(--muted);">{{ len $taxonomy }} studies</span>
    </div>
    <div class="dispatch-list">
      {{ range $taxonomy.Pages }}
      <article class="dispatch-row">
        <div class="dispatch-meta"><time datetime="{{ .Date.Format "2006-01-02" }}">{{ .Date.Format "Jan 2, 2006" }}</time></div>
        <div class="dispatch-copy"><h3><a href="{{ .RelPermalink }}">{{ .Title }}</a></h3></div>
        <div class="dispatch-time">{{ .ReadingTime }} min</div>
      </article>
      {{ end }}
    </div>
  </div>
  {{ end }}
</section>
{{ end }}
`;

export const HUGO_WRITE_MD = `+++
title = "Writer Studio"
date = 2024-01-01T08:00:00Z
outputs = ["HTML"]
summary = "Local-only composer."

[sitemap]
  disable = true
+++
`;

export const HUGO_WRITE_HTML = `{{ define "main" }}
{{ if hugo.IsServer }}
<div class="writer-studio">
  <section class="writer-header">
    <div>
      <div class="hero-kicker">techjournal &middot; Author Studio</div>
      <h1 class="hero-title" id="writer-page-heading" style="font-size: clamp(1.75rem, 3vw, 2.35rem);">Write &amp; Manage Posts</h1>
    </div>
    <div class="writer-actions">
      <button type="button" class="btn-secondary" id="btn-toggle-library">Posts &amp; Drafts</button>
      <button type="button" class="btn-secondary" id="btn-new-post">New Blank</button>
      <button type="button" class="btn-secondary" id="btn-download-md">Export .md</button>
      <button type="button" class="btn-secondary" id="btn-save-draft">Save Draft</button>
      <button type="button" class="btn-primary" id="btn-publish">Publish Post</button>
    </div>
  </section>

  <div id="writer-status" class="writer-status-bar">
    <span id="writer-status-text">Checking local writer service or folder link...</span>
    <div style="display:flex; gap:8px; align-items:center; flex-wrap:wrap;">
      <button type="button" class="btn-secondary" id="btn-link-folder" style="display:none; padding:5px 11px;">Link Project Folder</button>
      <button type="button" class="btn-secondary" id="btn-copy-cli" style="padding:5px 11px;">Copy Terminal Command</button>
    </div>
  </div>

  <!-- Embedded Post & Draft Browser (Read, Open, Edit, Delete) -->
  <section id="writer-library" class="writer-library" hidden>
    <div class="library-top">
      <div class="library-tabs" role="tablist">
        <button type="button" class="library-tab active" data-filter="all">All</button>
        <button type="button" class="library-tab" data-filter="published">Published</button>
        <button type="button" class="library-tab" data-filter="drafts">Drafts</button>
      </div>
      <input id="library-search" type="search" class="library-search" placeholder="Search posts or slugs..." />
    </div>
    <div id="library-list" class="library-list"></div>
  </section>

  <!-- Post Metadata -->
  <section class="writer-meta-card">
    <div class="writer-meta-grid">
      <div class="field field-8">
        <label for="w-title">Post Title</label>
        <input id="w-title" type="text" placeholder="e.g. Deterministic CI Verification for Rapid Codebases" />
      </div>
      <div class="field field-4">
        <label for="w-section">Section</label>
        <select id="w-section">
          <option value="AI Systems">AI Systems</option>
          <option value="Engineering">Engineering</option>
          <option value="Linux">Linux</option>
          <option value="Silicon">Silicon</option>
          <option value="Security">Security</option>
          <option value="Workflows">Workflows</option>
        </select>
      </div>
      <div class="field field-12">
        <label for="w-summary">Summary</label>
        <input id="w-summary" type="text" placeholder="One concise sentence displayed on the front page and RSS feed." />
      </div>
    </div>

    <button type="button" class="details-toggle" id="btn-toggle-details">Show post details, cover image &amp; specs &darr;</button>

    <div id="writer-extra-details" class="writer-meta-grid" style="margin-top:16px;" hidden>
      <div class="field field-4">
        <label for="w-slug">URL Slug</label>
        <input id="w-slug" type="text" placeholder="post-url-slug" style="font-family: var(--code-font);" />
      </div>
      <div class="field field-4">
        <label for="w-tags">Tags (comma-separated)</label>
        <input id="w-tags" type="text" value="engineering, reliability" style="font-family: var(--code-font);" />
      </div>
      <div class="field field-4">
        <label for="w-desk">Editorial Desk / Byline</label>
        <input id="w-desk" type="text" value="techjournal Editorial Desk" />
      </div>
      <div class="field field-6">
        <label for="w-series">Series (optional)</label>
        <input id="w-series" type="text" placeholder="e.g. Surviving &amp; Thriving in the AI Era" />
      </div>
      <div class="field field-6">
        <label for="w-cover">Cover Image Path or URL</label>
        <div style="display:flex; gap:6px; align-items:center;">
          <input id="w-cover" type="text" placeholder="/images/hero-shot.jpg" style="font-family: var(--code-font);" />
          <label class="btn-secondary" style="display:inline-flex; align-items:center; cursor:pointer;">
            Upload
            <input id="w-cover-file" type="file" accept="image/*" style="display:none;" />
          </label>
          <button type="button" class="btn-secondary" id="btn-clear-cover" style="display:none;">Remove</button>
        </div>
        <img id="w-cover-preview" alt="" style="display:none; margin-top:8px; width:160px; aspect-ratio:16/9; object-fit:cover; border-radius:8px; border:1px solid var(--rule);" />
      </div>

      <div class="specs-builder">
        <div style="display:flex; justify-content:space-between; align-items:center;">
          <span style="font-size:0.75rem; font-weight:500; color:var(--muted);">Reference Specifications (optional)</span>
          <button type="button" class="library-link-btn" id="btn-add-spec">+ Add Spec Row</button>
        </div>
        <div id="specs-rows" style="display:flex; flex-direction:column; gap:8px;"></div>
      </div>
    </div>
  </section>

  <!-- Graphical Formatting Toolbar -->
  <div class="writer-toolbar-bar">
    <div class="toolbar-group">
      <button type="button" class="fmt-btn" data-wrap="**" title="Bold (Ctrl/Cmd+B)"><strong>B</strong></button>
      <button type="button" class="fmt-btn" data-wrap="*" title="Italic (Ctrl/Cmd+I)"><em>I</em></button>
      <button type="button" class="fmt-btn" data-line="## " title="Section Heading">H2</button>
      <button type="button" class="fmt-btn" data-line="### " title="Subsection Heading">H3</button>
      <span class="toolbar-sep"></span>
      <button type="button" class="fmt-btn" data-line="- " title="Bullet List">&bull; List</button>
      <button type="button" class="fmt-btn" data-line="1. " title="Numbered List">1. List</button>
      <button type="button" class="fmt-btn" data-line="> " title="Blockquote">Quote</button>
      <button type="button" class="fmt-btn" data-wrap="\`" title="Inline Code">&lt;/&gt;</button>
      <span class="toolbar-sep"></span>
      <button type="button" class="fmt-btn" id="btn-pop-link">Link</button>
      <button type="button" class="fmt-btn" id="btn-pop-image">Image</button>
      <button type="button" class="fmt-btn" id="btn-pop-code">Code Block</button>
      <button type="button" class="fmt-btn accent" id="btn-pop-bench">+ Benchmark</button>
      <button type="button" class="fmt-btn" id="btn-pop-callout">+ Tip Box</button>
      <button type="button" class="fmt-btn" data-insert="| Metric | System A | System B |&#10;| :--- | :--- | :--- |&#10;| Latency | 2.6 ms | 14.8 ms |">+ Table</button>
      <span class="toolbar-sep"></span>
      <button type="button" class="fmt-btn" id="btn-pop-style">Code Fonts &amp; Links</button>
    </div>

    <div class="toolbar-group">
      <span id="w-stats" style="font-family:var(--code-font); font-size:0.72rem; color:var(--muted); margin-right:6px;">0 words</span>
      <div class="library-tabs">
        <button type="button" class="library-tab active" data-view="split">Split</button>
        <button type="button" class="library-tab" data-view="write">Write</button>
        <button type="button" class="library-tab" data-view="preview">Preview</button>
        <button type="button" class="library-tab" data-view="toml">Source</button>
      </div>
    </div>
  </div>

  <!-- Graphical Insert Popover -->
  <div id="writer-popover" class="writer-popover" hidden></div>

  <!-- Editor & Live Graphical Preview -->
  <div id="writer-workspace" class="writer-workspace">
    <div id="pane-editor">
      <textarea id="w-body" class="writer-textarea" placeholder="Write your deep-dive guide, system notes, or benchmark analysis in Markdown..."></textarea>
    </div>
    <div id="pane-preview" class="writer-preview"></div>
  </div>
</div>

<!-- Compiled JSON feed of posts & drafts inside /write/ -->
<script id="hugo-posts-data" type="application/json">
[
  {{- $posts := where site.RegularPages "Section" "posts" -}}
  {{- range $i, $p := $posts -}}
  {{- if $i }},{{ end -}}
  {{- $slugVal := "" -}}
  {{- with $p.Slug }}{{ $slugVal = . }}{{ else }}{{ with $p.File }}{{ $slugVal = .ContentBaseName }}{{ end }}{{ end -}}
  {{- $cat := "AI Systems" -}}
  {{- with $p.Params.categories }}{{ $cat = index . 0 }}{{ end -}}
  {{- $seriesVal := "" -}}
  {{- with $p.Params.series }}{{ if reflect.IsSlice . }}{{ $seriesVal = index . 0 }}{{ else }}{{ $seriesVal = printf "%v" . }}{{ end }}{{ end -}}
  {{- $coverImg := "" -}}
  {{- with $p.Params.cover }}{{ with .image }}{{ $coverImg = . }}{{ end }}{{ end -}}
  {{- $filename := printf "%s.md" $slugVal -}}
  {{- with $p.File }}{{ $filename = .LogicalName }}{{ end -}}
  {{ dict
    "slug" $slugVal
    "filename" $filename
    "title" $p.Title
    "date" ($p.Date.Format "2006-01-02")
    "draft" $p.Draft
    "section" $cat
    "tags" ($p.Params.tags | default slice)
    "series" $seriesVal
    "summary" ($p.Params.summary | default "")
    "desk" ($p.Params.desk | default "")
    "cover" $coverImg
    "specs" ($p.Params.specs | default slice)
    "body" $p.RawContent
    "permalink" $p.RelPermalink
    | jsonify | safeJS
  }}
  {{- end -}}
]
</script>

<script>
(function () {
  var WRITER_API = 'http://127.0.0.1:1314';
  var AUTOSAVE_KEY = 'kestrel_hugo_writer_autosave_v1';
  var DRAFTS_KEY = 'kestrel_hugo_browser_drafts_v1';
  var SC_OPEN = '{' + '{< ';
  var SC_CLOSE = ' >' + '}' + '}';
  var BENCH_OPEN_RE = new RegExp('^\\\\x7B\\\\x7B<\\\\s*benchmark([^>]*)>\\\\x7D\\\\x7D$');
  var CALLOUT_OPEN_RE = new RegExp('^\\\\x7B\\\\x7B<\\\\s*(tip|note|warning)([^>]*)>\\\\x7D\\\\x7D$');
  var DEFAULT_STARTER_BODY = [
    'Pick up a system tuned with care and the latency drops away. Start your notes here\\u2014or use the graphical toolbar above to insert headings, code blocks, benchmark charts, and images.',
    '',
    '## 01. Hardware & System Notes',
    '',
    'Describe the architecture, thermal headroom, or kernel configuration in clear, direct prose.',
    '',
    SC_OPEN + 'benchmark title="Measured Response Comparison" unit="ms" direction="lower"' + SC_CLOSE,
    'Tuned Reference Setup | 2.6 | Sub-frame responsive',
    'Stock Configuration | 14.8 | Default settings',
    SC_OPEN + '/benchmark' + SC_CLOSE,
    '',
    '\`\`\`bash file=check-system.sh',
    'uname -r && pw-top --iterations=3',
    '\`\`\`',
    '',
    SC_OPEN + 'tip title="Field Observation"' + SC_CLOSE,
    'Shortcodes like tip, note, warning, and benchmark render natively in Hugo when you build or preview your site.',
    SC_OPEN + '/tip' + SC_CLOSE
  ].join('\\n');

  var writerOnline = false;
  var linkedDirHandle = null;
  var viewMode = 'split';
  var libraryFilter = 'all';
  var slugManuallyEdited = false;
  var activeEditDate = '';
  var pendingDeleteSlug = '';
  var specsState = [];
  var previewMediaMap = {};

  var titleEl = document.getElementById('w-title');
  var sectionEl = document.getElementById('w-section');
  var slugEl = document.getElementById('w-slug');
  var tagsEl = document.getElementById('w-tags');
  var deskEl = document.getElementById('w-desk');
  var seriesEl = document.getElementById('w-series');
  var summaryEl = document.getElementById('w-summary');
  var coverEl = document.getElementById('w-cover');
  var coverFileEl = document.getElementById('w-cover-file');
  var coverPreviewEl = document.getElementById('w-cover-preview');
  var clearCoverBtn = document.getElementById('btn-clear-cover');
  var bodyEl = document.getElementById('w-body');
  var previewEl = document.getElementById('pane-preview');
  var editorPaneEl = document.getElementById('pane-editor');
  var workspaceEl = document.getElementById('writer-workspace');
  var statsEl = document.getElementById('w-stats');
  var statusEl = document.getElementById('writer-status');
  var statusTextEl = document.getElementById('writer-status-text');
  var linkFolderBtn = document.getElementById('btn-link-folder');
  var libraryEl = document.getElementById('writer-library');
  var libraryListEl = document.getElementById('library-list');
  var librarySearchEl = document.getElementById('library-search');
  var popoverEl = document.getElementById('writer-popover');
  var specsRowsEl = document.getElementById('specs-rows');
  var extraDetailsEl = document.getElementById('writer-extra-details');
  var detailsBtn = document.getElementById('btn-toggle-details');
  var headingEl = document.getElementById('writer-page-heading');

  var hugoBuiltPosts = [];
  try {
    hugoBuiltPosts = JSON.parse(document.getElementById('hugo-posts-data').textContent || '[]');
  } catch (e) {
    hugoBuiltPosts = [];
  }
  var diskPosts = [];

  function slugify(str) {
    return (str || '')
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9\\s-]/g, '')
      .replace(/\\s+/g, '-')
      .replace(/-+/g, '-') || 'untitled-post';
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function setStatus(htmlMsg, cls) {
    statusEl.className = 'writer-status-bar ' + (cls || '');
    statusTextEl.innerHTML = htmlMsg;
  }

  function renderSpecsEditor() {
    specsRowsEl.innerHTML = '';
    specsState.forEach(function (item, idx) {
      var row = document.createElement('div');
      row.className = 'spec-row-edit';
      row.innerHTML =
        '<input type="text" placeholder="Label (e.g. Kernel)" value="' + escapeHtml(item.label) + '" />' +
        '<input type="text" placeholder="Value (e.g. Linux 6.12)" value="' + escapeHtml(item.value) + '" />' +
        '<button type="button" class="btn-danger" style="padding:5px 10px;">Remove</button>';
      var inputs = row.querySelectorAll('input');
      inputs[0].addEventListener('input', function () {
        specsState[idx].label = inputs[0].value;
        updateAll();
      });
      inputs[1].addEventListener('input', function () {
        specsState[idx].value = inputs[1].value;
        updateAll();
      });
      row.querySelector('button').addEventListener('click', function () {
        specsState.splice(idx, 1);
        renderSpecsEditor();
        updateAll();
      });
      specsRowsEl.appendChild(row);
    });
  }

  document.getElementById('btn-add-spec').addEventListener('click', function () {
    specsState.push({ label: '', value: '' });
    renderSpecsEditor();
  });

  document.getElementById('btn-toggle-details').addEventListener('click', function () {
    var hidden = extraDetailsEl.hasAttribute('hidden');
    if (hidden) {
      extraDetailsEl.removeAttribute('hidden');
      detailsBtn.innerHTML = 'Hide post details, cover image &amp; specs &uarr;';
    } else {
      extraDetailsEl.setAttribute('hidden', '');
      detailsBtn.innerHTML = 'Show post details, cover image &amp; specs &darr;';
    }
  });

  function parseTomlMarkdown(raw) {
    var result = {
      title: '',
      slug: '',
      date: '',
      draft: false,
      section: 'AI Systems',
      tags: [],
      series: '',
      desk: 'techjournal Editorial Desk',
      summary: '',
      cover: '',
      specs: [],
      body: raw
    };
    var match = raw.match(/^\\+\\+\\+\\r?\\n([\\s\\S]*?)\\r?\\n\\+\\+\\+\\r?\\n?([\\s\\S]*)$/);
    if (!match) return result;
    var fm = match[1];
    result.body = (match[2] || '').replace(/^\\r?\\n+/, '');

    function grabStr(key) {
      var re = new RegExp('^' + key + '\\\\s*=\\\\s*"((?:[^"\\\\\\\\]|\\\\\\\\.)*)"', 'm');
      var m = fm.match(re);
      return m ? m[1].replace(/\\\\"/g, '"') : '';
    }
    function grabArr(key) {
      var re = new RegExp('^' + key + '\\\\s*=\\\\s*\\\\[([^\\\\]]*)\\\\]', 'm');
      var m = fm.match(re);
      if (!m) return [];
      return m[1].split(',').map(function (s) {
        return s.trim().replace(/^["']|["']$/g, '');
      }).filter(Boolean);
    }

    result.title = grabStr('title');
    result.slug = grabStr('slug');
    var dateM = fm.match(/^date\\s*=\\s*(\\d{4}-\\d{2}-\\d{2})/m);
    result.date = dateM ? dateM[1] : '';
    result.draft = /^draft\\s*=\\s*true/m.test(fm);
    var cats = grabArr('categories');
    if (cats.length) result.section = cats[0];
    result.tags = grabArr('tags');
    var ser = grabArr('series');
    if (ser.length) result.series = ser[0];
    result.desk = grabStr('desk') || 'techjournal Editorial Desk';
    result.summary = grabStr('summary');

    var coverM = fm.match(/\\[params\\.cover\\][\\s\\S]*?image\\s*=\\s*"([^"]*)"/);
    if (coverM) result.cover = coverM[1];

    var specBlocks = fm.split(/\\[\\[params\\.specs\\]\\]/).slice(1);
    specBlocks.forEach(function (blk) {
      var lm = blk.match(/label\\s*=\\s*"((?:[^"\\\\]|\\\\.)*)"/);
      var vm = blk.match(/value\\s*=\\s*"((?:[^"\\\\]|\\\\.)*)"/);
      if (lm && vm) {
        result.specs.push({ label: lm[1].replace(/\\\\"/g, '"'), value: vm[1].replace(/\\\\"/g, '"') });
      }
    });
    return result;
  }

  function buildBundle(isDraft) {
    var title = (titleEl.value || 'Untitled Post').trim();
    var slug = slugify(slugEl.value || title);
    var date = activeEditDate || new Date().toISOString().slice(0, 10);
    var tags = tagsEl.value.split(',').map(function (t) { return t.trim().toLowerCase(); }).filter(Boolean);
    var tagsToml = tags.map(function (t) { return '"' + t.replace(/"/g, '\\\\"') + '"'; }).join(', ');
    var cleanSpecs = specsState.filter(function (s) { return s.label.trim() && s.value.trim(); });

    var lines = [
      '+++',
      'title = "' + title.replace(/"/g, '\\\\"') + '"',
      'slug = "' + slug + '"',
      'date = ' + date + 'T08:00:00Z',
      'draft = ' + (isDraft ? 'true' : 'false'),
      'categories = ["' + sectionEl.value.replace(/"/g, '\\\\"') + '"]',
      'tags = [' + (tagsToml || '"hardware"') + ']'
    ];
    if (seriesEl.value.trim()) {
      lines.push('series = ["' + seriesEl.value.trim().replace(/"/g, '\\\\"') + '"]');
    }
    if (deskEl.value.trim()) {
      lines.push('desk = "' + deskEl.value.trim().replace(/"/g, '\\\\"') + '"');
    }
    lines.push('summary = "' + (summaryEl.value || '').trim().replace(/"/g, '\\\\"') + '"');

    if (cleanSpecs.length > 0) {
      lines.push('');
      cleanSpecs.forEach(function (s) {
        lines.push('[[params.specs]]');
        lines.push('  label = "' + s.label.trim().replace(/"/g, '\\\\"') + '"');
        lines.push('  value = "' + s.value.trim().replace(/"/g, '\\\\"') + '"');
      });
    }

    if (coverEl.value.trim()) {
      lines.push('');
      lines.push('[params.cover]');
      lines.push('  image = "' + coverEl.value.trim().replace(/"/g, '\\\\"') + '"');
      lines.push('  alt = "' + title.replace(/"/g, '\\\\"') + '"');
    }

    lines.push('+++');
    lines.push('');
    lines.push(bodyEl.value.trim());
    lines.push('');
    return { slug: slug, date: date, draft: Boolean(isDraft), markdown: lines.join('\\n') };
  }

  function resolvePreviewUrl(url) {
    if (!url) return '';
    if (previewMediaMap[url]) return previewMediaMap[url];
    if (writerOnline && url.indexOf('/images/') === 0) {
      return WRITER_API + '/api/media/' + encodeURIComponent(url.slice('/images/'.length));
    }
    return url;
  }

  function formatInline(rawText) {
    var out = escapeHtml(rawText);
    out = out.replace(/!\\[([^\\]]*)\\]\\(([^)]+)\\)/g, function (_, alt, url) {
      var previewSrc = resolvePreviewUrl(url);
      return '<img src="' + escapeHtml(previewSrc) + '" alt="' + alt + '" loading="lazy" decoding="async" />';
    });
    out = out.replace(/\\[([^\\]]+)\\]\\(([^)]+)\\)/g, function (_, label, url) {
      return '<a href="' + url + '"' + (url.indexOf('http') === 0 ? ' target="_blank" rel="noopener noreferrer"' : '') + '>' + label + '</a>';
    });
    out = out.replace(/\`([^\`]+)\`/g, '<code>$1</code>');
    out = out.replace(/\\*\\*([^*]+)\\*\\*/g, '<strong>$1</strong>');
    out = out.replace(/\\*([^*]+)\\*/g, '<em>$1</em>');
    return out;
  }

  function renderBenchmarkHtml(attrsStr, innerText) {
    var titleMatch = attrsStr.match(/title="([^"]*)"/);
    var unitMatch = attrsStr.match(/unit="([^"]*)"/);
    var dirMatch = attrsStr.match(/direction="([^"]*)"/);
    var title = titleMatch ? titleMatch[1] : 'Benchmark Comparison';
    var unit = unitMatch ? unitMatch[1] : '';
    var direction = dirMatch ? dirMatch[1] : 'higher';
    var rows = innerText.split('\\n').map(function (l) { return l.trim(); }).filter(Boolean).map(function (l) {
      var parts = l.split('|').map(function (p) { return p.trim(); });
      return { label: parts[0] || '', value: parseFloat((parts[1] || '0').replace(/,/g, '')) || 0, rawVal: parts[1] || '0', note: parts[2] || '' };
    });
    var maxVal = Math.max.apply(null, rows.map(function (r) { return r.value; }).concat([1]));
    var rowsHtml = rows.map(function (r) {
      var pct = Math.max(6, Math.round((r.value / maxVal) * 100));
      return '<div class="benchmark-row">' +
        '<div class="benchmark-row-top"><span>' + escapeHtml(r.label) + '</span>' +
        '<span class="benchmark-val">' + escapeHtml(r.rawVal + (unit ? ' ' + unit : '')) + '</span></div>' +
        '<div class="bench-bar-track"><div class="bench-bar-fill" style="width:' + pct + '%;"></div></div>' +
        (r.note ? '<div class="benchmark-note">' + escapeHtml(r.note) + '</div>' : '') +
      '</div>';
    }).join('');

    return '<section class="benchmark-card">' +
      '<div class="benchmark-header">' +
      '<div class="benchmark-kicker">' + (direction === 'lower' ? 'Lower is better' : 'Higher is better') + '</div>' +
      '<h4 class="benchmark-title">' + escapeHtml(title) + '</h4>' +
      '</div><div class="benchmark-rows">' + rowsHtml + '</div></section>';
  }

  function renderMarkdownPreview() {
    var bundle = buildBundle(false);
    var words = bodyEl.value.trim().split(/\\s+/).filter(Boolean).length;
    statsEl.textContent = words + ' words · content/posts/' + bundle.slug + '.md';

    if (viewMode === 'toml') {
      previewEl.innerHTML = '<pre><code>' + escapeHtml(bundle.markdown) + '</code></pre>';
      return;
    }

    var lines = bodyEl.value.split('\\n');
    var html = [];
    var i = 0;

    while (i < lines.length) {
      var line = lines[i];
      var trimmed = line.trim();

      if (trimmed.indexOf('\`\`\`') === 0) {
        var langInfo = trimmed.slice(3).trim();
        var codeBuf = [];
        i++;
        while (i < lines.length && lines[i].trim().indexOf('\`\`\`') !== 0) {
          codeBuf.push(lines[i]);
          i++;
        }
        var header = langInfo ? '<div style="font-family:var(--code-font);font-size:0.7rem;color:var(--muted);margin-bottom:8px;">' + escapeHtml(langInfo) + '</div>' : '';
        html.push('<pre>' + header + '<code>' + escapeHtml(codeBuf.join('\\n')) + '</code></pre>');
        i++;
        continue;
      }

      var benchOpen = trimmed.match(BENCH_OPEN_RE);
      if (benchOpen) {
        var benchLines = [];
        i++;
        while (i < lines.length && lines[i].trim().indexOf(SC_OPEN + '/benchmark') !== 0) {
          benchLines.push(lines[i]);
          i++;
        }
        html.push(renderBenchmarkHtml(benchOpen[1], benchLines.join('\\n')));
        i++;
        continue;
      }

      var calloutOpen = trimmed.match(CALLOUT_OPEN_RE);
      if (calloutOpen) {
        var kind = calloutOpen[1];
        var tMatch = calloutOpen[2].match(/title="([^"]*)"/);
        var cTitle = tMatch ? tMatch[1] : kind.charAt(0).toUpperCase() + kind.slice(1);
        var cLines = [];
        i++;
        while (i < lines.length && lines[i].trim().indexOf(SC_OPEN + '/' + kind) !== 0) {
          cLines.push(lines[i]);
          i++;
        }
        html.push('<aside class="callout ' + (kind === 'warning' ? 'callout-warn' : '') + '"><div class="callout-title">' + escapeHtml(cTitle) + '</div><div>' + formatInline(cLines.join(' ')) + '</div></aside>');
        i++;
        continue;
      }

      if (trimmed === '---' || trimmed === '***') {
        html.push('<hr />');
        i++;
        continue;
      }

      if (trimmed.indexOf('## ') === 0) {
        html.push('<h2>' + formatInline(trimmed.slice(3)) + '</h2>');
        i++;
        continue;
      }
      if (trimmed.indexOf('### ') === 0) {
        html.push('<h3>' + formatInline(trimmed.slice(4)) + '</h3>');
        i++;
        continue;
      }
      if (trimmed.indexOf('# ') === 0) {
        html.push('<h2>' + formatInline(trimmed.slice(2)) + '</h2>');
        i++;
        continue;
      }

      if (trimmed.indexOf('> ') === 0) {
        var qLines = [];
        while (i < lines.length && lines[i].trim().indexOf('> ') === 0) {
          qLines.push(lines[i].trim().slice(2));
          i++;
        }
        html.push('<blockquote>' + formatInline(qLines.join(' ')) + '</blockquote>');
        continue;
      }

      if (trimmed.indexOf('|') === 0 && i + 1 < lines.length && lines[i + 1].trim().indexOf('|') === 0 && lines[i + 1].indexOf('---') !== -1) {
        var headers = trimmed.split('|').slice(1, -1).map(function (c) { return c.trim(); });
        i += 2;
        var tbody = [];
        while (i < lines.length && lines[i].trim().indexOf('|') === 0) {
          var cols = lines[i].trim().split('|').slice(1, -1).map(function (c) { return c.trim(); });
          tbody.push('<tr>' + cols.map(function (c) { return '<td>' + formatInline(c) + '</td>'; }).join('') + '</tr>');
          i++;
        }
        html.push('<table><thead><tr>' + headers.map(function (h) { return '<th>' + formatInline(h) + '</th>'; }).join('') + '</tr></thead><tbody>' + tbody.join('') + '</tbody></table>');
        continue;
      }

      if (trimmed.indexOf('- ') === 0 || trimmed.indexOf('* ') === 0) {
        var ulItems = [];
        while (i < lines.length && (lines[i].trim().indexOf('- ') === 0 || lines[i].trim().indexOf('* ') === 0)) {
          ulItems.push('<li>' + formatInline(lines[i].trim().slice(2)) + '</li>');
          i++;
        }
        html.push('<ul>' + ulItems.join('') + '</ul>');
        continue;
      }

      if (/^\\d+\\.\\s/.test(trimmed)) {
        var olItems = [];
        while (i < lines.length && /^\\d+\\.\\s/.test(lines[i].trim())) {
          olItems.push('<li>' + formatInline(lines[i].trim().replace(/^\\d+\\.\\s/, '')) + '</li>');
          i++;
        }
        html.push('<ol>' + olItems.join('') + '</ol>');
        continue;
      }

      if (trimmed !== '') {
        html.push('<p>' + formatInline(line) + '</p>');
      }
      i++;
    }

    var coverHtml = coverEl.value.trim() ? '<img src="' + escapeHtml(resolvePreviewUrl(coverEl.value.trim())) + '" alt="" class="preview-cover" />' : '';
    var metaHtml = '<div class="article-meta"><span>' + escapeHtml(sectionEl.value) + '</span><span>&middot;</span><span>' + escapeHtml(bundle.date) + '</span></div>';
    var deckHtml = summaryEl.value.trim() ? '<p class="article-deck" style="margin-bottom:24px;">' + escapeHtml(summaryEl.value.trim()) + '</p>' : '';
    var validSpecs = specsState.filter(function (s) { return s.label.trim() && s.value.trim(); });
    var specsHtml = validSpecs.length ? '<section class="article-specs"><h2>Tested Configuration</h2><dl class="specs-grid">' +
      validSpecs.map(function (s) { return '<div><dt>' + escapeHtml(s.label) + '</dt><dd>' + escapeHtml(s.value) + '</dd></div>'; }).join('') +
      '</dl></section>' : '';

    previewEl.innerHTML =
      '<div class="prose">' +
      metaHtml +
      '<h1 style="font-size:1.9rem;line-height:1.15;letter-spacing:-0.024em;margin-bottom:12px;">' + escapeHtml(titleEl.value || 'Untitled Post') + '</h1>' +
      deckHtml +
      coverHtml +
      html.join('') +
      specsHtml +
      '</div>';
  }

  function saveAutosave() {
    try {
      localStorage.setItem(AUTOSAVE_KEY, JSON.stringify({
        title: titleEl.value,
        section: sectionEl.value,
        slug: slugEl.value,
        tags: tagsEl.value,
        desk: deskEl.value,
        series: seriesEl.value,
        summary: summaryEl.value,
        cover: coverEl.value,
        specs: specsState,
        body: bodyEl.value,
        date: activeEditDate
      }));
    } catch (e) {}
  }

  function syncCoverThumb() {
    var val = (coverEl.value || '').trim();
    if (val) {
      coverPreviewEl.src = resolvePreviewUrl(val);
      coverPreviewEl.style.display = 'block';
      clearCoverBtn.style.display = 'inline-block';
    } else {
      coverPreviewEl.removeAttribute('src');
      coverPreviewEl.style.display = 'none';
      clearCoverBtn.style.display = 'none';
    }
  }

  function updateAll() {
    syncCoverThumb();
    renderMarkdownPreview();
    saveAutosave();
  }

  function loadPostIntoEditor(post) {
    titleEl.value = post.title || '';
    sectionEl.value = post.section || 'AI Systems';
    slugEl.value = post.slug || slugify(post.title || '');
    slugManuallyEdited = Boolean(post.slug);
    tagsEl.value = Array.isArray(post.tags) ? post.tags.join(', ') : (post.tags || '');
    deskEl.value = post.desk || 'techjournal Editorial Desk';
    seriesEl.value = post.series || '';
    summaryEl.value = post.summary || '';
    coverEl.value = post.cover || '';
    specsState = Array.isArray(post.specs) ? post.specs.map(function (s) { return { label: s.label || '', value: s.value || '' }; }) : [];
    activeEditDate = post.date || '';
    bodyEl.value = post.body || '';
    headingEl.textContent = post.slug ? 'Editing: ' + (post.title || post.slug) : 'Write & Manage Posts';
    renderSpecsEditor();
    updateAll();
  }

  function resetBlankPost() {
    activeEditDate = '';
    slugManuallyEdited = false;
    titleEl.value = '';
    sectionEl.value = 'AI Systems';
    slugEl.value = '';
    tagsEl.value = 'engineering, reliability';
    deskEl.value = 'techjournal Editorial Desk';
    seriesEl.value = '';
    summaryEl.value = '';
    coverEl.value = '';
    specsState = [];
    bodyEl.value = 'Open with a clear observation—then back it with data, config snippets, and benchmarks.\\n\\n## 01. Findings\\n\\nWrite here.';
    headingEl.textContent = 'Write & Manage Posts';
    renderSpecsEditor();
    updateAll();
  }

  function getBrowserDrafts() {
    try {
      return JSON.parse(localStorage.getItem(DRAFTS_KEY) || '[]');
    } catch (e) {
      return [];
    }
  }

  function saveBrowserDraft(postObj) {
    var list = getBrowserDrafts().filter(function (d) { return d.slug !== postObj.slug; });
    list.unshift(postObj);
    try { localStorage.setItem(DRAFTS_KEY, JSON.stringify(list)); } catch (e) {}
  }

  function mergedPostsList() {
    var bySlug = {};
    hugoBuiltPosts.forEach(function (p) { bySlug[p.slug] = Object.assign({ source: 'hugo' }, p); });
    diskPosts.forEach(function (p) { bySlug[p.slug] = Object.assign({ source: 'disk' }, p); });
    getBrowserDrafts().forEach(function (p) {
      if (!bySlug[p.slug]) {
        bySlug[p.slug] = Object.assign({ source: 'browser', draft: true }, p);
      }
    });
    return Object.keys(bySlug).map(function (k) { return bySlug[k]; }).sort(function (a, b) {
      return String(b.date || '').localeCompare(String(a.date || ''));
    });
  }

  function renderLibrary() {
    var q = (librarySearchEl.value || '').trim().toLowerCase();
    var items = mergedPostsList().filter(function (p) {
      if (libraryFilter === 'published' && p.draft) return false;
      if (libraryFilter === 'drafts' && !p.draft) return false;
      if (q && (p.title + ' ' + p.slug + ' ' + p.section).toLowerCase().indexOf(q) === -1) return false;
      return true;
    });

    if (!items.length) {
      libraryListEl.innerHTML = '<div style="font-size:0.8125rem;color:var(--muted);padding:12px;">No matching posts found.</div>';
      return;
    }

    libraryListEl.innerHTML = '';
    var currentSlug = slugify(slugEl.value || titleEl.value);
    items.forEach(function (item) {
      var card = document.createElement('div');
      card.className = 'library-item' + (item.slug === currentSlug ? ' active' : '');
      var stateText = item.draft ? 'Draft' : 'Published';
      var canDiskDelete = (writerOnline || linkedDirHandle) && item.source === 'disk';
      var isConfirming = pendingDeleteSlug === item.slug;

      card.innerHTML =
        '<div>' +
          '<div class="library-item-meta">' +
            '<span>' + escapeHtml(item.section || 'Tech') + '</span>' +
            '<span>&middot;</span>' +
            '<span>' + escapeHtml(item.date || 'Unsaved') + '</span>' +
            '<span>&middot;</span>' +
            '<span>' + stateText + '</span>' +
          '</div>' +
          '<div class="library-item-title">' + escapeHtml(item.title || item.slug) + '</div>' +
        '</div>' +
        '<div class="library-item-actions">' +
          '<button type="button" class="library-link-btn" data-act="edit">Open &amp; Edit</button>' +
          (item.permalink ? '<a href="' + escapeHtml(item.permalink) + '" class="library-link-btn" style="color:var(--muted);">View</a>' : '') +
          (canDiskDelete || item.source === 'browser'
            ? '<button type="button" class="library-link-btn danger" data-act="del">' + (isConfirming ? 'Confirm Delete?' : 'Delete') + '</button>'
            : '') +
        '</div>';

      card.querySelector('[data-act="edit"]').addEventListener('click', function () {
        if (writerOnline) {
          fetch(WRITER_API + '/api/posts/' + encodeURIComponent(item.slug))
            .then(function (r) { return r.json(); })
            .then(function (res) {
              if (res && res.ok && res.post) {
                loadPostIntoEditor(res.post);
              } else {
                loadPostIntoEditor(item);
              }
            })
            .catch(function () { loadPostIntoEditor(item); });
        } else {
          loadPostIntoEditor(item);
        }
        libraryEl.setAttribute('hidden', '');
      });

      var delBtn = card.querySelector('[data-act="del"]');
      if (delBtn) {
        delBtn.addEventListener('click', function () {
          if (pendingDeleteSlug !== item.slug) {
            pendingDeleteSlug = item.slug;
            renderLibrary();
            return;
          }
          pendingDeleteSlug = '';
          deletePostBySlug(item.slug, item.source);
        });
      }

      libraryListEl.appendChild(card);
    });
  }

  async function refreshDiskPostsFromFolder() {
    if (!linkedDirHandle) return;
    try {
      var contentDir = await linkedDirHandle.getDirectoryHandle('content', { create: true });
      var postsDir = await contentDir.getDirectoryHandle('posts', { create: true });
      var loaded = [];
      for await (var entry of postsDir.values()) {
        if (entry.kind === 'file' && entry.name.endsWith('.md')) {
          var file = await entry.getFile();
          var text = await file.text();
          var parsed = parseTomlMarkdown(text);
          var slug = parsed.slug || entry.name.replace(/\\.md$/, '');
          loaded.push(Object.assign(parsed, { slug: slug, filename: entry.name }));
        }
      }
      diskPosts = loaded;
      renderLibrary();
    } catch (err) {
      setStatus('Could not read linked folder: ' + escapeHtml(err.message), 'warn');
    }
  }

  async function writeDiskPostToFolder(slug, content) {
    var contentDir = await linkedDirHandle.getDirectoryHandle('content', { create: true });
    var postsDir = await contentDir.getDirectoryHandle('posts', { create: true });
    var fileHandle = await postsDir.getFileHandle(slug + '.md', { create: true });
    var writable = await fileHandle.createWritable();
    await writable.write(content);
    await writable.close();
    await refreshDiskPostsFromFolder();
  }

  function optimizeImageForUpload(file) {
    return new Promise(function (resolve) {
      if (!file || !file.type || file.type === 'image/svg+xml' || file.type === 'image/gif') {
        var readerRaw = new FileReader();
        readerRaw.onload = function () { resolve({ dataUrl: readerRaw.result, ext: (file.name.split('.').pop() || 'png').toLowerCase() }); };
        readerRaw.readAsDataURL(file);
        return;
      }
      var objUrl = URL.createObjectURL(file);
      var img = new Image();
      img.onload = function () {
        URL.revokeObjectURL(objUrl);
        try {
          var maxW = 1280;
          var scale = img.naturalWidth > maxW ? (maxW / img.naturalWidth) : 1;
          var w = Math.max(1, Math.round(img.naturalWidth * scale));
          var h = Math.max(1, Math.round(img.naturalHeight * scale));
          var canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          var ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, w, h);
          var webpUrl = canvas.toDataURL('image/webp', 0.82);
          if (webpUrl.indexOf('data:image/webp') === 0) {
            resolve({ dataUrl: webpUrl, ext: 'webp' });
            return;
          }
          resolve({ dataUrl: canvas.toDataURL('image/jpeg', 0.82), ext: 'jpg' });
        } catch (err) {
          var readerFallback = new FileReader();
          readerFallback.onload = function () { resolve({ dataUrl: readerFallback.result, ext: 'jpg' }); };
          readerFallback.readAsDataURL(file);
        }
      };
      img.onerror = function () {
        URL.revokeObjectURL(objUrl);
        var readerErr = new FileReader();
        readerErr.onload = function () { resolve({ dataUrl: readerErr.result, ext: 'jpg' }); };
        readerErr.readAsDataURL(file);
      };
      img.src = objUrl;
    });
  }

  function dataUrlToBlob(dataUrl) {
    var parts = dataUrl.split(',');
    var mime = parts[0].match(/:(.*?);/)[1];
    var bstr = atob(parts[1]);
    var n = bstr.length;
    var u8 = new Uint8Array(n);
    while (n--) u8[n] = bstr.charCodeAt(n);
    return new Blob([u8], { type: mime });
  }

  async function saveImageAsset(file) {
    var opt = await optimizeImageForUpload(file);
    var stem = file.name.replace(/\\.[^.]+$/, '').replace(/[^a-zA-Z0-9_-]/g, '-');
    var safeName = (slugify(slugEl.value || titleEl.value || 'post') + '-' + Date.now() + '-' + stem + '.' + opt.ext).toLowerCase();
    if (writerOnline) {
      var res = await fetch(WRITER_API + '/api/upload', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ filename: safeName, dataUrl: opt.dataUrl })
      }).then(function (r) { return r.json(); });
      if (res && res.ok) {
        previewMediaMap[res.url] = res.previewUrl || opt.dataUrl;
        return res.url;
      }
      throw new Error((res && res.error) || 'Upload failed');
    }
    if (linkedDirHandle) {
      var assetsDir = await linkedDirHandle.getDirectoryHandle('assets', { create: true });
      var imgDir = await assetsDir.getDirectoryHandle('images', { create: true });
      var fileHandle = await imgDir.getFileHandle(safeName, { create: true });
      var writable = await fileHandle.createWritable();
      await writable.write(dataUrlToBlob(opt.dataUrl));
      await writable.close();
      var logicalUrl = '/images/' + safeName;
      previewMediaMap[logicalUrl] = opt.dataUrl;
      return logicalUrl;
    }
    return opt.dataUrl;
  }

  function deletePostBySlug(slug, source) {
    if (source === 'browser') {
      var rem = getBrowserDrafts().filter(function (d) { return d.slug !== slug; });
      try { localStorage.setItem(DRAFTS_KEY, JSON.stringify(rem)); } catch (e) {}
      renderLibrary();
      setStatus('Removed browser draft <code>' + escapeHtml(slug) + '</code>.', 'ok');
      return;
    }
    if (writerOnline) {
      fetch(WRITER_API + '/api/posts/' + encodeURIComponent(slug), { method: 'DELETE' })
        .then(function (r) { return r.json(); })
        .then(function (res) {
          if (res && res.ok) {
            diskPosts = diskPosts.filter(function (p) { return p.slug !== slug; });
            renderLibrary();
            setStatus('Deleted <code>content/posts/' + escapeHtml(slug) + '.md</code>.', 'ok');
          }
        });
      return;
    }
    if (linkedDirHandle) {
      linkedDirHandle.getDirectoryHandle('content').then(function (c) {
        return c.getDirectoryHandle('posts');
      }).then(function (p) {
        return p.removeEntry(slug + '.md');
      }).then(function () {
        diskPosts = diskPosts.filter(function (p) { return p.slug !== slug; });
        renderLibrary();
        setStatus('Deleted <code>content/posts/' + escapeHtml(slug) + '.md</code>.', 'ok');
      });
    }
  }

  function refreshWriterApiPosts() {
    fetch(WRITER_API + '/api/posts')
      .then(function (r) { return r.json(); })
      .then(function (res) {
        if (res && res.ok && Array.isArray(res.posts)) {
          diskPosts = res.posts;
          renderLibrary();
        }
      });
  }

  // Selection-aware graphical formatting helpers
  function wrapSelection(token, placeholder) {
    var start = bodyEl.selectionStart;
    var end = bodyEl.selectionEnd;
    var selected = bodyEl.value.slice(start, end) || placeholder || 'text';
    var replacement = token + selected + token;
    bodyEl.setRangeText(replacement, start, end, 'select');
    bodyEl.focus();
    updateAll();
  }

  function prefixLine(prefix) {
    var start = bodyEl.selectionStart;
    var val = bodyEl.value;
    var lineStart = val.lastIndexOf('\\n', start - 1) + 1;
    var lineEnd = val.indexOf('\\n', start);
    if (lineEnd === -1) lineEnd = val.length;
    var lineText = val.slice(lineStart, lineEnd);
    var nextLine = lineText.indexOf(prefix) === 0 ? lineText.slice(prefix.length) : prefix + lineText;
    bodyEl.setRangeText(nextLine, lineStart, lineEnd, 'end');
    bodyEl.focus();
    updateAll();
  }

  function insertAtCursor(snippet) {
    var start = bodyEl.selectionStart;
    var end = bodyEl.selectionEnd;
    var before = start > 0 && bodyEl.value[start - 1] !== '\\n' ? '\\n\\n' : '';
    var after = '\\n';
    bodyEl.setRangeText(before + snippet + after, start, end, 'end');
    bodyEl.focus();
    updateAll();
  }

  function closePopover() {
    popoverEl.setAttribute('hidden', '');
    popoverEl.innerHTML = '';
  }

  function openPopover(html, onMount) {
    popoverEl.innerHTML = html;
    popoverEl.removeAttribute('hidden');
    if (onMount) onMount();
  }

  document.querySelectorAll('.fmt-btn[data-wrap]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      wrapSelection(btn.getAttribute('data-wrap'), 'text');
    });
  });

  document.querySelectorAll('.fmt-btn[data-line]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      prefixLine(btn.getAttribute('data-line'));
    });
  });

  document.querySelectorAll('.fmt-btn[data-insert]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      insertAtCursor(btn.getAttribute('data-insert'));
    });
  });

  document.getElementById('btn-pop-link').addEventListener('click', function () {
    var sel = bodyEl.value.slice(bodyEl.selectionStart, bodyEl.selectionEnd) || 'Link text';
    var postOptions = mergedPostsList().map(function (p) {
      var target = p.permalink || ('/posts/' + (p.date || '2026').slice(0, 4) + '/' + p.slug + '/');
      return '<option value="' + escapeHtml(target) + '" data-title="' + escapeHtml(p.title || p.slug) + '">' + escapeHtml(p.title || p.slug) + '</option>';
    }).join('');
    openPopover(
      '<div style="font-size:0.75rem;font-weight:600;">Insert Link (External URL or Existing Story)</div>' +
      '<div class="popover-row">' +
        '<input id="pop-link-text" type="text" placeholder="Display text" value="' + escapeHtml(sel) + '" />' +
        '<input id="pop-link-url" type="text" placeholder="https://... or /posts/..." />' +
        '<select id="pop-link-story"><option value="">Link to existing story...</option>' + postOptions + '</select>' +
      '</div>' +
      '<div style="display:flex;gap:8px;">' +
        '<button type="button" class="btn-primary" id="pop-link-ok">Insert Link</button>' +
        '<button type="button" class="btn-secondary" id="pop-cancel">Cancel</button>' +
      '</div>',
      function () {
        document.getElementById('pop-cancel').addEventListener('click', closePopover);
        document.getElementById('pop-link-story').addEventListener('change', function (e) {
          var selEl = e.target;
          var opt = selEl.options[selEl.selectedIndex];
          if (opt && opt.value) {
            document.getElementById('pop-link-url').value = opt.value;
            document.getElementById('pop-link-text').value = opt.getAttribute('data-title') || opt.textContent;
          }
        });
        document.getElementById('pop-link-ok').addEventListener('click', function () {
          var t = document.getElementById('pop-link-text').value.trim() || 'link';
          var u = document.getElementById('pop-link-url').value.trim() || 'https://';
          insertAtCursor('[' + t + '](' + u + ')');
          closePopover();
        });
      }
    );
  });

  document.getElementById('btn-pop-image').addEventListener('click', function () {
    openPopover(
      '<div style="font-size:0.75rem;font-weight:600;">Insert Image (Processed via Hugo assets/images or paste URL)</div>' +
      '<div class="popover-row">' +
        '<input id="pop-img-url" type="text" placeholder="/images/photo.webp or https://..." />' +
        '<input id="pop-img-alt" type="text" placeholder="Descriptive alt caption" />' +
      '</div>' +
      '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">' +
        '<label class="btn-secondary" style="cursor:pointer;">Choose Image File<input id="pop-img-file" type="file" accept="image/*" style="display:none;" /></label>' +
        '<button type="button" class="btn-primary" id="pop-img-ok">Insert Image</button>' +
        '<button type="button" class="btn-secondary" id="pop-cancel">Cancel</button>' +
      '</div>',
      function () {
        document.getElementById('pop-cancel').addEventListener('click', closePopover);
        document.getElementById('pop-img-file').addEventListener('change', function (e) {
          var f = e.target.files && e.target.files[0];
          if (!f) return;
          saveImageAsset(f).then(function (url) {
            document.getElementById('pop-img-url').value = url;
            if (!document.getElementById('pop-img-alt').value) {
              document.getElementById('pop-img-alt').value = f.name.replace(/\\.[^.]+$/, '');
            }
          });
        });
        document.getElementById('pop-img-ok').addEventListener('click', function () {
          var u = document.getElementById('pop-img-url').value.trim();
          var a = document.getElementById('pop-img-alt').value.trim() || 'Hardware figure';
          if (u) insertAtCursor('![' + a + '](' + u + ')');
          closePopover();
        });
      }
    );
  });

  document.getElementById('btn-pop-code').addEventListener('click', function () {
    openPopover(
      '<div style="font-size:0.75rem;font-weight:600;">Insert Code Block</div>' +
      '<div class="popover-row">' +
        '<select id="pop-code-lang">' +
          '<option value="bash">bash</option><option value="c">c</option><option value="rust">rust</option>' +
          '<option value="go">go</option><option value="python">python</option><option value="nix">nix</option>' +
          '<option value="toml">toml</option><option value="swift">swift</option><option value="diff">diff</option>' +
        '</select>' +
        '<input id="pop-code-file" type="text" placeholder="Optional filename (e.g. sysctl.conf)" />' +
      '</div>' +
      '<div style="display:flex;gap:8px;">' +
        '<button type="button" class="btn-primary" id="pop-code-ok">Insert Code Block</button>' +
        '<button type="button" class="btn-secondary" id="pop-cancel">Cancel</button>' +
      '</div>',
      function () {
        document.getElementById('pop-cancel').addEventListener('click', closePopover);
        document.getElementById('pop-code-ok').addEventListener('click', function () {
          var lang = document.getElementById('pop-code-lang').value;
          var file = document.getElementById('pop-code-file').value.trim();
          var info = file ? lang + ' file=' + file : lang;
          insertAtCursor('\`\`\`' + info + '\\n# command or source code\\n\`\`\`');
          closePopover();
        });
      }
    );
  });

  document.getElementById('btn-pop-bench').addEventListener('click', function () {
    openPopover(
      '<div style="font-size:0.75rem;font-weight:600;">Insert Graphical Benchmark Chart</div>' +
      '<div class="popover-row">' +
        '<input id="pop-b-title" type="text" value="Sustained Throughput Comparison" placeholder="Chart title" />' +
        '<input id="pop-b-unit" type="text" value="GB/s" placeholder="Unit (ms, GB/s, W)" />' +
        '<select id="pop-b-dir"><option value="higher">Higher is better</option><option value="lower">Lower is better</option></select>' +
      '</div>' +
      '<div id="pop-b-rows" style="display:flex;flex-direction:column;gap:6px;">' +
        '<div class="spec-row-edit"><input type="text" value="System A" /><input type="text" value="11.4 | Primary test" /><button type="button" class="btn-danger" style="padding:4px 8px;">&times;</button></div>' +
        '<div class="spec-row-edit"><input type="text" value="System B" /><input type="text" value="5.8 | Baseline" /><button type="button" class="btn-danger" style="padding:4px 8px;">&times;</button></div>' +
      '</div>' +
      '<div style="display:flex;gap:8px;flex-wrap:wrap;">' +
        '<button type="button" class="btn-secondary" id="pop-b-add">+ Add Metric Row</button>' +
        '<button type="button" class="btn-primary" id="pop-b-ok">Insert Benchmark</button>' +
        '<button type="button" class="btn-secondary" id="pop-cancel">Cancel</button>' +
      '</div>',
      function () {
        var rowsWrap = document.getElementById('pop-b-rows');
        function wireDelete(row) {
          row.querySelector('button').addEventListener('click', function () { row.remove(); });
        }
        rowsWrap.querySelectorAll('.spec-row-edit').forEach(wireDelete);
        document.getElementById('pop-b-add').addEventListener('click', function () {
          var row = document.createElement('div');
          row.className = 'spec-row-edit';
          row.innerHTML = '<input type="text" placeholder="Device / Config" /><input type="text" placeholder="Value | Optional note" /><button type="button" class="btn-danger" style="padding:4px 8px;">&times;</button>';
          wireDelete(row);
          rowsWrap.appendChild(row);
        });
        document.getElementById('pop-cancel').addEventListener('click', closePopover);
        document.getElementById('pop-b-ok').addEventListener('click', function () {
          var bt = document.getElementById('pop-b-title').value.trim() || 'Benchmark Comparison';
          var bu = document.getElementById('pop-b-unit').value.trim();
          var bd = document.getElementById('pop-b-dir').value;
          var lines = [SC_OPEN + 'benchmark title="' + bt + '" unit="' + bu + '" direction="' + bd + '"' + SC_CLOSE];
          rowsWrap.querySelectorAll('.spec-row-edit').forEach(function (r) {
            var ins = r.querySelectorAll('input');
            var name = ins[0].value.trim();
            var rest = ins[1].value.trim();
            if (name && rest) lines.push(name + ' | ' + rest);
          });
          lines.push(SC_OPEN + '/benchmark' + SC_CLOSE);
          insertAtCursor(lines.join('\\n'));
          closePopover();
        });
      }
    );
  });

  document.getElementById('btn-pop-callout').addEventListener('click', function () {
    openPopover(
      '<div style="font-size:0.75rem;font-weight:600;">Insert Callout Box</div>' +
      '<div class="popover-row">' +
        '<select id="pop-c-kind"><option value="tip">Tip</option><option value="note">Note</option><option value="warning">Warning</option></select>' +
        '<input id="pop-c-title" type="text" value="Hardware Note" placeholder="Callout title" />' +
        '<input id="pop-c-body" type="text" value="Key engineering observation." placeholder="Short message" />' +
      '</div>' +
      '<div style="display:flex;gap:8px;">' +
        '<button type="button" class="btn-primary" id="pop-c-ok">Insert Callout</button>' +
        '<button type="button" class="btn-secondary" id="pop-cancel">Cancel</button>' +
      '</div>',
      function () {
        document.getElementById('pop-cancel').addEventListener('click', closePopover);
        document.getElementById('pop-c-ok').addEventListener('click', function () {
          var k = document.getElementById('pop-c-kind').value;
          var t = document.getElementById('pop-c-title').value.trim() || 'Note';
          var b = document.getElementById('pop-c-body').value.trim() || 'Details here.';
          insertAtCursor(SC_OPEN + k + ' title="' + t + '"' + SC_CLOSE + '\\n' + b + '\\n' + SC_OPEN + '/' + k + SC_CLOSE);
          closePopover();
        });
      }
    );
  });

  document.getElementById('btn-pop-style').addEventListener('click', function () {
    var savedPrefs = {};
    try { savedPrefs = JSON.parse(localStorage.getItem('kestrel-appearance-prefs') || '{}'); } catch (e) {}
    var fontVal = savedPrefs.codeFontId || 'jetbrains';
    var sizeVal = String(savedPrefs.codeSizePx || 13);
    var colorVal = savedPrefs.linkColorId || 'blue';
    var underVal = savedPrefs.linkUnderline || 'hover';

    openPopover(
      '<div style="font-size:0.75rem;font-weight:600;">Customize Code Fonts &amp; Link Style</div>' +
      '<div class="popover-row">' +
        '<select id="pop-s-font">' +
          '<option value="jetbrains"' + (fontVal === 'jetbrains' ? ' selected' : '') + '>JetBrains Mono</option>' +
          '<option value="plex"' + (fontVal === 'plex' ? ' selected' : '') + '>IBM Plex Mono</option>' +
          '<option value="fira"' + (fontVal === 'fira' ? ' selected' : '') + '>Fira Code</option>' +
          '<option value="source"' + (fontVal === 'source' ? ' selected' : '') + '>Source Code Pro</option>' +
          '<option value="system"' + (fontVal === 'system' ? ' selected' : '') + '>System SF Mono</option>' +
        '</select>' +
        '<select id="pop-s-size">' +
          '<option value="12"' + (sizeVal === '12' ? ' selected' : '') + '>12px Code</option>' +
          '<option value="13"' + (sizeVal === '13' ? ' selected' : '') + '>13px Code (Default)</option>' +
          '<option value="14"' + (sizeVal === '14' ? ' selected' : '') + '>14px Code</option>' +
        '</select>' +
        '<select id="pop-s-color">' +
          '<option value="blue"' + (colorVal === 'blue' ? ' selected' : '') + '>Apple Blue Links</option>' +
          '<option value="indigo"' + (colorVal === 'indigo' ? ' selected' : '') + '>Apple Indigo Links</option>' +
          '<option value="emerald"' + (colorVal === 'emerald' ? ' selected' : '') + '>Mint Emerald Links</option>' +
          '<option value="amber"' + (colorVal === 'amber' ? ' selected' : '') + '>Warm Amber Links</option>' +
          '<option value="rose"' + (colorVal === 'rose' ? ' selected' : '') + '>Titanium Slate Links</option>' +
        '</select>' +
        '<select id="pop-s-under">' +
          '<option value="hover"' + (underVal === 'hover' ? ' selected' : '') + '>Underline on Hover</option>' +
          '<option value="always"' + (underVal === 'always' ? ' selected' : '') + '>Always Underlined</option>' +
        '</select>' +
      '</div>' +
      '<div style="display:flex;gap:8px;align-items:center;">' +
        '<button type="button" class="btn-primary" id="pop-s-ok">Apply Style</button>' +
        '<button type="button" class="btn-secondary" id="pop-cancel">Close</button>' +
      '</div>',
      function () {
        var fontStacks = {
          jetbrains: '"JetBrains Mono", ui-monospace, monospace',
          plex: '"IBM Plex Mono", ui-monospace, monospace',
          fira: '"Fira Code", ui-monospace, monospace',
          source: '"Source Code Pro", ui-monospace, monospace',
          system: 'ui-monospace, SFMono-Regular, Menlo, monospace'
        };
        var linkColors = {
          blue: ['#0052ff', '#3b82f6'],
          indigo: ['#4f46e5', '#818cf8'],
          emerald: ['#0b6e4f', '#30d158'],
          amber: ['#b45309', '#ffd60a'],
          rose: ['#424245', '#aeaeb2']
        };
        document.getElementById('pop-cancel').addEventListener('click', closePopover);
        document.getElementById('pop-s-ok').addEventListener('click', function () {
          var fId = document.getElementById('pop-s-font').value;
          var sPx = Number(document.getElementById('pop-s-size').value) || 13;
          var cId = document.getElementById('pop-s-color').value;
          var uMode = document.getElementById('pop-s-under').value;
          var nextPrefs = {
            codeFontId: fId,
            codeFontStack: fontStacks[fId] || fontStacks.jetbrains,
            codeSizePx: sPx,
            linkColorId: cId,
            linkLight: (linkColors[cId] || linkColors.blue)[0],
            linkDark: (linkColors[cId] || linkColors.blue)[1],
            linkUnderline: uMode
          };
          try { localStorage.setItem('kestrel-appearance-prefs', JSON.stringify(nextPrefs)); } catch (e) {}
          var root = document.documentElement;
          root.style.setProperty('--code-font', nextPrefs.codeFontStack);
          root.style.setProperty('--code-size', nextPrefs.codeSizePx + 'px');
          root.style.setProperty('--link-light', nextPrefs.linkLight);
          root.style.setProperty('--link-dark', nextPrefs.linkDark);
          root.style.setProperty('--link-decoration', uMode === 'always' ? 'underline' : 'none');
          setStatus('Updated code font and link styling across previews &amp; articles.', 'ok');
          closePopover();
        });
      }
    );
  });

  // View mode switcher
  document.querySelectorAll('[data-view]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      viewMode = btn.getAttribute('data-view');
      document.querySelectorAll('[data-view]').forEach(function (b) { b.classList.remove('active'); });
      btn.classList.add('active');
      workspaceEl.className = 'writer-workspace' + (viewMode !== 'split' ? ' mode-' + viewMode : '');
      editorPaneEl.hidden = viewMode === 'preview' || viewMode === 'toml';
      previewEl.hidden = viewMode === 'write';
      renderMarkdownPreview();
    });
  });

  // Library drawer controls
  document.getElementById('btn-toggle-library').addEventListener('click', function () {
    if (libraryEl.hasAttribute('hidden')) {
      libraryEl.removeAttribute('hidden');
      renderLibrary();
    } else {
      libraryEl.setAttribute('hidden', '');
    }
  });

  document.querySelectorAll('.library-tab[data-filter]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      libraryFilter = btn.getAttribute('data-filter');
      document.querySelectorAll('.library-tab[data-filter]').forEach(function (b) { b.classList.remove('active'); });
      btn.classList.add('active');
      renderLibrary();
    });
  });

  librarySearchEl.addEventListener('input', renderLibrary);

  coverFileEl.addEventListener('change', function (e) {
    var f = e.target.files && e.target.files[0];
    if (!f) return;
    saveImageAsset(f).then(function (url) {
      coverEl.value = url;
      updateAll();
      setStatus('Cover image ready at <code>' + escapeHtml(url) + '</code>.', 'ok');
    });
  });

  clearCoverBtn.addEventListener('click', function () {
    coverEl.value = '';
    updateAll();
  });

  bodyEl.addEventListener('paste', function (e) {
    var items = (e.clipboardData && e.clipboardData.items) ? Array.prototype.slice.call(e.clipboardData.items) : [];
    var imgItem = items.find(function (it) { return it.type && it.type.indexOf('image/') === 0; });
    if (!imgItem) return;
    var f = imgItem.getAsFile();
    if (!f) return;
    e.preventDefault();
    saveImageAsset(f).then(function (url) {
      insertAtCursor('![Hardware figure](' + url + ')');
      setStatus('Pasted image saved to <code>' + escapeHtml(url) + '</code>.', 'ok');
    });
  });

  bodyEl.addEventListener('dragover', function (e) {
    if (e.dataTransfer && e.dataTransfer.types && Array.prototype.indexOf.call(e.dataTransfer.types, 'Files') !== -1) {
      e.preventDefault();
      bodyEl.classList.add('drag-over');
    }
  });
  bodyEl.addEventListener('dragleave', function () {
    bodyEl.classList.remove('drag-over');
  });
  bodyEl.addEventListener('drop', function (e) {
    bodyEl.classList.remove('drag-over');
    var files = (e.dataTransfer && e.dataTransfer.files) ? Array.prototype.slice.call(e.dataTransfer.files) : [];
    var imgs = files.filter(function (f) { return f.type && f.type.indexOf('image/') === 0; });
    if (!imgs.length) return;
    e.preventDefault();
    imgs.forEach(function (f) {
      saveImageAsset(f).then(function (url) {
        var alt = f.name ? f.name.replace(/\\.[^.]+$/, '') : 'Hardware figure';
        insertAtCursor('![' + alt + '](' + url + ')');
        setStatus('Dropped image saved to <code>' + escapeHtml(url) + '</code>.', 'ok');
      });
    });
  });

  linkFolderBtn.addEventListener('click', async function () {
    if (!window.showDirectoryPicker) return;
    try {
      linkedDirHandle = await window.showDirectoryPicker({ mode: 'readwrite' });
      setStatus('Linked folder <strong>' + escapeHtml(linkedDirHandle.name) + '</strong>. Publishing writes directly into <code>content/posts/</code> and live-reloads Hugo.', 'ok');
      await refreshDiskPostsFromFolder();
    } catch (e) {}
  });

  // Keyboard shortcuts inside editor
  bodyEl.addEventListener('keydown', function (e) {
    if (!(e.metaKey || e.ctrlKey)) return;
    var k = e.key.toLowerCase();
    if (k === 'b') { e.preventDefault(); wrapSelection('**', 'bold text'); }
    if (k === 'i') { e.preventDefault(); wrapSelection('*', 'italic text'); }
    if (k === 'k') { e.preventDefault(); document.getElementById('btn-pop-link').click(); }
    if (k === 's') { e.preventDefault(); saveOrPublish(true); }
  });

  titleEl.addEventListener('input', function () {
    if (!slugManuallyEdited) slugEl.value = slugify(titleEl.value);
    updateAll();
  });
  slugEl.addEventListener('input', function () { slugManuallyEdited = true; updateAll(); });
  [sectionEl, tagsEl, deskEl, seriesEl, summaryEl, coverEl, bodyEl].forEach(function (el) {
    el.addEventListener('input', updateAll);
  });

  document.getElementById('btn-new-post').addEventListener('click', resetBlankPost);

  function downloadFile(filename, content) {
    var blob = new Blob([content], { type: 'text/markdown;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  document.getElementById('btn-download-md').addEventListener('click', function () {
    var b = buildBundle(false);
    downloadFile(b.slug + '.md', b.markdown);
    setStatus('Downloaded <code>' + escapeHtml(b.slug) + '.md</code>. Move it into <code>content/posts/</code>.', 'ok');
  });

  document.getElementById('btn-copy-cli').addEventListener('click', function () {
    var b = buildBundle(false);
    var cmd = "cat << 'EOF' > content/posts/" + b.slug + ".md\\n" + b.markdown + "EOF";
    navigator.clipboard.writeText(cmd).then(function () {
      setStatus('Copied terminal command for <code>content/posts/' + escapeHtml(b.slug) + '.md</code>.', 'ok');
    });
  });

  async function saveOrPublish(asDraft) {
    if (!titleEl.value.trim()) {
      setStatus('Please enter a post title first.', 'warn');
      return;
    }
    var b = buildBundle(asDraft);

    if (writerOnline) {
      try {
        var r = await fetch(WRITER_API + '/api/posts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ slug: b.slug, content: b.markdown })
        });
        var res = await r.json();
        if (res && res.ok) {
          var year = b.date.slice(0, 4);
          var url = '/posts/' + year + '/' + b.slug + '/';
          refreshWriterApiPosts();
          setStatus((asDraft ? 'Saved draft ' : 'Published ') + '<code>' + escapeHtml(res.path) + '</code> &mdash; <a href="' + url + '" style="color:var(--accent);font-weight:600;">Open page &rarr;</a>', 'ok');
          return;
        }
      } catch (e) {}
    }

    if (linkedDirHandle) {
      try {
        await writeDiskPostToFolder(b.slug, b.markdown);
        var yr = b.date.slice(0, 4);
        var postUrl = '/posts/' + yr + '/' + b.slug + '/';
        setStatus((asDraft ? 'Saved draft ' : 'Published ') + '<code>content/posts/' + escapeHtml(b.slug) + '.md</code> &mdash; <a href="' + postUrl + '" style="color:var(--accent);font-weight:600;">Open page &rarr;</a>', 'ok');
        return;
      } catch (err) {
        setStatus('Folder write failed: ' + escapeHtml(err.message), 'warn');
        return;
      }
    }

    if (asDraft) {
      saveBrowserDraft({
        slug: b.slug,
        title: titleEl.value.trim(),
        date: b.date,
        draft: true,
        section: sectionEl.value,
        tags: tagsEl.value.split(',').map(function (t) { return t.trim(); }).filter(Boolean),
        desk: deskEl.value,
        series: seriesEl.value,
        summary: summaryEl.value,
        cover: coverEl.value,
        specs: specsState,
        body: bodyEl.value
      });
      renderLibrary();
      setStatus('Draft <code>' + escapeHtml(b.slug) + '</code> saved in browser storage (open Posts &amp; Drafts anytime, or click Download .md / Link Hugo Folder to save to disk).', 'ok');
      return;
    }

    if (window.showSaveFilePicker) {
      try {
        var handle = await window.showSaveFilePicker({
          suggestedName: b.slug + '.md',
          types: [{ description: 'Hugo Markdown', accept: { 'text/markdown': ['.md'] } }]
        });
        var writable = await handle.createWritable();
        await writable.write(b.markdown);
        await writable.close();
        setStatus('Saved <code>' + escapeHtml(b.slug) + '.md</code> directly to disk.', 'ok');
        return;
      } catch (e) {}
    }
    downloadFile(b.slug + '.md', b.markdown);
    setStatus('Downloaded <code>' + escapeHtml(b.slug) + '.md</code>. Place into <code>content/posts/</code>.', 'ok');
  }

  document.getElementById('btn-save-draft').addEventListener('click', function () { saveOrPublish(true); });
  document.getElementById('btn-publish').addEventListener('click', function () { saveOrPublish(false); });

  // Initialization: detect ?edit=slug, writer.mjs, or autosaved draft
  bodyEl.value = DEFAULT_STARTER_BODY;
  var params = new URLSearchParams(window.location.search);
  var editParam = params.get('edit');
  if (editParam) {
    var matchBuilt = hugoBuiltPosts.find(function (p) { return p.slug === editParam; });
    if (matchBuilt) loadPostIntoEditor(matchBuilt);
  } else {
    try {
      var saved = JSON.parse(localStorage.getItem(AUTOSAVE_KEY) || 'null');
      if (saved && (saved.title || saved.body)) {
        specsState = Array.isArray(saved.specs) ? saved.specs : [];
        titleEl.value = saved.title || '';
        sectionEl.value = saved.section || 'AI Systems';
        slugEl.value = saved.slug || '';
        tagsEl.value = saved.tags || 'engineering, reliability';
        deskEl.value = saved.desk || 'techjournal Editorial Desk';
        seriesEl.value = saved.series || '';
        summaryEl.value = saved.summary || '';
        coverEl.value = saved.cover || '';
        activeEditDate = saved.date || '';
        if (saved.body) bodyEl.value = saved.body;
        renderSpecsEditor();
      }
    } catch (e) {}
  }

  fetch(WRITER_API + '/api/health')
    .then(function (r) { return r.json(); })
    .then(function (data) {
      if (data && data.ok) {
        writerOnline = true;
        setStatus('Local writer companion active (<code>writer.mjs</code>). Create, read, edit, upload images, and publish straight into <code>content/posts/</code>.', 'ok');
        refreshWriterApiPosts();
        if (editParam) {
          fetch(WRITER_API + '/api/posts/' + encodeURIComponent(editParam))
            .then(function (r) { return r.json(); })
            .then(function (res) { if (res && res.ok && res.post) loadPostIntoEditor(res.post); });
        }
      }
    })
    .catch(function () {
      writerOnline = false;
      if (window.showDirectoryPicker) {
        linkFolderBtn.style.display = 'inline-block';
        setStatus('Running in pure local mode. Click <strong>Link Project Folder</strong> once to edit &amp; save directly inside <code>content/posts/</code>, or publish via Export / Save Picker.', '');
      } else {
        setStatus('Running in pure local mode. Open <strong>Posts &amp; Drafts</strong> to read/edit any story, or save via <strong>Export .md</strong>.', '');
      }
    });

  renderSpecsEditor();
  syncCoverThumb();
  renderMarkdownPreview();
  renderLibrary();
})();
</script>
{{ else }}
<section class="swiss-hero">
  <p class="article-deck">Redirecting to <a href="{{ "/" | relURL }}">techjournal</a>...</p>
  <meta http-equiv="refresh" content="0; url={{ "/" | relURL }}" />
</section>
{{ end }}
{{ end }}
`;

export const HUGO_WRITER_MJS = `import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';

const PORT = 1314;
const POSTS_DIR = path.resolve(process.cwd(), 'content', 'posts');
const IMAGES_DIR = path.resolve(process.cwd(), 'assets', 'images');

fs.mkdirSync(POSTS_DIR, { recursive: true });
fs.mkdirSync(IMAGES_DIR, { recursive: true });

// Start Hugo development server with drafts enabled
const hugo = spawn('hugo', ['server', '-D', '--bind', '127.0.0.1'], {
  stdio: 'inherit',
});

hugo.on('error', (err) => {
  console.error('Failed to start Hugo. Is hugo installed and on your PATH?', err.message);
  process.exit(1);
});

function parseFrontmatter(raw, fallbackSlug) {
  const match = raw.match(/^\\+\\+\\+\\r?\\n([\\s\\S]*?)\\r?\\n\\+\\+\\+\\r?\\n?([\\s\\S]*)$/);
  if (!match) return { slug: fallbackSlug, title: fallbackSlug, body: raw, draft: false };
  const fm = match[1];
  const body = (match[2] || '').replace(/^\\r?\\n+/, '');
  const str = (key) => {
    const m = fm.match(new RegExp('^' + key + '\\\\s*=\\\\s*"((?:[^"\\\\\\\\]|\\\\\\\\.)*)"', 'm'));
    return m ? m[1].replace(/\\\\"/g, '"') : '';
  };
  const arr = (key) => {
    const m = fm.match(new RegExp('^' + key + '\\\\s*=\\\\s*\\\\[([^\\\\]]*)\\\\]', 'm'));
    return m ? m[1].split(',').map((s) => s.trim().replace(/^["']|["']$/g, '')).filter(Boolean) : [];
  };
  const dateM = fm.match(/^date\\s*=\\s*(\\d{4}-\\d{2}-\\d{2})/m);
  const coverM = fm.match(/\\[params\\.cover\\][\\s\\S]*?image\\s*=\\s*"([^"]*)"/);
  const specs = fm.split(/\\[\\[params\\.specs\\]\\]/).slice(1).map((blk) => {
    const lm = blk.match(/label\\s*=\\s*"((?:[^"\\\\]|\\\\.)*)"/);
    const vm = blk.match(/value\\s*=\\s*"((?:[^"\\\\]|\\\\.)*)"/);
    return lm && vm ? { label: lm[1].replace(/\\\\"/g, '"'), value: vm[1].replace(/\\\\"/g, '"') } : null;
  }).filter(Boolean);

  return {
    slug: str('slug') || fallbackSlug,
    title: str('title') || fallbackSlug,
    date: dateM ? dateM[1] : '',
    draft: /^draft\\s*=\\s*true/m.test(fm),
    section: arr('categories')[0] || 'AI Systems',
    tags: arr('tags'),
    series: arr('series')[0] || '',
    desk: str('desk') || 'techjournal Editorial Desk',
    summary: str('summary'),
    cover: coverM ? coverM[1] : '',
    specs,
    body,
  };
}

function listAllPosts() {
  return fs.readdirSync(POSTS_DIR)
    .filter((f) => f.endsWith('.md'))
    .map((filename) => {
      const fullPath = path.join(POSTS_DIR, filename);
      const raw = fs.readFileSync(fullPath, 'utf8');
      const fallbackSlug = filename.replace(/\\.md$/, '');
      const parsed = parseFrontmatter(raw, fallbackSlug);
      const year = (parsed.date || '2026').slice(0, 4);
      return {
        ...parsed,
        filename,
        permalink: \`/posts/\${year}/\${parsed.slug}/\`,
      };
    })
    .sort((a, b) => String(b.date).localeCompare(String(a.date)));
}

function sendJson(res, status, payload) {
  res.writeHead(status, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(payload));
}

function readJsonBody(req, maxBytes = 8 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > maxBytes) {
        req.destroy();
        reject(new Error('Payload too large'));
      }
    });
    req.on('end', () => {
      try {
        resolve(JSON.parse(raw || '{}'));
      } catch (err) {
        reject(err);
      }
    });
    req.on('error', reject);
  });
}

const server = http.createServer(async (req, res) => {
  const origin = req.headers.origin || '';
  if (origin === 'http://localhost:1313' || origin === 'http://127.0.0.1:1313') {
    res.setHeader('Access-Control-Allow-Origin', origin);
  }
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  const reqUrl = (req.url || '/').split('?')[0];

  if (req.method === 'GET' && reqUrl === '/api/health') {
    return sendJson(res, 200, { ok: true });
  }

  if (req.method === 'GET' && reqUrl === '/api/posts') {
    try {
      return sendJson(res, 200, { ok: true, posts: listAllPosts() });
    } catch (err) {
      return sendJson(res, 500, { ok: false, error: err.message });
    }
  }

  if (req.method === 'GET' && reqUrl.startsWith('/api/posts/')) {
    const slug = decodeURIComponent(reqUrl.slice('/api/posts/'.length)).trim().toLowerCase();
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
      return sendJson(res, 400, { ok: false, error: 'Invalid slug' });
    }
    const found = listAllPosts().find((p) => p.slug === slug || p.filename === \`\${slug}.md\`);
    if (!found) return sendJson(res, 404, { ok: false, error: 'Post not found' });
    return sendJson(res, 200, { ok: true, post: found });
  }

  if (req.method === 'POST' && reqUrl === '/api/posts') {
    try {
      const parsed = await readJsonBody(req, 2 * 1024 * 1024);
      const slug = String(parsed.slug || '').trim().toLowerCase();
      const content = String(parsed.content || '');

      if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
        return sendJson(res, 400, { ok: false, error: 'Invalid slug format' });
      }

      const targetPath = path.resolve(POSTS_DIR, \`\${slug}.md\`);
      if (!targetPath.startsWith(POSTS_DIR + path.sep)) {
        return sendJson(res, 400, { ok: false, error: 'Invalid path' });
      }

      fs.writeFileSync(targetPath, content, 'utf8');
      return sendJson(res, 200, { ok: true, path: \`content/posts/\${slug}.md\` });
    } catch (err) {
      return sendJson(res, 400, { ok: false, error: err.message });
    }
  }

  if (req.method === 'DELETE' && reqUrl.startsWith('/api/posts/')) {
    const slug = decodeURIComponent(reqUrl.slice('/api/posts/'.length)).trim().toLowerCase();
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
      return sendJson(res, 400, { ok: false, error: 'Invalid slug format' });
    }
    const targetPath = path.resolve(POSTS_DIR, \`\${slug}.md\`);
    if (!targetPath.startsWith(POSTS_DIR + path.sep) || !fs.existsSync(targetPath)) {
      return sendJson(res, 404, { ok: false, error: 'Post not found' });
    }
    fs.unlinkSync(targetPath);
    return sendJson(res, 200, { ok: true });
  }

  if (req.method === 'GET' && reqUrl.startsWith('/api/media/')) {
    const rawName = path.basename(decodeURIComponent(reqUrl.slice('/api/media/'.length))).toLowerCase().replace(/[^a-z0-9._-]/g, '-');
    const targetPath = path.resolve(IMAGES_DIR, rawName);
    if (!targetPath.startsWith(IMAGES_DIR + path.sep) || !fs.existsSync(targetPath)) {
      res.writeHead(404);
      res.end('Not found');
      return;
    }
    const ext = path.extname(rawName);
    const mime = ext === '.webp' ? 'image/webp' : ext === '.png' ? 'image/png' : ext === '.gif' ? 'image/gif' : 'image/jpeg';
    res.writeHead(200, { 'Content-Type': mime, 'Cache-Control': 'no-cache' });
    fs.createReadStream(targetPath).pipe(res);
    return;
  }

  if (req.method === 'POST' && reqUrl === '/api/upload') {
    try {
      const parsed = await readJsonBody(req, 8 * 1024 * 1024);
      const rawName = path.basename(String(parsed.filename || 'image.webp')).toLowerCase().replace(/[^a-z0-9._-]/g, '-');
      const dataUrl = String(parsed.dataUrl || '');
      const m = dataUrl.match(/^data:image\\/(png|jpeg|jpg|webp|gif);base64,([A-Za-z0-9+/=]+)$/);
      if (!m) return sendJson(res, 400, { ok: false, error: 'Unsupported image encoding' });
      const targetPath = path.resolve(IMAGES_DIR, rawName);
      if (!targetPath.startsWith(IMAGES_DIR + path.sep)) {
        return sendJson(res, 400, { ok: false, error: 'Invalid filename' });
      }
      fs.writeFileSync(targetPath, Buffer.from(m[2], 'base64'));
      return sendJson(res, 200, {
        ok: true,
        url: \`/images/\${rawName}\`,
        previewUrl: \`http://127.0.0.1:\${PORT}/api/media/\${rawName}\`,
      });
    } catch (err) {
      return sendJson(res, 400, { ok: false, error: err.message });
    }
  }

  return sendJson(res, 404, { ok: false, error: 'Not found' });
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(\`\\nLocal Hugo Writer Studio ready at http://127.0.0.1:\${PORT}\`);
  console.log('Open http://localhost:1313/write/ in your browser to create, read, and edit posts (hidden in consumer production builds).\\n');
});

const shutdown = () => {
  server.close();
  hugo.kill('SIGTERM');
  process.exit(0);
};

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
`;

export const HUGO_FAVICON_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" fill="none">
  <rect x="2" y="2" width="60" height="60" rx="6" fill="#0A0A0C" />
  <path d="M16 21H36V25.5H28.5V46H23.5V25.5H16V21Z" fill="#FFFFFF" />
  <path d="M44.5 21H48.5L38.5 46H34.5L44.5 21Z" fill="#0052FF" />
</svg>
`;

export function exportHugoProjectZip(
  posts: Post[],
  prefs: SiteAppearancePrefs = DEFAULT_APPEARANCE_PREFS
): Blob {
  const fontOpt =
    CODE_FONT_OPTIONS.find((f) => f.id === prefs.codeFont) || CODE_FONT_OPTIONS[0];
  const colorOpt =
    LINK_COLOR_OPTIONS.find((c) => c.id === prefs.linkColor) || LINK_COLOR_OPTIONS[0];

  const customizedSwissCss = HUGO_SWISS_CSS
    .replace(
      '--code-font: "JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace;',
      `--code-font: ${fontOpt.stack};`
    )
    .replace('--code-size: 13px;', `--code-size: ${prefs.codeSizePx}px;`)
    .replace('--link-light: #0052ff;', `--link-light: ${colorOpt.light};`)
    .replace('--link-dark: #3b82f6;', `--link-dark: ${colorOpt.dark};`)
    .replace(
      '--link-decoration: none;',
      `--link-decoration: ${prefs.linkUnderline === 'always' ? 'underline' : 'none'};`
    );

  const tomlConfig = `baseURL = "http://localhost:1313/"
locale = "en-us"
title = "techjournal"
buildFuture = true
enableRobotsTXT = true
enableGitInfo = false

[permalinks]
  posts = "/posts/:year/:slug/"

[taxonomies]
  category = "categories"
  tag = "tags"
  series = "series"

[imaging]
  resampleFilter = "CatmullRom"
  quality = 78
  anchor = "Smart"

[markup]
  [markup.goldmark.renderer]
    unsafe = true
  [markup.highlight]
    noClasses = false
    lineNos = ${prefs.showLineNumbers}
    style = "github"
  [markup.tableOfContents]
    startLevel = 2
    endLevel = 3

[outputs]
  home = ["HTML", "RSS", "JSON"]
  section = ["HTML", "RSS"]

[params]
  author = "techjournal Editorial Desk"
  publisher = "techjournal"
  contactEmail = "info@techjournal.com"
  tagline = "Independent Technical Publication"
  description = "Deep-dive engineering guides, local AI architecture, security hardening, Linux isolation, and silicon benchmarks from techjournal."
  codeCopyButtons = true
  newsletterWebhook = "https://script.google.com/macros/s/AKfycbwd84JCpEBnTLTZJ_vx0koxPivzW_dVmAzHDKNLfTyX1iZ3Pv6M-cDx7-dytSwikfsuwA/exec"
`;

  const entries: ZipEntryInput[] = [
    { path: 'techjournal-hugo/hugo.toml', content: tomlConfig },
    { path: 'techjournal-hugo/README.md', content: HUGO_README_MD },
    { path: 'techjournal-hugo/writer.mjs', content: HUGO_WRITER_MJS },
    { path: 'techjournal-hugo/archetypes/default.md', content: HUGO_ARCHETYPE_DEFAULT },
    { path: 'techjournal-hugo/layouts/404.html', content: HUGO_404_HTML },
    { path: 'techjournal-hugo/layouts/_default/baseof.html', content: HUGO_BASEOF_HTML },
    { path: 'techjournal-hugo/layouts/_default/list.html', content: HUGO_LIST_HTML },
    { path: 'techjournal-hugo/layouts/_default/single.html', content: HUGO_SINGLE_HTML },
    { path: 'techjournal-hugo/layouts/_default/_markup/render-image.html', content: HUGO_RENDER_IMAGE_HTML },
    { path: 'techjournal-hugo/layouts/_default/index.json', content: HUGO_INDEX_JSON },
    { path: 'techjournal-hugo/layouts/sitemap.xml', content: HUGO_SITEMAP_XML },
    { path: 'techjournal-hugo/layouts/robots.txt', content: HUGO_ROBOTS_TXT },
    { path: 'techjournal-hugo/layouts/sitemap/list.html', content: HUGO_SITEMAP_HTML },
    { path: 'techjournal-hugo/layouts/write/list.html', content: HUGO_WRITE_HTML },
    { path: 'techjournal-hugo/layouts/partials/header.html', content: HUGO_HEADER_HTML },
    { path: 'techjournal-hugo/layouts/partials/footer.html', content: HUGO_FOOTER_HTML },
    { path: 'techjournal-hugo/layouts/partials/newsletter.html', content: HUGO_NEWSLETTER_HTML },
    { path: 'techjournal-hugo/layouts/partials/responsive-image.html', content: HUGO_IMAGE_PARTIAL_HTML },
    { path: 'techjournal-hugo/layouts/shortcodes/note.html', content: HUGO_SHORTCODE_NOTE },
    { path: 'techjournal-hugo/layouts/shortcodes/tip.html', content: HUGO_SHORTCODE_TIP },
    { path: 'techjournal-hugo/layouts/shortcodes/warning.html', content: HUGO_SHORTCODE_WARNING },
    { path: 'techjournal-hugo/layouts/shortcodes/benchmark.html', content: HUGO_SHORTCODE_BENCHMARK },
    { path: 'techjournal-hugo/static/favicon.svg', content: HUGO_FAVICON_SVG },
    { path: 'techjournal-hugo/static/css/swiss.css', content: customizedSwissCss },
    { path: 'techjournal-hugo/content/bookmarks/_index.md', content: HUGO_BOOKMARKS_MD },
    { path: 'techjournal-hugo/content/about/_index.md', content: HUGO_ABOUT_MD },
    { path: 'techjournal-hugo/content/privacy/_index.md', content: HUGO_PRIVACY_MD },
    { path: 'techjournal-hugo/content/terms/_index.md', content: HUGO_TERMS_MD },
    { path: 'techjournal-hugo/content/sitemap/_index.md', content: HUGO_SITEMAP_MD },
    { path: 'techjournal-hugo/content/write/_index.md', content: HUGO_WRITE_MD },
    ...posts.map((post) => ({
      path: `techjournal-hugo/content/posts/${post.slug}.md`,
      content: generateHugoBundleMarkdown(post),
    })),
  ];

  return buildZipBlob(entries);
}
