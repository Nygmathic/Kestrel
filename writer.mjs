import http from 'node:http';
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
  const yamlMatch = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (yamlMatch) {
    const fm = yamlMatch[1];
    const body = (yamlMatch[2] || '').replace(/^\r?\n+/, '');
    const unq = (v) => {
      const s = String(v || '').trim();
      if ((s.startsWith('"') && s.endsWith('"')) || (s.startsWith("'") && s.endsWith("'"))) {
        return s.slice(1, -1).replace(/\\"/g, '"').replace(/\\\\/g, '\\');
      }
      return s;
    };
    const str = (key) => {
      const m = fm.match(new RegExp('^' + key + ':\\s*(.+)$', 'm'));
      return m ? unq(m[1]) : '';
    };
    const arr = (key) => {
      const m = fm.match(new RegExp('^' + key + ':\\s*\\[([^\\]]*)\\]', 'm'));
      if (m) return m[1].split(',').map((s) => unq(s)).filter(Boolean);
      const blk = fm.match(new RegExp('^' + key + ':\\s*\\n((?:\\s+-\\s+.+\\n?)+)', 'm'));
      if (blk) {
        return blk[1].split(/\r?\n/).map((l) => l.replace(/^\s*-\s+/, '')).map(unq).filter(Boolean);
      }
      return [];
    };
    const dateM = fm.match(/^date:\s*["']?(\d{4}-\d{2}-\d{2})/m);
    const coverM = fm.match(/^\s+image:\s*(.+)$/m);
    const specs = [];
    const specsSec = fm.match(/^\s{2}specs:\s*\n([\s\S]*?)(?=^\s{2}[a-zA-Z]|^[a-zA-Z]|\Z)/m);
    if (specsSec) {
      specsSec[1].split(/^\s{4}-\s+/m).slice(1).forEach((blk) => {
        const lm = blk.match(/label:\s*(.+)/);
        const vm = blk.match(/value:\s*(.+)/);
        if (lm && vm) specs.push({ label: unq(lm[1]), value: unq(vm[1]) });
      });
    }
    return {
      slug: str('slug') || fallbackSlug,
      title: str('title') || fallbackSlug,
      date: dateM ? dateM[1] : '',
      draft: /^draft:\s*true\b/m.test(fm),
      section: arr('categories')[0] || 'AI Systems',
      tags: arr('tags'),
      series: arr('series')[0] || '',
      desk: str('desk') || 'techjournal Editorial Desk',
      summary: str('summary'),
      cover: coverM ? unq(coverM[1]) : '',
      specs,
      body,
    };
  }

  const match = raw.match(/^\+\+\+\r?\n([\s\S]*?)\r?\n\+\+\+\r?\n?([\s\S]*)$/);
  if (!match) return { slug: fallbackSlug, title: fallbackSlug, body: raw, draft: false };
  const fm = match[1];
  const body = (match[2] || '').replace(/^\r?\n+/, '');
  const str = (key) => {
    const m = fm.match(new RegExp('^' + key + '\\s*=\\s*"((?:[^"\\\\]|\\\\.)*)"', 'm'));
    return m ? m[1].replace(/\\"/g, '"') : '';
  };
  const arr = (key) => {
    const m = fm.match(new RegExp('^' + key + '\\s*=\\s*\\[([^\\]]*)\\]', 'm'));
    return m ? m[1].split(',').map((s) => s.trim().replace(/^["']|["']$/g, '')).filter(Boolean) : [];
  };
  const dateM = fm.match(/^date\s*=\s*(\d{4}-\d{2}-\d{2})/m);
  const coverM = fm.match(/\[params\.cover\][\s\S]*?image\s*=\s*"([^"]*)"/);
  const specs = fm.split(/\[\[params\.specs\]\]/).slice(1).map((blk) => {
    const lm = blk.match(/label\s*=\s*"((?:[^"\\]|\\.)*)"/);
    const vm = blk.match(/value\s*=\s*"((?:[^"\\]|\\.)*)"/);
    return lm && vm ? { label: lm[1].replace(/\\"/g, '"'), value: vm[1].replace(/\\"/g, '"') } : null;
  }).filter(Boolean);

  return {
    slug: str('slug') || fallbackSlug,
    title: str('title') || fallbackSlug,
    date: dateM ? dateM[1] : '',
    draft: /^draft\s*=\s*true/m.test(fm),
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
      const fallbackSlug = filename.replace(/\.md$/, '');
      const parsed = parseFrontmatter(raw, fallbackSlug);
      const year = (parsed.date || '2026').slice(0, 4);
      return {
        ...parsed,
        filename,
        permalink: `/posts/${year}/${parsed.slug}/`,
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
    const found = listAllPosts().find((p) => p.slug === slug || p.filename === `${slug}.md`);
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

      const targetPath = path.resolve(POSTS_DIR, `${slug}.md`);
      if (!targetPath.startsWith(POSTS_DIR + path.sep)) {
        return sendJson(res, 400, { ok: false, error: 'Invalid path' });
      }

      fs.writeFileSync(targetPath, content, 'utf8');
      return sendJson(res, 200, { ok: true, path: `content/posts/${slug}.md` });
    } catch (err) {
      return sendJson(res, 400, { ok: false, error: err.message });
    }
  }

  if (req.method === 'DELETE' && reqUrl.startsWith('/api/posts/')) {
    const slug = decodeURIComponent(reqUrl.slice('/api/posts/'.length)).trim().toLowerCase();
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
      return sendJson(res, 400, { ok: false, error: 'Invalid slug format' });
    }
    const targetPath = path.resolve(POSTS_DIR, `${slug}.md`);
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
      const m = dataUrl.match(/^data:image\/(png|jpeg|jpg|webp|gif);base64,([A-Za-z0-9+/=]+)$/);
      if (!m) return sendJson(res, 400, { ok: false, error: 'Unsupported image encoding' });
      const targetPath = path.resolve(IMAGES_DIR, rawName);
      if (!targetPath.startsWith(IMAGES_DIR + path.sep)) {
        return sendJson(res, 400, { ok: false, error: 'Invalid filename' });
      }
      fs.writeFileSync(targetPath, Buffer.from(m[2], 'base64'));
      return sendJson(res, 200, {
        ok: true,
        url: `/images/${rawName}`,
        previewUrl: `http://127.0.0.1:${PORT}/api/media/${rawName}`,
      });
    } catch (err) {
      return sendJson(res, 400, { ok: false, error: err.message });
    }
  }

  return sendJson(res, 404, { ok: false, error: 'Not found' });
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`\nLocal Hugo Writer Studio ready at http://127.0.0.1:${PORT}`);
  console.log('Open http://localhost:1313/write/ in your browser to create, read, and edit posts (hidden in consumer production builds).\n');
});

const shutdown = () => {
  server.close();
  hugo.kill('SIGTERM');
  process.exit(0);
};

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
