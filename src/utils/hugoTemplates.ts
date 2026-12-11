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

Install Hugo (v0.128+ recommended):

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

Open **http://localhost:1313/write/** to browse all \`content/posts/*.md\` files, upload images into \`static/images/\`, save drafts, publish, or delete posts with 1-click automatic live reload.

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
  <title>{{ if .IsHome }}{{ site.Title }} — {{ site.Params.tagline }}{{ else }}{{ .Title }} — {{ site.Title }}{{ end }}</title>
  <meta name="description" content="{{ with .Params.summary }}{{ . }}{{ else }}{{ site.Params.description }}{{ end }}" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=DM+Sans:ital,opsz,wght@0,9..40,400..700;1,9..40,400..700&family=Fira+Code:wght@400..600&family=IBM+Plex+Mono:ital,wght@0,400..600;1,400&family=JetBrains+Mono:ital,wght@0,400..600;1,400&family=Manrope:wght@600;700;800&family=Source+Code+Pro:wght@400..600&display=swap" rel="stylesheet" />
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
      var lbl = document.getElementById('theme-toggle-label');
      if (lbl) lbl.textContent = isDark ? 'Light' : 'Dark';
    }
    syncThemeLabels();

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
        var marginX = 52;
        var y = 736;
        var pages = [[]];
        function addLine(text, font, size, r, g, b, leading, xOffset) {
          if (y < 60) {
            pages.push([]);
            y = 740;
          }
          var p = pages[pages.length - 1];
          p.push('BT /' + font + ' ' + size + ' Tf ' + r + ' ' + g + ' ' + b + ' rg ' + (marginX + (xOffset || 0)) + ' ' + y.toFixed(1) + ' Td (' + pdfEsc(text) + ') Tj ET');
          y -= leading;
        }
        pages[0].push('0.851 0.118 0.306 rg 52 758 508 2.5 re f');
        addLine('techjournal  |  Independent Technical Field Guide', 'F2', 8.5, 0.38, 0.40, 0.45, 16);
        addLine(pdfSanitize((docData.category || 'Guide').toUpperCase() + '  /  ' + (docData.date || '') + (docData.readingTime ? '  /  ' + docData.readingTime + ' min read' : '')), 'F2', 8.5, 0.851, 0.118, 0.306, 20);
        var titleLines = wrapChars(docData.title || 'Article', 50);
        titleLines.forEach(function (tl) { addLine(tl, 'F2', 17, 0.094, 0.102, 0.125, 22); });
        y -= 4;
        if (docData.summary) {
          var sumLines = wrapChars(docData.summary, 76);
          sumLines.forEach(function (sl) { addLine(sl, 'F1', 10.5, 0.25, 0.27, 0.33, 15); });
          y -= 8;
        }
        pages[pages.length - 1].push('0.85 0.85 0.87 RG 0.6 w ' + marginX + ' ' + (y + 4).toFixed(1) + ' m ' + (pageWidth - marginX) + ' ' + (y + 4).toFixed(1) + ' l S');
        y -= 14;
        (docData.blocks || []).forEach(function (blk) {
          if (blk.type === 'h2') {
            y -= 8;
            wrapChars(blk.text, 60).forEach(function (l) { addLine(l, 'F2', 12.5, 0.094, 0.102, 0.125, 17); });
            y -= 2;
          } else if (blk.type === 'h3') {
            y -= 4;
            wrapChars(blk.text, 66).forEach(function (l) { addLine(l, 'F2', 11, 0.12, 0.14, 0.18, 15); });
          } else if (blk.type === 'code') {
            y -= 3;
            String(blk.text || '').split(/\\r?\\n/).forEach(function (cl) {
              wrapChars(cl, 78).forEach(function (wl) {
                addLine(wl, 'F3', 8.5, 0.15, 0.18, 0.24, 12, 8);
              });
            });
            y -= 5;
          } else {
            wrapChars(blk.text, 82).forEach(function (l) { addLine(l, 'F1', 10, 0.17, 0.18, 0.21, 14.5, blk.indent || 0); });
            y -= 5;
          }
        });
        for (var pi = 0; pi < pages.length; pi++) {
          pages[pi].push('BT /F1 8 Tf 0.45 0.47 0.52 rg 52 30 Td (techjournal  |  Page ' + (pi + 1) + ' of ' + pages.length + ') Tj ET');
        }
        var objs = [];
        objs.push('1 0 obj\\n<< /Type /Catalog /Pages 2 0 R >>\\nendobj\\n');
        var kids = [];
        var nextId = 6;
        var pageObjs = [];
        for (var j = 0; j < pages.length; j++) {
          var pageId = nextId++;
          var contentId = nextId++;
          kids.push(pageId + ' 0 R');
          var streamStr = pages[j].join('\\n');
          pageObjs.push(pageId + ' 0 obj\\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 3 0 R /F2 4 0 R /F3 5 0 R >> >> /Contents ' + contentId + ' 0 R >>\\nendobj\\n');
          pageObjs.push(contentId + ' 0 obj\\n<< /Length ' + streamStr.length + ' >>\\nstream\\n' + streamStr + '\\nendstream\\nendobj\\n');
        }
        objs.push('2 0 obj\\n<< /Type /Pages /Kids [' + kids.join(' ') + '] /Count ' + pages.length + ' >>\\nendobj\\n');
        objs.push('3 0 obj\\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\\nendobj\\n');
        objs.push('4 0 obj\\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\\nendobj\\n');
        objs.push('5 0 obj\\n<< /Type /Font /Subtype /Type1 /BaseFont /Courier >>\\nendobj\\n');
        objs = objs.concat(pageObjs);
        var pdf = '%PDF-1.4\\n';
        var offsets = [0];
        for (var k = 0; k < objs.length; k++) {
          offsets.push(pdf.length);
          pdf += objs[k];
        }
        var xrefStart = pdf.length;
        pdf += 'xref\\n0 ' + (objs.length + 1) + '\\n0000000000 65535 f \\n';
        for (var m = 1; m <= objs.length; m++) {
          pdf += String(offsets[m]).padStart(10, '0') + ' 00000 n \\n';
        }
        pdf += 'trailer\\n<< /Size ' + (objs.length + 1) + ' /Root 1 0 R >>\\nstartxref\\n' + xrefStart + '\\n%%EOF';
        return new Blob([pdf], { type: 'application/pdf' });
      }
      function extractBlocksFromArticleEl(articleEl) {
        var blocks = [];
        var prose = articleEl.querySelector('.prose');
        if (!prose) return blocks;
        Array.prototype.forEach.call(prose.children, function (el) {
          var tag = el.tagName;
          if (tag === 'H2') blocks.push({ type: 'h2', text: el.textContent || '' });
          else if (tag === 'H3') blocks.push({ type: 'h3', text: el.textContent || '' });
          else if (tag === 'PRE') blocks.push({ type: 'code', text: el.textContent || '' });
          else if (tag === 'UL' || tag === 'OL') {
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
        var blob = buildArticlePdfBlob({ title: title, category: category, date: dateStr, readingTime: readingTime, summary: summary, blocks: blocks });
        triggerPdfSave(slug, blob);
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
              '<div class="dispatch-meta"><span class="u-dot dot-' + String(p.category || 'engineering').toLowerCase().replace(/[^a-z0-9]+/g, '-') + '"></span><span class="cat-badge cat-' + String(p.category || 'engineering').toLowerCase().replace(/[^a-z0-9]+/g, '-') + '">' + String(p.category || '') + '</span><span>&middot;</span><span>' + String(p.date || '') + '</span></div>' +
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
<header class="site-header">
  <div class="container header-grid">
    <a href="{{ "/" | relURL }}" class="brand">
      <span class="brand-word">techjournal</span><span class="brand-slash" aria-hidden="true">/</span>
    </a>

    <nav class="site-nav" aria-label="Primary navigation">
      <a href="{{ "/" | relURL }}" class="{{ if or .IsHome (eq .Section "posts") }}is-active{{ end }}">Latest</a>
      <a href="{{ "/categories/ai-systems/" | relURL }}" class="{{ if in $rel "/categories/ai-systems" }}is-active cat-ai-systems-line{{ end }}">AI Systems</a>
      <a href="{{ "/categories/engineering/" | relURL }}" class="{{ if in $rel "/categories/engineering" }}is-active cat-engineering-line{{ end }}">Engineering</a>
      <a href="{{ "/categories/linux/" | relURL }}" class="{{ if in $rel "/categories/linux" }}is-active cat-linux-line{{ end }}">Linux</a>
      <a href="{{ "/categories/silicon/" | relURL }}" class="{{ if in $rel "/categories/silicon" }}is-active cat-silicon-line{{ end }}">Silicon</a>
      <a href="{{ "/categories/security/" | relURL }}" class="{{ if in $rel "/categories/security" }}is-active cat-security-line{{ end }}">Security</a>
      <a href="{{ "/posts/" | relURL }}" class="{{ if eq $rel "/posts/" }}is-active{{ end }}">Archive</a>
    </nav>

    <div class="header-actions">
      <a href="{{ "/bookmarks/" | relURL }}" class="bookmark-nav-btn {{ if in $rel "/bookmarks" }}is-active{{ end }}" aria-label="Open saved reading list">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z"></path></svg>
        <span>Bookmarks</span>
        <span id="tj-bookmark-count" class="bookmark-count-pill" hidden>0</span>
      </a>
      <button type="button" id="kestrel-open-search" class="search-trigger">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="11" cy="11" r="8"></circle><path d="m21 21-4.3-4.3"></path></svg>
        <span>Search</span>
        <kbd>&#8984;K</kbd>
      </button>
    </div>
  </div>
</header>

<div class="site-utility-bar">
  <div class="container utility-grid">
    <nav class="utility-topics" aria-label="Topic desks">
      <a href="{{ "/" | relURL }}" class="utility-pill {{ if .IsHome }}is-active{{ end }}">All</a>
      <a href="{{ "/categories/ai-systems/" | relURL }}" class="utility-pill {{ if in $rel "/categories/ai-systems" }}is-active{{ end }}"><span class="u-dot dot-ai-systems"></span>AI Systems</a>
      <a href="{{ "/categories/engineering/" | relURL }}" class="utility-pill {{ if in $rel "/categories/engineering" }}is-active{{ end }}"><span class="u-dot dot-engineering"></span>Engineering</a>
      <a href="{{ "/categories/linux/" | relURL }}" class="utility-pill {{ if in $rel "/categories/linux" }}is-active{{ end }}"><span class="u-dot dot-linux"></span>Linux</a>
      <a href="{{ "/categories/silicon/" | relURL }}" class="utility-pill {{ if in $rel "/categories/silicon" }}is-active{{ end }}"><span class="u-dot dot-silicon"></span>Silicon</a>
      <a href="{{ "/categories/security/" | relURL }}" class="utility-pill {{ if in $rel "/categories/security" }}is-active{{ end }}"><span class="u-dot dot-security"></span>Security</a>
      <a href="{{ "/categories/workflows/" | relURL }}" class="utility-pill {{ if in $rel "/categories/workflows" }}is-active{{ end }}"><span class="u-dot dot-workflows"></span>Workflows</a>
      <a href="{{ "/bookmarks/" | relURL }}" class="utility-pill {{ if in $rel "/bookmarks" }}is-active{{ end }}">Reading List</a>
      <a href="{{ "/about/" | relURL }}" class="utility-pill {{ if in $rel "/about" }}is-active{{ end }}">About</a>
    </nav>

    <button type="button" class="utility-theme-btn" onclick="toggleTheme()" aria-label="Toggle color theme">
      <span id="theme-toggle-label">Theme</span>
    </button>
  </div>
</div>
`;

export const HUGO_FOOTER_HTML = `<footer class="site-footer">
  <div class="container footer-grid">
    <div class="footer-brand-line">
      <span class="footer-logo">{{ site.Title }}</span>
      <span class="footer-slash" aria-hidden="true">/</span>
      <span>Independent Technical Publication &middot; <a href="mailto:info@techjournal.com" style="color:inherit;text-decoration:none;">info@techjournal.com</a></span>
    </div>
    <nav class="footer-actions" aria-label="Footer navigation">
      <a href="{{ "/categories/ai-systems/" | relURL }}">AI Systems</a>
      <a href="{{ "/categories/engineering/" | relURL }}">Engineering</a>
      <a href="{{ "/categories/linux/" | relURL }}">Linux</a>
      <a href="{{ "/categories/silicon/" | relURL }}">Silicon</a>
      <a href="{{ "/categories/security/" | relURL }}">Security</a>
      <a href="{{ "/bookmarks/" | relURL }}">Bookmarks</a>
      <a href="{{ "/posts/" | relURL }}">Archive</a>
      <a href="{{ "/about/" | relURL }}">About</a>
      <a href="{{ "/privacy/" | relURL }}">Privacy Policy</a>
      <a href="{{ "/terms/" | relURL }}">Terms of Use</a>
      <a href="{{ "index.xml" | relURL }}">RSS</a>
    </nav>
  </div>
</footer>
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

    {{ $leadCat := "Engineering" }}
    {{ with $lead.Params.categories }}{{ $leadCat = index . 0 }}{{ end }}
    {{ $leadSlug := "" }}
    {{ with $lead.Params.slug }}{{ $leadSlug = . }}{{ else }}{{ with $lead.File }}{{ $leadSlug = .ContentBaseName }}{{ end }}{{ end }}
    <section class="lead-hero-card" aria-label="Featured guide">
      <div class="lead-top-beam" aria-hidden="true"></div>
      <div class="lead-hero-grid">
        <div class="lead-hero-copy">
          <div>
            <div class="lead-meta">
              <span class="cat-badge cat-{{ $leadCat | urlize }}">{{ $leadCat }}</span>
              <span aria-hidden="true">/</span>
              <time datetime="{{ $lead.Date.Format "2006-01-02" }}">{{ $lead.Date.Format "Jan 2, 2006" }}</time>
              <span aria-hidden="true">/</span>
              <span>{{ $lead.ReadingTime }} min read</span>
            </div>
            <h1 class="lead-title"><a href="{{ $lead.RelPermalink }}">{{ $lead.Title }}</a></h1>
            {{ with $lead.Params.summary }}<p class="lead-summary">{{ . }}</p>{{ end }}
          </div>
          <div class="lead-bottom">
            <div style="display:flex;align-items:center;gap:10px;">
              <a href="{{ $lead.RelPermalink }}" class="lead-cta">Read Guide &rarr;</a>
              <button type="button" class="mini-action-btn tj-bookmark-btn" data-slug="{{ $leadSlug }}"><span class="tj-bm-label">Save</span></button>
            </div>
            {{ with $lead.Params.tags }}
            <span class="lead-tags">{{ delimit (first 3 .) " / " }}</span>
            {{ end }}
          </div>
        </div>
        <div class="lead-hero-media">
          <span class="corner-tick corner-tl" aria-hidden="true"></span>
          <span class="corner-tick corner-br" aria-hidden="true"></span>
          {{ $leadImg := "" }}
          {{ with $lead.Params.cover }}{{ with .image }}{{ $leadImg = . }}{{ end }}{{ end }}
          {{ if $leadImg }}
          <a href="{{ $lead.RelPermalink }}" class="lead-img-frame">
            <img src="{{ $leadImg | relURL }}" alt="{{ $lead.Title }}" />
          </a>
          {{ else }}
          <a href="{{ $lead.RelPermalink }}" class="lead-fallback-frame">
            <span class="cat-badge cat-{{ $leadCat | urlize }}">techjournal &middot; {{ $leadCat }}</span>
            <strong>{{ $lead.Title }}</strong>
          </a>
          {{ end }}
        </div>
      </div>
    </section>

    {{ if gt (len $secondary) 0 }}
    <section class="featured-band" aria-label="Featured guides">
      <div class="band-head">
        <h2>Practical AI Infrastructure &amp; Isolation</h2>
        <span>Local Compute &middot; Security</span>
      </div>
      <div class="featured-grid">
        {{ range $secondary }}
        {{ $sCat := "Engineering" }}
        {{ with .Params.categories }}{{ $sCat = index . 0 }}{{ end }}
        {{ $sSlug := "" }}
        {{ with .Params.slug }}{{ $sSlug = . }}{{ else }}{{ with .File }}{{ $sSlug = .ContentBaseName }}{{ end }}{{ end }}
        {{ $sImg := "" }}
        {{ with .Params.cover }}{{ with .image }}{{ $sImg = . }}{{ end }}{{ end }}
        <article class="feature-card">
          <a href="{{ .RelPermalink }}" class="feature-img-box">
            {{ if $sImg }}
            <img src="{{ $sImg | relURL }}" alt="{{ .Title }}" />
            {{ else }}
            <span class="feature-img-fallback">{{ $sCat }}</span>
            {{ end }}
          </a>
          <div class="feature-card-body">
            <div>
              <div class="feature-meta">
                <span class="cat-badge cat-{{ $sCat | urlize }}"><span class="u-dot dot-{{ $sCat | urlize }}"></span>{{ $sCat }}</span>
                <span aria-hidden="true">&middot;</span>
                <time datetime="{{ .Date.Format "2006-01-02" }}">{{ .Date.Format "Jan 2, 2006" }}</time>
                <span aria-hidden="true">&middot;</span>
                <span>{{ .ReadingTime }} min read</span>
              </div>
              <h3 class="feature-title"><a href="{{ .RelPermalink }}">{{ .Title }}</a></h3>
              {{ with .Params.summary }}<p class="feature-summary">{{ . }}</p>{{ end }}
            </div>
            <div class="feature-foot">
              <a href="{{ .RelPermalink }}" class="feature-link cat-{{ $sCat | urlize }}">Read guide &rarr;</a>
              <button type="button" class="mini-action-btn tj-bookmark-btn" data-slug="{{ $sSlug }}"><span class="tj-bm-label">Save</span></button>
            </div>
          </div>
        </article>
        {{ end }}
      </div>
    </section>
    {{ end }}

    {{ if gt (len $dispatches) 0 }}
    <section class="dispatch-band" aria-label="More field guides">
      <div class="band-head band-head-ruled">
        <h2>Systems Hardening, Silicon &amp; Resilience</h2>
        <span>{{ len $dispatches }} guides</span>
      </div>
      <div class="dispatch-list">
        {{ range $dispatches }}
        {{ $dCat := "Engineering" }}
        {{ with .Params.categories }}{{ $dCat = index . 0 }}{{ end }}
        {{ $dSlug := "" }}
        {{ with .Params.slug }}{{ $dSlug = . }}{{ else }}{{ with .File }}{{ $dSlug = .ContentBaseName }}{{ end }}{{ end }}
        <article class="dispatch-row">
          <div class="dispatch-meta">
            <span class="u-dot dot-{{ $dCat | urlize }}"></span>
            <span class="cat-badge cat-{{ $dCat | urlize }}">{{ $dCat }}</span>
            <span aria-hidden="true">/</span>
            <time datetime="{{ .Date.Format "2006-01-02" }}">{{ .Date.Format "Jan 2, 2006" }}</time>
          </div>
          <div class="dispatch-copy">
            <h3><a href="{{ .RelPermalink }}">{{ .Title }}</a></h3>
            {{ with .Params.summary }}<p>{{ . }}</p>{{ end }}
          </div>
          <div class="dispatch-actions">
            <span class="dispatch-time">{{ .ReadingTime }} min</span>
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
      <div class="prose">
        {{ .Content }}
      </div>
    </article>
  {{ else }}
    <header class="section-header">
      <div class="section-kicker">{{ len $pages }} {{ if eq (len $pages) 1 }}Guide{{ else }}Guides{{ end }} &middot; techjournal</div>
      <h1 class="section-title">{{ .Title }}</h1>
      {{ with .Params.summary }}<p class="section-desc">{{ . }}</p>{{ end }}
    </header>

    {{ $secLead := index $pages 0 }}
    {{ $secCat := "Engineering" }}
    {{ with $secLead.Params.categories }}{{ $secCat = index . 0 }}{{ end }}
    {{ $secSlug := "" }}
    {{ with $secLead.Params.slug }}{{ $secSlug = . }}{{ else }}{{ with $secLead.File }}{{ $secSlug = .ContentBaseName }}{{ end }}{{ end }}
    {{ $secImg := "" }}
    {{ with $secLead.Params.cover }}{{ with .image }}{{ $secImg = . }}{{ end }}{{ end }}
    <section class="section-lead-split">
      <div class="lead-hero-copy">
        <div>
          <div class="lead-meta">
            <span class="cat-badge cat-{{ $secCat | urlize }}">{{ $secCat }}</span>
            <span aria-hidden="true">&middot;</span>
            <time datetime="{{ $secLead.Date.Format "2006-01-02" }}">{{ $secLead.Date.Format "Jan 2, 2006" }}</time>
            <span aria-hidden="true">&middot;</span>
            <span>{{ $secLead.ReadingTime }} min read</span>
          </div>
          <h2 class="section-lead-title"><a href="{{ $secLead.RelPermalink }}">{{ $secLead.Title }}</a></h2>
          {{ with $secLead.Params.summary }}<p class="lead-summary">{{ . }}</p>{{ end }}
        </div>
        <div style="margin-top:20px;display:flex;align-items:center;gap:10px;">
          <a href="{{ $secLead.RelPermalink }}" class="lead-cta">Read Guide &rarr;</a>
          {{ if $secSlug }}
          <button type="button" class="mini-action-btn tj-bookmark-btn" data-slug="{{ $secSlug }}"><span class="tj-bm-label">Save</span></button>
          {{ end }}
        </div>
      </div>
      <div class="lead-hero-media">
        {{ if $secImg }}
        <a href="{{ $secLead.RelPermalink }}" class="lead-img-frame">
          <img src="{{ $secImg | relURL }}" alt="{{ $secLead.Title }}" />
        </a>
        {{ else }}
        <a href="{{ $secLead.RelPermalink }}" class="lead-fallback-frame">
          <span class="cat-badge cat-{{ $secCat | urlize }}">Field Bench &middot; {{ $secCat }}</span>
          <strong>{{ $secLead.Title }}</strong>
        </a>
        {{ end }}
      </div>
    </section>

    {{ $secRest := after 1 $pages }}
    {{ if gt (len $secRest) 0 }}
    <div class="dispatch-list">
      {{ range $secRest }}
      {{ $dCat := "Engineering" }}
      {{ with .Params.categories }}{{ $dCat = index . 0 }}{{ end }}
      {{ $dSlug := "" }}
      {{ with .Params.slug }}{{ $dSlug = . }}{{ else }}{{ with .File }}{{ $dSlug = .ContentBaseName }}{{ end }}{{ end }}
      <article class="dispatch-row">
        <div class="dispatch-meta">
          <span class="u-dot dot-{{ $dCat | urlize }}"></span>
          <span class="cat-badge cat-{{ $dCat | urlize }}">{{ $dCat }}</span>
          <span aria-hidden="true">&middot;</span>
          <time datetime="{{ .Date.Format "2006-01-02" }}">{{ .Date.Format "Jan 2, 2006" }}</time>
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
<div id="kestrel-read-progress" aria-hidden="true"><div id="kestrel-read-bar"></div></div>
<article class="article-page">
  <div class="article-top-nav">
    <a href="{{ "/" | relURL }}" class="quiet-nav-link">&larr; All Guides</a>
    <div class="article-actions-row">
      <button type="button" class="mini-action-btn tj-bookmark-btn" data-slug="{{ $artSlug }}"><span class="tj-bm-label">Save</span></button>
      <button type="button" class="mini-action-btn" onclick="window.tjDownloadCurrentArticlePdf({{ $artSlug | jsonify }}, {{ .Title | jsonify }}, {{ $cat | jsonify }}, {{ .Date.Format "Jan 2, 2006" | jsonify }}, {{ .ReadingTime }}, {{ (.Params.summary | default "") | jsonify }})">Download PDF</button>
    </div>
  </div>

  <header class="article-header">
    <div class="article-meta">
      <span class="cat-badge cat-{{ $cat | urlize }}">{{ $cat }}</span>
      <span>&middot;</span>
      <time datetime="{{ .Date.Format "2006-01-02" }}">{{ .Date.Format "Jan 2, 2006" }}</time>
      <span>&middot;</span>
      <span>{{ .ReadingTime }} min read</span>
    </div>
    <h1>{{ .Title }}</h1>
    {{ with .Params.summary }}<p class="article-deck">{{ . }}</p>{{ end }}
    {{ with .Params.desk }}<p class="article-desk">techjournal &middot; {{ . }}</p>{{ end }}
  </header>

  {{ with .Params.cover }}
    {{ with .image }}
    <figure class="article-cover">
      <img src="{{ . | relURL }}" alt="{{ $.Params.cover.alt | default $.Title }}" />
      {{ with $.Params.cover.caption }}<figcaption>{{ . }}</figcaption>{{ end }}
    </figure>
    {{ end }}
  {{ end }}

  <div class="prose">
    {{ .Content }}
  </div>

  {{ with .Params.specs }}
  <section class="article-specs" aria-label="Measured profile">
    <div class="specs-head">
      <h2>Measured Reference Profile</h2>
      <span>{{ len . }} items</span>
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
        <button type="button" class="mini-action-btn" onclick="window.tjDownloadCurrentArticlePdf({{ $artSlug | jsonify }}, {{ .Title | jsonify }}, {{ $cat | jsonify }}, {{ .Date.Format "Jan 2, 2006" | jsonify }}, {{ .ReadingTime }}, {{ (.Params.summary | default "") | jsonify }})">Download PDF</button>
      </div>
    </div>
    {{ if or .NextInSection .PrevInSection }}
    <div class="article-pager">
      <div>
        {{ with .NextInSection }}
        <a href="{{ .RelPermalink }}" class="pager-link">
          <span class="pager-dir">&larr; Newer Guide</span>
          <strong>{{ .Title }}</strong>
        </a>
        {{ end }}
      </div>
      <div class="pager-right">
        {{ with .PrevInSection }}
        <a href="{{ .RelPermalink }}" class="pager-link">
          <span class="pager-dir">Older Guide &rarr;</span>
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
  {{- $items = $items | append (dict "slug" $slug "title" .Title "url" .RelPermalink "date" (.Date.Format "Jan 2, 2006") "category" $cat "readingTime" .ReadingTime "summary" (.Params.summary | default "") "tags" (.Params.tags | default slice)) -}}
{{- end -}}
{{- $items | jsonify -}}
`;

export const HUGO_SWISS_CSS = `:root {
  --bg: #ffffff;
  --surface: #f7f7f5;
  --surface-alt: #eeeeec;
  --ink: #181a20;
  --prose-ink: #2b2e36;
  --muted: #616572;
  --rule: rgba(24, 24, 29, 0.11);
  --rule-strong: rgba(24, 24, 29, 0.22);
  --accent: #d91e4e;
  --accent-contrast: #ffffff;
  --code-font: "JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace;
  --code-size: 13px;
  --link-light: #d91e4e;
  --link-dark: #df748e;
  --link-decoration: none;
  --font-display: "Manrope", "DM Sans", -apple-system, BlinkMacSystemFont, sans-serif;
  --font-sans: "DM Sans", -apple-system, BlinkMacSystemFont, sans-serif;
}

html.dark {
  --bg: #13151a;
  --surface: #191c23;
  --surface-alt: #1d212a;
  --ink: #c9d0dc;
  --prose-ink: #aab2c2;
  --muted: #778092;
  --rule: rgba(210, 218, 232, 0.09);
  --rule-strong: rgba(210, 218, 232, 0.2);
  --accent: #df748e;
  --accent-contrast: #13151a;
}

* { box-sizing: border-box; margin: 0; padding: 0; }

body {
  background-color: var(--bg);
  background-image: radial-gradient(rgba(24, 26, 32, 0.065) 1px, transparent 1px);
  background-size: 24px 24px;
  color: var(--ink);
  font-family: var(--font-sans);
  font-optical-sizing: auto;
  line-height: 1.64;
  letter-spacing: -0.005em;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
  text-rendering: optimizeLegibility;
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}
html.dark body {
  background-image: radial-gradient(rgba(201, 208, 220, 0.055) 1px, transparent 1px);
}

h1, h2, h3, .font-display {
  font-family: var(--font-display);
  text-wrap: balance;
}

.container {
  max-width: 1160px;
  width: 100%;
  margin: 0 auto;
  padding: 0 24px;
}

/* Header & Subnav Utility Bar */
.site-header {
  position: sticky;
  top: 0;
  z-index: 30;
  border-bottom: 1px solid var(--rule);
  background: rgba(255, 255, 255, 0.88);
  backdrop-filter: blur(18px);
}
html.dark .site-header {
  background: rgba(19, 21, 26, 0.88);
}

.header-grid {
  height: 64px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 24px;
}

.brand {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  text-decoration: none;
  flex-shrink: 0;
}
.brand-word {
  font-family: var(--font-display);
  font-weight: 800;
  font-size: 1.45rem;
  line-height: 1;
  text-transform: uppercase;
  letter-spacing: 0.055em;
  color: var(--ink);
}
.brand-slash {
  font-family: var(--font-display);
  font-weight: 800;
  font-size: 1.45rem;
  line-height: 1;
  color: var(--accent);
}
.brand:hover .brand-word { color: var(--accent); }

.site-nav {
  display: flex;
  align-items: center;
  gap: 20px;
  overflow-x: auto;
}
.site-nav a {
  position: relative;
  padding: 6px 0;
  font-size: 0.8125rem;
  font-weight: 600;
  letter-spacing: -0.01em;
  color: var(--muted);
  text-decoration: none;
  white-space: nowrap;
}
.site-nav a:hover, .site-nav a.is-active { color: var(--ink); }
.site-nav a.is-active::after {
  content: "";
  position: absolute;
  left: 0;
  right: 0;
  bottom: -1px;
  height: 2px;
  background: linear-gradient(90deg, #d91e4e, #4f46e5, #0e7490);
}
html.dark .site-nav a.is-active::after {
  background: linear-gradient(90deg, #df748e, #8e98e6, #54b4c7);
}

.header-actions {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
}
.bookmark-nav-btn {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 6px 11px;
  border-radius: 9px;
  border: 1px solid var(--rule);
  background: var(--surface);
  color: var(--ink);
  font-size: 0.75rem;
  font-weight: 500;
  text-decoration: none;
  white-space: nowrap;
}
.bookmark-nav-btn:hover, .bookmark-nav-btn.is-active {
  border-color: var(--accent);
  color: var(--accent);
}
.bookmark-count-pill {
  font-family: var(--code-font);
  font-size: 0.65rem;
  padding: 1px 5px;
  border-radius: 5px;
  background: var(--surface-alt);
  color: var(--ink);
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
  padding: 5px 10px;
  border-radius: 8px;
  border: 1px solid var(--rule);
  background: var(--surface);
  color: var(--muted);
  font-family: var(--font-sans);
  font-size: 0.72rem;
  font-weight: 500;
  cursor: pointer;
  white-space: nowrap;
}
.mini-action-btn:hover { border-color: var(--rule-strong); color: var(--ink); }
.mini-action-btn.is-saved {
  border-color: rgba(217, 30, 78, 0.45);
  color: var(--accent);
  background: rgba(217, 30, 78, 0.08);
}
.bookmarks-empty {
  border: 1px solid var(--rule);
  border-radius: 16px;
  background: var(--surface);
  padding: 40px 28px;
  max-width: 600px;
}
.bookmarks-empty h2 {
  font-size: 1.35rem;
  font-weight: 700;
  margin-bottom: 8px;
}
.bookmarks-empty p {
  font-size: 0.9rem;
  color: var(--prose-ink);
}

.header-actions {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
}
.bookmark-nav-btn {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 6px 11px;
  border-radius: 9px;
  border: 1px solid var(--rule);
  background: var(--surface);
  color: var(--ink);
  font-size: 0.75rem;
  font-weight: 500;
  text-decoration: none;
  white-space: nowrap;
}
.bookmark-nav-btn:hover, .bookmark-nav-btn.is-active {
  border-color: var(--accent);
  color: var(--accent);
}
.bookmark-count-pill {
  font-family: var(--code-font);
  font-size: 0.65rem;
  padding: 1px 5px;
  border-radius: 5px;
  background: var(--surface-alt);
  color: var(--ink);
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
  padding: 5px 10px;
  border-radius: 8px;
  border: 1px solid var(--rule);
  background: var(--surface);
  color: var(--muted);
  font-family: var(--font-sans);
  font-size: 0.72rem;
  font-weight: 500;
  cursor: pointer;
  white-space: nowrap;
}
.mini-action-btn:hover { border-color: var(--rule-strong); color: var(--ink); }
.mini-action-btn.is-saved {
  border-color: rgba(217, 30, 78, 0.45);
  color: var(--accent);
  background: rgba(217, 30, 78, 0.08);
}
.bookmarks-empty {
  border: 1px solid var(--rule);
  border-radius: 16px;
  background: var(--surface);
  padding: 40px 28px;
  max-width: 600px;
}
.bookmarks-empty h2 {
  font-size: 1.35rem;
  font-weight: 700;
  margin-bottom: 8px;
}
.bookmarks-empty p {
  font-size: 0.9rem;
  color: var(--prose-ink);
}

.search-trigger {
  display: inline-flex;
  align-items: center;
  gap: 9px;
  padding: 6px 11px;
  border-radius: 9px;
  border: 1px solid var(--rule);
  background: var(--surface);
  color: var(--ink);
  font-family: inherit;
  font-size: 0.75rem;
  font-weight: 500;
  cursor: pointer;
  white-space: nowrap;
}
.search-trigger:hover { border-color: #4f46e5; }
.search-trigger svg { color: var(--muted); }
.search-trigger kbd {
  font-family: var(--code-font);
  font-size: 0.65rem;
  color: var(--muted);
  padding: 1px 5px;
  border-radius: 5px;
  background: var(--surface-alt);
  border: 1px solid var(--rule);
}

.site-utility-bar {
  border-bottom: 1px solid var(--rule);
  background: var(--surface-alt);
}
.utility-grid {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding-top: 8px;
  padding-bottom: 8px;
}
.utility-topics {
  display: flex;
  align-items: center;
  gap: 4px;
  overflow-x: auto;
}
.utility-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 11px;
  border-radius: 8px;
  border: 1px solid transparent;
  font-size: 0.75rem;
  font-weight: 500;
  color: var(--muted);
  text-decoration: none;
  white-space: nowrap;
}
.utility-pill:hover { color: var(--ink); }
.utility-pill.is-active {
  background: var(--surface);
  color: var(--ink);
  border-color: var(--rule);
}

.utility-theme-btn {
  padding: 4px 11px;
  border-radius: 8px;
  border: 1px solid var(--rule);
  background: var(--surface);
  color: var(--ink);
  font-family: inherit;
  font-size: 0.75rem;
  font-weight: 500;
  cursor: pointer;
  white-space: nowrap;
  flex-shrink: 0;
}
.utility-theme-btn:hover { border-color: var(--rule-strong); }

/* Section Dots & Colors */
.u-dot {
  display: inline-block;
  width: 6px;
  height: 6px;
  border-radius: 999px;
  background: var(--accent);
  flex-shrink: 0;
}
.cat-badge {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-family: var(--code-font);
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: var(--accent);
}
.cat-ai-systems, .dot-ai-systems { color: #d91e4e; }
.dot-ai-systems { background: #d91e4e; }
.cat-engineering, .dot-engineering { color: #4f46e5; }
.dot-engineering { background: #4f46e5; }
.cat-linux, .dot-linux { color: #0d8a5f; }
.dot-linux { background: #0d8a5f; }
.cat-silicon, .dot-silicon { color: #c26a0a; }
.dot-silicon { background: #c26a0a; }
.cat-security, .dot-security { color: #0e7490; }
.dot-security { background: #0e7490; }
.cat-workflows, .dot-workflows { color: #b82973; }
.dot-workflows { background: #b82973; }

html.dark .cat-ai-systems { color: #df748e; }
html.dark .dot-ai-systems { background: #df748e; }
html.dark .cat-engineering { color: #8e98e6; }
html.dark .dot-engineering { background: #8e98e6; }
html.dark .cat-linux { color: #55b890; }
html.dark .dot-linux { background: #55b890; }
html.dark .cat-silicon { color: #d9a24b; }
html.dark .dot-silicon { background: #d9a24b; }
html.dark .cat-security { color: #54b4c7; }
html.dark .dot-security { background: #54b4c7; }
html.dark .cat-workflows { color: #d478a8; }
html.dark .dot-workflows { background: #d478a8; }

.main-content {
  flex: 1;
  padding-top: 40px;
  padding-bottom: 64px;
}

/* Tier 1: Futuristic Verge-Style Lead Story Card */
.lead-hero-card {
  position: relative;
  overflow: hidden;
  border: 1px solid var(--rule);
  border-radius: 18px;
  background: var(--surface);
  padding: 36px;
  margin-bottom: 52px;
}
html.dark .lead-hero-card {
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.06);
}
.lead-top-beam {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 2px;
  background: linear-gradient(90deg, #d91e4e 0%, #4f46e5 55%, #0e7490 100%);
}
html.dark .lead-top-beam {
  background: linear-gradient(90deg, #df748e 0%, #8e98e6 55%, #54b4c7 100%);
}

.lead-hero-grid {
  display: grid;
  grid-template-columns: repeat(12, minmax(0, 1fr));
  gap: 36px;
  align-items: stretch;
}
.lead-hero-copy {
  grid-column: span 6;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
}
.lead-hero-media {
  position: relative;
  grid-column: span 6;
}
.corner-tick {
  position: absolute;
  width: 11px;
  height: 11px;
  z-index: 2;
  pointer-events: none;
}
.corner-tl {
  top: -5px;
  left: -5px;
  border-top: 2px solid rgba(217, 30, 78, 0.6);
  border-left: 2px solid rgba(217, 30, 78, 0.6);
}
.corner-br {
  bottom: -5px;
  right: -5px;
  border-bottom: 2px solid rgba(79, 70, 229, 0.6);
  border-right: 2px solid rgba(79, 70, 229, 0.6);
}
html.dark .corner-tl { border-color: rgba(223, 116, 142, 0.6); }
html.dark .corner-br { border-color: rgba(142, 152, 230, 0.6); }

.lead-meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  font-size: 0.75rem;
  color: var(--muted);
  margin-bottom: 18px;
  font-variant-numeric: tabular-nums;
}

.lead-title {
  font-size: clamp(1.85rem, 3.4vw, 2.55rem);
  font-weight: 700;
  line-height: 1.07;
  letter-spacing: -0.022em;
  margin-bottom: 18px;
}
.lead-title a { color: var(--ink); text-decoration: none; }
.lead-title a:hover { color: var(--accent); }

.lead-summary {
  font-size: 1.025rem;
  line-height: 1.64;
  color: var(--prose-ink);
  margin-bottom: 24px;
}

.lead-bottom {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding-top: 18px;
  border-top: 1px solid var(--rule);
}

.lead-cta {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 10px 18px;
  border-radius: 11px;
  background: var(--ink);
  color: var(--bg);
  font-size: 0.75rem;
  font-weight: 600;
  text-decoration: none;
  white-space: nowrap;
  transition: background-color 0.15s ease;
}
.lead-cta:hover { background: var(--accent); color: var(--accent-contrast); }
html.dark .lead-cta {
  background: #232734;
  color: #e2e8f2;
  border: 1px solid rgba(142, 152, 230, 0.35);
}
html.dark .lead-cta:hover {
  border-color: var(--accent);
  color: var(--accent);
}

.lead-tags {
  font-family: var(--code-font);
  font-size: 0.72rem;
  color: var(--muted);
}

.lead-img-frame {
  display: block;
  width: 100%;
  height: 100%;
  min-height: 300px;
  border-radius: 14px;
  overflow: hidden;
  border: 1px solid var(--rule);
  background: var(--surface-alt);
}
.lead-img-frame img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
  transition: transform 0.3s ease;
}
.lead-img-frame:hover img { transform: scale(1.02); }

.lead-fallback-frame {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  height: 100%;
  min-height: 260px;
  padding: 28px;
  border-radius: 14px;
  border: 1px solid var(--rule);
  background: var(--surface-alt);
  text-decoration: none;
  color: var(--ink);
}
.lead-fallback-frame strong {
  font-family: var(--font-display);
  font-size: 1.35rem;
  line-height: 1.25;
}

/* Tier 2: Featured 2-Column Hardware Grid */
.featured-band {
  padding-bottom: 52px;
  border-bottom: 1px solid var(--rule);
  margin-bottom: 52px;
}
.band-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 24px;
}
.band-head-ruled {
  padding-bottom: 14px;
  border-bottom: 1px solid var(--rule);
  margin-bottom: 0;
}
.band-head h2 {
  font-size: 1.5rem;
  font-weight: 700;
  letter-spacing: -0.025em;
  color: var(--ink);
}
.band-head span {
  font-family: var(--code-font);
  font-size: 0.72rem;
  color: var(--muted);
  text-transform: uppercase;
  letter-spacing: 0.04em;
}

.featured-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 28px;
}

.feature-card {
  display: flex;
  flex-direction: column;
  border-radius: 16px;
  overflow: hidden;
  border: 1px solid var(--rule);
  background: var(--surface);
  transition: transform 0.2s ease, border-color 0.2s ease;
}
.feature-card:hover {
  transform: translateY(-2px);
  border-color: var(--rule-strong);
}

.feature-img-box {
  display: flex;
  align-items: center;
  justify-content: center;
  aspect-ratio: 4 / 3;
  width: 100%;
  overflow: hidden;
  border-bottom: 1px solid var(--rule);
  background: var(--surface-alt);
  text-decoration: none;
}
.feature-img-box img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}
.feature-img-fallback {
  font-family: var(--code-font);
  font-size: 0.8rem;
  color: var(--muted);
}

.feature-card-body {
  padding: 24px;
  flex: 1;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
}
.feature-meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 7px;
  font-size: 0.72rem;
  color: var(--muted);
  margin-bottom: 10px;
}
.feature-title {
  font-size: 1.325rem;
  font-weight: 700;
  line-height: 1.2;
  letter-spacing: -0.022em;
  margin-bottom: 10px;
}
.feature-title a { color: var(--ink); text-decoration: none; }
.feature-title a:hover { color: var(--accent); }
.feature-summary {
  font-size: 0.875rem;
  line-height: 1.62;
  color: var(--prose-ink);
  margin-bottom: 20px;
}
.feature-foot {
  padding-top: 14px;
  border-top: 1px solid var(--rule);
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 0.75rem;
  color: var(--muted);
}
.feature-link { font-weight: 600; text-decoration: none; }
.feature-link:hover { text-decoration: underline; text-underline-offset: 4px; }

/* Tier 3: Dispatches List & Section Pages */
.dispatch-list { display: flex; flex-direction: column; }
.dispatch-row {
  display: grid;
  grid-template-columns: 230px 1fr 110px;
  gap: 24px;
  padding: 22px 0;
  border-bottom: 1px solid var(--rule);
  align-items: center;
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
  font-size: 1.15rem;
  font-weight: 700;
  line-height: 1.24;
  letter-spacing: -0.02em;
  margin-bottom: 5px;
}
.dispatch-copy h3 a { color: var(--ink); text-decoration: none; }
.dispatch-copy h3 a:hover { color: var(--accent); }
.dispatch-copy p { font-size: 0.875rem; line-height: 1.58; color: var(--prose-ink); }
.dispatch-time {
  text-align: right;
  font-family: var(--code-font);
  font-size: 0.72rem;
  color: var(--muted);
  font-variant-numeric: tabular-nums;
}

.section-header {
  padding-bottom: 28px;
  border-bottom: 1px solid var(--rule);
  margin-bottom: 36px;
}
.section-kicker {
  font-family: var(--code-font);
  font-size: 0.72rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: var(--accent);
  margin-bottom: 8px;
}
.section-title {
  font-size: clamp(2rem, 4.2vw, 3rem);
  font-weight: 700;
  line-height: 1.06;
  letter-spacing: -0.03em;
  margin-bottom: 10px;
}
.section-desc { font-size: 1rem; color: var(--prose-ink); max-width: 62ch; }
.section-lead-split {
  display: grid;
  grid-template-columns: repeat(12, minmax(0, 1fr));
  gap: 32px;
  padding-bottom: 36px;
  border-bottom: 1px solid var(--rule);
  margin-bottom: 12px;
}
.section-lead-title {
  font-size: clamp(1.5rem, 2.8vw, 2rem);
  font-weight: 700;
  line-height: 1.14;
  letter-spacing: -0.025em;
  margin-bottom: 14px;
}
.section-lead-title a { color: var(--ink); text-decoration: none; }
.section-lead-title a:hover { color: var(--accent); }

/* Single Story & Reading Pages (About / Privacy / Terms) */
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
  max-width: 580px;
  margin: 0 auto;
}
.article-top-nav {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 32px;
}
.quiet-nav-link {
  font-size: 0.75rem;
  font-weight: 500;
  color: var(--muted);
  text-decoration: none;
}
.quiet-nav-link:hover { color: var(--ink); }

.article-header {
  padding-bottom: 28px;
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
  font-size: clamp(1.85rem, 3.4vw, 2.25rem);
  font-weight: 800;
  line-height: 1.1;
  letter-spacing: -0.028em;
  margin-bottom: 14px;
}
.article-deck { font-family: var(--font-sans); font-size: 1.03rem; font-weight: 430; line-height: 1.58; color: var(--prose-ink); }
.article-desk { margin-top: 14px; font-family: var(--code-font); font-size: 0.75rem; color: var(--muted); }

.article-cover { margin: 0 0 36px; }
.article-cover img {
  width: 100%;
  aspect-ratio: 16 / 9;
  object-fit: cover;
  border-radius: 14px;
  border: 1px solid var(--rule);
  display: block;
}
.article-cover figcaption { margin-top: 10px; font-size: 0.75rem; color: var(--muted); }

.prose {
  font-family: var(--font-sans);
  font-size: 1rem;
  font-weight: 430;
  line-height: 1.68;
  letter-spacing: -0.004em;
  color: #22252c;
}
html.dark .prose {
  font-weight: 450;
  letter-spacing: 0.004em;
  color: #b4bccb;
}
.prose h2 {
  font-family: var(--font-display);
  font-size: 1.375rem;
  font-weight: 700;
  line-height: 1.2;
  letter-spacing: -0.022em;
  color: var(--ink);
  margin-top: 38px;
  margin-bottom: 16px;
  padding-bottom: 10px;
  border-bottom: 1px solid var(--rule);
}
.prose h3 {
  font-family: var(--font-display);
  font-size: 1.09375rem;
  font-weight: 700;
  line-height: 1.3;
  letter-spacing: -0.016em;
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
  border-radius: 14px;
  padding: 18px;
  overflow-x: auto;
  margin: 24px 0;
}
.prose code {
  font-family: var(--code-font);
  font-size: 0.86em;
  background: var(--surface-alt);
  color: var(--ink);
  padding: 2px 6px;
  border-radius: 5px;
}
.prose pre code { background: none; padding: 0; font-size: inherit; }

.prose table {
  font-family: var(--font-sans);
  width: 100%;
  border-collapse: collapse;
  margin: 24px 0;
  font-size: 0.875rem;
  border: 1px solid var(--rule);
}
.prose th, .prose td {
  border-bottom: 1px solid var(--rule);
  padding: 11px 14px;
  text-align: left;
}
.prose th { background: var(--surface-alt); color: var(--ink); font-weight: 600; }
.prose td { background: var(--surface); color: var(--prose-ink); }

.callout {
  font-family: var(--font-sans);
  border: 1px solid var(--rule);
  background: var(--surface);
  border-radius: 14px;
  padding: 18px 20px;
  margin: 24px 0;
}
.callout-tip { border-color: rgba(13, 138, 95, 0.28); }
.callout-warn { border-color: rgba(194, 106, 10, 0.35); }
.callout-title {
  font-family: var(--code-font);
  font-size: 0.75rem;
  font-weight: 600;
  margin-bottom: 6px;
  color: var(--accent);
}
.callout-tip .callout-title { color: #0d8a5f; }
html.dark .callout-tip .callout-title { color: #55b890; }

.benchmark-card {
  font-family: var(--font-sans);
  border: 1px solid var(--rule);
  background: var(--surface);
  border-radius: 16px;
  padding: 22px;
  margin: 28px 0;
}
.benchmark-header {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  gap: 12px;
  padding-bottom: 12px;
  border-bottom: 1px solid var(--rule);
  margin-bottom: 16px;
}
.benchmark-kicker { font-family: var(--code-font); font-size: 0.72rem; color: var(--muted); }
.benchmark-title { font-family: var(--font-display); font-size: 1rem; font-weight: 700; color: var(--ink); }
.benchmark-rows { display: flex; flex-direction: column; gap: 14px; }
.benchmark-row-top { display: flex; justify-content: space-between; font-size: 0.85rem; font-weight: 500; color: var(--ink); }
.benchmark-val { font-family: var(--code-font); color: #0d8a5f; font-weight: 600; }
html.dark .benchmark-val { color: #55b890; }
.benchmark-note { font-family: var(--code-font); font-size: 0.72rem; color: var(--muted); margin-top: 4px; }

.bench-bar-track {
  width: 100%;
  height: 7px;
  border-radius: 999px;
  background: var(--surface-alt);
  border: 1px solid var(--rule);
  overflow: hidden;
  margin-top: 6px;
}
.bench-bar-fill {
  height: 100%;
  border-radius: 999px;
  background: linear-gradient(90deg, #0d8a5f, #0e7490);
}
html.dark .bench-bar-fill { background: linear-gradient(90deg, #55b890, #54b4c7); }

.article-specs {
  margin-top: 44px;
  border-radius: 16px;
  border: 1px solid var(--rule);
  background: var(--surface);
  overflow: hidden;
}
.specs-head {
  padding: 12px 18px;
  border-bottom: 1px solid var(--rule);
  background: var(--surface-alt);
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.specs-head h2 {
  font-family: var(--code-font);
  font-size: 0.7rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: var(--muted);
}
.specs-head span {
  font-family: var(--code-font);
  font-size: 0.7rem;
  color: var(--muted);
}
.specs-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 1px;
  background: var(--rule);
}
.specs-cell {
  padding: 14px 18px;
  background: var(--surface);
}
.specs-grid dt {
  font-family: var(--code-font);
  font-size: 0.68rem;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: var(--muted);
  margin-bottom: 2px;
}
.specs-grid dd {
  font-size: 0.875rem;
  font-weight: 500;
  color: var(--ink);
  font-variant-numeric: tabular-nums;
}

.article-footer {
  margin-top: 52px;
  padding-top: 28px;
  border-top: 1px solid var(--rule);
}
.article-footer-meta { font-size: 0.75rem; color: var(--muted); display: flex; flex-wrap: wrap; gap: 8px; }
.article-footer-meta strong { color: var(--ink); }
.article-pager {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 20px;
  margin-top: 24px;
  padding-top: 22px;
  border-top: 1px solid var(--rule);
}
.pager-right { text-align: right; }
.pager-link { display: inline-flex; flex-direction: column; gap: 4px; text-decoration: none; color: var(--ink); }
.pager-dir { font-size: 0.72rem; color: var(--muted); }
.pager-link strong { font-family: var(--font-display); font-size: 0.92rem; font-weight: 700; }
.pager-link:hover strong { color: var(--accent); }

/* Search Modal */
.search-backdrop {
  position: fixed;
  inset: 0;
  z-index: 60;
  background: rgba(12, 14, 18, 0.56);
  backdrop-filter: blur(4px);
  display: flex;
  align-items: flex-start;
  justify-content: center;
  padding: 72px 16px 24px;
}
.search-backdrop[hidden] { display: none; }
.search-dialog {
  width: 100%;
  max-width: 640px;
  border-radius: 16px;
  border: 1px solid var(--rule-strong);
  background: var(--surface);
  overflow: hidden;
  box-shadow: 0 24px 60px rgba(0, 0, 0, 0.28);
}
.search-head {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px 16px;
  border-bottom: 1px solid var(--rule);
  color: var(--muted);
}
.search-head input {
  flex: 1;
  background: transparent;
  border: 0;
  color: var(--ink);
  font-family: inherit;
  font-size: 0.875rem;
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
  padding: 14px 18px;
  border-bottom: 1px solid var(--rule);
  text-decoration: none;
}
.search-item:hover { background: var(--surface-alt); }
.search-item-meta { display: flex; gap: 7px; font-size: 0.7rem; color: var(--muted); margin-bottom: 3px; }
.search-item-title { font-family: var(--font-display); font-weight: 700; font-size: 0.95rem; color: var(--ink); }
.search-item-sum { font-size: 0.78rem; color: var(--prose-ink); margin-top: 2px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.search-empty { padding: 40px 20px; text-align: center; font-size: 0.875rem; color: var(--muted); }
.search-foot {
  display: flex;
  justify-content: space-between;
  padding: 9px 16px;
  background: var(--surface-alt);
  font-family: var(--code-font);
  font-size: 0.68rem;
  color: var(--muted);
}

/* Footer */
.site-footer {
  border-top: 1px solid var(--rule);
  background: var(--surface-alt);
  padding: 28px 0;
  font-size: 0.75rem;
  color: var(--muted);
}
.footer-grid { display: flex; justify-content: space-between; align-items: center; gap: 16px; flex-wrap: wrap; }
.footer-brand-line { display: inline-flex; align-items: center; gap: 8px; }
.footer-logo { font-family: var(--font-display); font-size: 0.875rem; font-weight: 800; text-transform: uppercase; letter-spacing: 0.06em; color: var(--ink); }
.footer-slash { color: var(--accent); font-size: 0.875rem; font-weight: 800; }
.footer-actions { display: flex; align-items: center; flex-wrap: wrap; gap: 16px; }
.footer-actions a { color: var(--muted); text-decoration: none; }
.footer-actions a:hover { color: var(--ink); }

.prose blockquote {
  margin: 26px 0;
  padding: 20px 8px;
  border-top: 1px solid var(--rule);
  border-bottom: 1px solid var(--rule);
  font-family: var(--font-display);
  font-size: 1.2rem;
  font-weight: 600;
  letter-spacing: -0.02em;
  line-height: 1.38;
  color: var(--ink);
}
.prose ul, .prose ol { margin: 16px 0 20px 24px; }
.prose li { margin-bottom: 6px; }
.prose img { max-width: 100%; border-radius: 12px; border: 1px solid var(--rule); margin: 20px 0; }
.prose hr { border: 0; border-top: 1px solid var(--rule); margin: 28px 0; }

/* Embedded Graphical Markdown Studio (/write/) */
.hero-kicker {
  font-family: var(--code-font);
  font-size: 0.72rem;
  font-weight: 600;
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
  border: 1px solid var(--accent);
  border-radius: 10px;
  padding: 8px 16px;
  font-size: 0.75rem;
  font-weight: 600;
  cursor: pointer;
  white-space: nowrap;
}
.btn-primary:hover { filter: brightness(0.92); }
.btn-secondary {
  background: var(--surface);
  color: var(--ink);
  border: 1px solid var(--rule);
  border-radius: 10px;
  padding: 8px 14px;
  font-size: 0.75rem;
  font-weight: 500;
  cursor: pointer;
  white-space: nowrap;
}
.btn-secondary:hover { border-color: var(--ink); }
.btn-danger {
  background: transparent;
  color: #b91c1c;
  border: 1px solid rgba(185, 28, 28, 0.3);
  border-radius: 10px;
  padding: 8px 12px;
  font-size: 0.75rem;
  font-weight: 500;
  cursor: pointer;
  white-space: nowrap;
}
html.dark .btn-danger { color: #e07a7a; border-color: rgba(224, 122, 122, 0.3); }

.writer-status-bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 12px;
  padding: 12px 16px;
  border: 1px solid var(--rule);
  border-radius: 12px;
  background: var(--surface);
  font-size: 0.75rem;
  color: var(--muted);
}
.writer-status-bar strong, .writer-status-bar code { color: var(--ink); }
.writer-status-bar.ok { border-color: rgba(13, 138, 95, 0.35); }
.writer-status-bar.warn { border-color: rgba(194, 106, 10, 0.45); color: #c26a0a; }
html.dark .writer-status-bar.warn { color: #d9a24b; }

.writer-library {
  border: 1px solid var(--rule);
  border-radius: 14px;
  background: var(--surface);
  padding: 18px;
}
.library-top { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 12px; margin-bottom: 14px; }
.library-tabs { display: inline-flex; gap: 4px; padding: 3px; border-radius: 10px; border: 1px solid var(--rule); background: var(--bg); }
.library-tab { background: transparent; border: 0; border-radius: 7px; padding: 5px 12px; font-size: 0.75rem; font-weight: 500; color: var(--muted); cursor: pointer; }
.library-tab.active { background: var(--surface); color: var(--ink); font-weight: 600; }
.library-search { border: 1px solid var(--rule); background: var(--bg); color: var(--ink); border-radius: 9px; padding: 6px 12px; font-size: 0.8125rem; min-width: 220px; }
.library-list { display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: 10px; max-height: 300px; overflow-y: auto; }
.library-item { display: flex; flex-direction: column; justify-content: space-between; gap: 8px; padding: 12px 14px; border: 1px solid var(--rule); border-radius: 10px; background: var(--bg); text-align: left; }
.library-item.active { border-color: var(--accent); }
.library-item-meta { font-family: var(--code-font); font-size: 0.7rem; color: var(--muted); display: flex; gap: 6px; flex-wrap: wrap; }
.library-item-title { font-size: 0.875rem; font-weight: 600; color: var(--ink); line-height: 1.35; }
.library-item-actions { display: flex; gap: 10px; align-items: center; margin-top: 4px; }
.library-link-btn { background: none; border: 0; padding: 0; font-size: 0.75rem; font-weight: 500; color: var(--accent); cursor: pointer; text-decoration: none; }
.library-link-btn.danger { color: #b91c1c; }
html.dark .library-link-btn.danger { color: #e07a7a; }

.writer-meta-card { border: 1px solid var(--rule); border-radius: 14px; background: var(--surface); padding: 18px 20px; }
.writer-meta-grid { display: grid; grid-template-columns: repeat(12, minmax(0, 1fr)); gap: 14px; }
.field-8 { grid-column: span 8; }
.field-6 { grid-column: span 6; }
.field-4 { grid-column: span 4; }
.field-12 { grid-column: span 12; }
.field label { display: block; font-size: 0.72rem; font-weight: 500; color: var(--muted); margin-bottom: 5px; }
.field input, .field select {
  width: 100%;
  border: 1px solid var(--rule);
  border-radius: 10px;
  background: var(--bg);
  color: var(--ink);
  padding: 8px 12px;
  font-size: 0.875rem;
  font-family: inherit;
}
.details-toggle { margin-top: 12px; background: none; border: 0; padding: 0; font-size: 0.75rem; font-weight: 500; color: var(--accent); cursor: pointer; }
.specs-builder { grid-column: span 12; padding-top: 12px; border-top: 1px solid var(--rule); display: flex; flex-direction: column; gap: 8px; }
.spec-row-edit { display: grid; grid-template-columns: 1fr 1.6fr auto; gap: 8px; }
.spec-row-edit input { border: 1px solid var(--rule); border-radius: 8px; background: var(--bg); color: var(--ink); padding: 6px 10px; font-size: 0.8125rem; }

.writer-toolbar-bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;
  padding: 8px 12px;
  border: 1px solid var(--rule);
  border-radius: 12px;
  background: var(--surface);
  position: relative;
}
.toolbar-group { display: flex; flex-wrap: wrap; gap: 4px; align-items: center; }
.toolbar-sep { width: 1px; height: 18px; background: var(--rule); margin: 0 4px; }
.fmt-btn { border: 1px solid transparent; background: transparent; color: var(--ink); border-radius: 8px; padding: 5px 9px; font-size: 0.75rem; font-weight: 500; cursor: pointer; white-space: nowrap; }
.fmt-btn:hover { background: var(--bg); border-color: var(--rule); }
.fmt-btn.accent { color: var(--accent); }
.writer-popover { border: 1px solid var(--rule); border-radius: 12px; background: var(--surface); padding: 16px; display: flex; flex-direction: column; gap: 12px; }
.popover-row { display: grid; grid-template-columns: repeat(auto-fit, minmax(160px, 1fr)); gap: 10px; }
.popover-row input, .popover-row select { border: 1px solid var(--rule); border-radius: 8px; background: var(--bg); color: var(--ink); padding: 7px 10px; font-size: 0.8125rem; }

.writer-workspace { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; align-items: stretch; }
.writer-workspace.mode-write, .writer-workspace.mode-preview, .writer-workspace.mode-toml { grid-template-columns: minmax(0, 580px); justify-content: center; }
.writer-textarea {
  width: 100%;
  min-height: 540px;
  border: 1px solid var(--rule);
  border-radius: 14px;
  background: var(--surface);
  color: var(--ink);
  font-family: var(--code-font);
  font-size: var(--code-size);
  line-height: 1.72;
  padding: 20px;
  resize: vertical;
}
.writer-textarea:focus { outline: 2px solid var(--accent); outline-offset: -1px; }
.writer-textarea.drag-over { border-color: var(--accent); box-shadow: 0 0 0 3px rgba(217, 30, 78, 0.2); }
.writer-preview { border: 1px solid var(--rule); border-radius: 14px; padding: 28px; min-height: 540px; max-height: 760px; overflow-y: auto; background: var(--surface); }
.preview-cover { width: 100%; aspect-ratio: 16 / 9; object-fit: cover; border-radius: 10px; margin-bottom: 24px; border: 1px solid var(--rule); }

@media (max-width: 900px) {
  .lead-hero-card { padding: 22px; }
  .lead-hero-copy, .lead-hero-media { grid-column: span 12; }
  .featured-grid { grid-template-columns: 1fr; }
  .dispatch-row { grid-template-columns: 1fr; gap: 8px; }
  .dispatch-time { text-align: left; }
  .writer-workspace { grid-template-columns: 1fr; }
  .field-8, .field-6, .field-4 { grid-column: span 12; }
  .specs-grid, .article-pager { grid-template-columns: 1fr; }
  .pager-right { text-align: left; }
  .spec-row-edit { grid-template-columns: 1fr; }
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
summary = "techjournal is an independent systems and engineering publication focused on practical problem-solving in the AI age."
+++

**techjournal** is an independent engineering and systems publication dedicated to reproducible benchmarks, practical architecture, and empirical field testing.

techjournal focuses squarely on solving hard practical problems people face in the AI age: verifying generated code cleanly, running open models privately without cloud lock-in, sandboxing autonomous tools, hardening rapid prototypes under real users, understanding real silicon constraints, and defending identity against synthetic threats.

## Editorial Principles

- **Empirical Verification Over Summaries:** Every guide pairs architectural analysis with reproducible commands, measured benchmarks, or explicit failure checklists rather than rewritten press notes.
- **Useful Alongside AI:** Instead of publishing shallow trivia an assistant can answer in three seconds, we investigate trade-offs, hardware physics, edge-case hardening, and operational debugging craft.
- **Built for Offline Reading:** Every guide can be bookmarked into your private reading list or saved cleanly as a formatted PDF for offline reference.

## Coverage Desks

- **AI Systems:** Local 32B quantization, KV-cache memory planning, production rate-limit hardening, and hybrid privacy routing.
- **Engineering:** Property testing, diff mutation gates, production observability, flamegraphs, and root-cause debugging.
- **Linux:** Kernel user namespaces, \`bubblewrap\` workstation sandboxes, cgroups v2 limits, and safe agent execution.
- **Silicon, Security & Workflows:** Unified memory bandwidth vs TOPS physics, phishing-resistant FIDO2 hardware keys, and durable SQLite FTS5 local-first vaults.

## Communication

- **General Communication:** [info@techjournal.com](mailto:info@techjournal.com)
- **Editorial Desk:** [editorial@techjournal.dev](mailto:editorial@techjournal.dev)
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

- **Theme preference** (pure white light mode or soft-contrast dark slate mode).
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
        <input id="w-slug" type="text" placeholder="post-url-slug" style="font-family: 'JetBrains Mono', monospace;" />
      </div>
      <div class="field field-4">
        <label for="w-tags">Tags (comma-separated)</label>
        <input id="w-tags" type="text" value="engineering, reliability" style="font-family: 'JetBrains Mono', monospace;" />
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
      <span id="w-stats" style="font-family:'JetBrains Mono',monospace; font-size:0.72rem; color:var(--muted); margin-right:6px;">0 words</span>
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

  function formatInline(rawText) {
    var out = escapeHtml(rawText);
    out = out.replace(/!\\[([^\\]]*)\\]\\(([^)]+)\\)/g, function (_, alt, url) {
      return '<img src="' + url + '" alt="' + alt + '" />';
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
        var header = langInfo ? '<div style="font-family:JetBrains Mono,monospace;font-size:0.7rem;color:var(--muted);margin-bottom:8px;">' + escapeHtml(langInfo) + '</div>' : '';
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

    var coverHtml = coverEl.value.trim() ? '<img src="' + escapeHtml(coverEl.value.trim()) + '" alt="" class="preview-cover" />' : '';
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
      coverPreviewEl.src = val;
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

  async function saveImageAsset(file) {
    var safeName = (slugify(slugEl.value || titleEl.value || 'post') + '-' + Date.now() + '-' + file.name.replace(/[^a-zA-Z0-9._-]/g, '')).toLowerCase();
    if (writerOnline) {
      return new Promise(function (resolve, reject) {
        var reader = new FileReader();
        reader.onload = function () {
          fetch(WRITER_API + '/api/upload', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ filename: safeName, dataUrl: reader.result })
          })
            .then(function (r) { return r.json(); })
            .then(function (res) {
              if (res && res.ok) resolve(res.url);
              else reject(new Error((res && res.error) || 'Upload failed'));
            })
            .catch(reject);
        };
        reader.readAsDataURL(file);
      });
    }
    if (linkedDirHandle) {
      var staticDir = await linkedDirHandle.getDirectoryHandle('static', { create: true });
      var imgDir = await staticDir.getDirectoryHandle('images', { create: true });
      var fileHandle = await imgDir.getFileHandle(safeName, { create: true });
      var writable = await fileHandle.createWritable();
      await writable.write(file);
      await writable.close();
      return '/images/' + safeName;
    }
    return new Promise(function (resolve) {
      var reader = new FileReader();
      reader.onload = function () { resolve(reader.result); };
      reader.readAsDataURL(file);
    });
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
      '<div style="font-size:0.75rem;font-weight:600;">Insert Image (Upload to Hugo static/images or paste URL)</div>' +
      '<div class="popover-row">' +
        '<input id="pop-img-url" type="text" placeholder="/images/photo.jpg or https://..." />' +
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
          '<option value="blue"' + (colorVal === 'blue' ? ' selected' : '') + '>Signal Crimson Links</option>' +
          '<option value="emerald"' + (colorVal === 'emerald' ? ' selected' : '') + '>Terminal Green Links</option>' +
          '<option value="indigo"' + (colorVal === 'indigo' ? ' selected' : '') + '>Silicon Indigo Links</option>' +
          '<option value="amber"' + (colorVal === 'amber' ? ' selected' : '') + '>Copper Amber Links</option>' +
          '<option value="rose"' + (colorVal === 'rose' ? ' selected' : '') + '>Cobalt Blue Links</option>' +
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
          blue: ['#d91e4e', '#df748e'],
          emerald: ['#0d8a5f', '#55b890'],
          indigo: ['#4f46e5', '#8e98e6'],
          amber: ['#c26a0a', '#d9a24b'],
          rose: ['#0f62fe', '#6fa3e8']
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
const IMAGES_DIR = path.resolve(process.cwd(), 'static', 'images');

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

  if (req.method === 'POST' && reqUrl === '/api/upload') {
    try {
      const parsed = await readJsonBody(req, 8 * 1024 * 1024);
      const rawName = path.basename(String(parsed.filename || 'image.png')).toLowerCase().replace(/[^a-z0-9._-]/g, '-');
      const dataUrl = String(parsed.dataUrl || '');
      const m = dataUrl.match(/^data:image\\/(png|jpeg|jpg|webp|gif);base64,([A-Za-z0-9+/=]+)$/);
      if (!m) return sendJson(res, 400, { ok: false, error: 'Unsupported image encoding' });
      const targetPath = path.resolve(IMAGES_DIR, rawName);
      if (!targetPath.startsWith(IMAGES_DIR + path.sep)) {
        return sendJson(res, 400, { ok: false, error: 'Invalid filename' });
      }
      fs.writeFileSync(targetPath, Buffer.from(m[2], 'base64'));
      return sendJson(res, 200, { ok: true, url: \`/images/\${rawName}\` });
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
  <defs>
    <linearGradient id="tj-beam" x1="8" y1="0" x2="56" y2="0" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#D91E4E" />
      <stop offset="52%" stop-color="#4F46E5" />
      <stop offset="100%" stop-color="#0E7490" />
    </linearGradient>
    <linearGradient id="tj-slash" x1="34" y1="20" x2="50" y2="48" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#DF748E" />
      <stop offset="55%" stop-color="#8E98E6" />
      <stop offset="100%" stop-color="#54B4C7" />
    </linearGradient>
  </defs>
  <rect x="2" y="2" width="60" height="60" rx="14" fill="#13151A" stroke="#2D3342" stroke-width="2" />
  <rect x="10" y="9" width="44" height="3" rx="1.5" fill="url(#tj-beam)" />
  <path d="M14 21H35V26.5H27.4V46H21.6V26.5H14V21Z" fill="#F4F6FA" />
  <path d="M45.5 21H51L39.8 46H34.3L45.5 21Z" fill="url(#tj-slash)" />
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
    .replace('--link-light: #d91e4e;', `--link-light: ${colorOpt.light};`)
    .replace('--link-dark: #df748e;', `--link-dark: ${colorOpt.dark};`)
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
    { path: 'techjournal-hugo/layouts/_default/index.json', content: HUGO_INDEX_JSON },
    { path: 'techjournal-hugo/layouts/write/list.html', content: HUGO_WRITE_HTML },
    { path: 'techjournal-hugo/layouts/partials/header.html', content: HUGO_HEADER_HTML },
    { path: 'techjournal-hugo/layouts/partials/footer.html', content: HUGO_FOOTER_HTML },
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
    { path: 'techjournal-hugo/content/write/_index.md', content: HUGO_WRITE_MD },
    ...posts.map((post) => ({
      path: `techjournal-hugo/content/posts/${post.slug}.md`,
      content: generateHugoBundleMarkdown(post),
    })),
  ];

  return buildZipBlob(entries);
}
