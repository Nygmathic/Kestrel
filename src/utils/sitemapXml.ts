import { INITIAL_POSTS } from '../data/posts';
import { Post } from '../types/blog';

export const SITE_CANONICAL_ORIGIN = 'https://techjournal.dev';

const STATIC_ROUTES: Array<{
  path: string;
  changefreq: 'daily' | 'weekly' | 'monthly';
  priority: string;
}> = [
  { path: '/', changefreq: 'daily', priority: '1.0' },
  { path: '/ai-systems', changefreq: 'weekly', priority: '0.85' },
  { path: '/engineering', changefreq: 'weekly', priority: '0.85' },
  { path: '/linux', changefreq: 'weekly', priority: '0.85' },
  { path: '/silicon', changefreq: 'weekly', priority: '0.85' },
  { path: '/security', changefreq: 'weekly', priority: '0.85' },
  { path: '/workflows', changefreq: 'weekly', priority: '0.85' },
  { path: '/series', changefreq: 'weekly', priority: '0.8' },
  { path: '/archive', changefreq: 'weekly', priority: '0.75' },
  { path: '/lab-gear', changefreq: 'monthly', priority: '0.7' },
  { path: '/sitemap', changefreq: 'weekly', priority: '0.6' },
  { path: '/about', changefreq: 'monthly', priority: '0.6' },
  { path: '/privacy', changefreq: 'yearly' as 'monthly', priority: '0.3' },
  { path: '/terms', changefreq: 'yearly' as 'monthly', priority: '0.3' },
];

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function buildSitemapXml(
  posts: Post[] = INITIAL_POSTS,
  origin: string = SITE_CANONICAL_ORIGIN
): string {
  const cleanOrigin = origin.replace(/\/+$/, '');
  const published = posts
    .filter((p) => !p.draft)
    .sort((a, b) => (b.lastmod || b.date).localeCompare(a.lastmod || a.date));

  const latestDate = published[0] ? published[0].lastmod || published[0].date : '2026-12-12';

  const urls: string[] = [];

  for (const route of STATIC_ROUTES) {
    urls.push(
      `  <url>\n` +
        `    <loc>${escapeXml(`${cleanOrigin}${route.path}`)}</loc>\n` +
        `    <lastmod>${escapeXml(latestDate)}</lastmod>\n` +
        `    <changefreq>${route.changefreq}</changefreq>\n` +
        `    <priority>${route.priority}</priority>\n` +
        `  </url>`
    );
  }

  for (const post of published) {
    const lastmod = post.lastmod || post.date;
    const priority = post.featured === 'lead' ? '0.95' : post.featured === 'secondary' ? '0.9' : '0.8';
    urls.push(
      `  <url>\n` +
        `    <loc>${escapeXml(`${cleanOrigin}/posts/${post.slug}`)}</loc>\n` +
        `    <lastmod>${escapeXml(lastmod)}</lastmod>\n` +
        `    <changefreq>monthly</changefreq>\n` +
        `    <priority>${priority}</priority>\n` +
        `  </url>`
    );
  }

  return (
    `<?xml version="1.0" encoding="UTF-8"?>\n` +
    `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
    `${urls.join('\n')}\n` +
    `</urlset>\n`
  );
}

export function buildRobotsTxt(origin: string = SITE_CANONICAL_ORIGIN): string {
  const cleanOrigin = origin.replace(/\/+$/, '');
  return (
    `User-agent: *\n` +
    `Allow: /\n` +
    `Disallow: /compose\n` +
    `Disallow: /write\n\n` +
    `Sitemap: ${cleanOrigin}/sitemap.xml\n`
  );
}
