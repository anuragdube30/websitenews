import { Router } from 'express';
import { prisma } from '../lib/prisma.js';
import { env } from '../lib/env.js';
import { publishDueScheduledArticles } from '../lib/scheduler.js';
import { activeCategoryWhere } from '../lib/categories.js';

export const seoRouter = Router();

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

seoRouter.get('/robots.txt', (req, res) => {
  const baseUrl = env.appUrl || `${req.protocol}://${req.get('host')}`;
  res.type('text/plain').send(
    `User-agent: *
Allow: /
Disallow: /admin
Disallow: /admin/
Disallow: /api/

Sitemap: ${baseUrl}/sitemap.xml
`,
  );
});

seoRouter.get('/sitemap.xml', async (req, res) => {
  try {
    await publishDueScheduledArticles();
    const baseUrl = env.appUrl || `${req.protocol}://${req.get('host')}`;

    const [categories, articles] = await Promise.all([
      prisma.category.findMany({
        where: activeCategoryWhere,
        select: { slug: true, updatedAt: true },
        orderBy: { sortOrder: 'asc' },
      }),
      prisma.article.findMany({
        where: {
          status: 'PUBLISHED',
          publishedAt: { lte: new Date() },
          category: activeCategoryWhere,
        },
        orderBy: { publishedAt: 'desc' },
        select: {
          slug: true,
          updatedAt: true,
          publishedAt: true,
          category: { select: { slug: true } },
        },
      }),
    ]);

    const staticPaths = [
      { loc: '/', priority: '1.0', changefreq: 'hourly' },
      { loc: '/search', priority: '0.6', changefreq: 'daily' },
      { loc: '/about-us', priority: '0.5', changefreq: 'monthly' },
      { loc: '/contact-us', priority: '0.5', changefreq: 'monthly' },
      { loc: '/privacy-policy', priority: '0.3', changefreq: 'yearly' },
      { loc: '/terms-and-conditions', priority: '0.3', changefreq: 'yearly' },
      { loc: '/disclaimer', priority: '0.3', changefreq: 'yearly' },
      { loc: '/editorial-policy', priority: '0.4', changefreq: 'yearly' },
    ];

    const urls = [
      ...staticPaths.map(
        (p) => `  <url>
    <loc>${escapeXml(`${baseUrl}${p.loc}`)}</loc>
    <changefreq>${p.changefreq}</changefreq>
    <priority>${p.priority}</priority>
  </url>`,
      ),
      ...categories.map(
        (c) => `  <url>
    <loc>${escapeXml(`${baseUrl}/${c.slug}`)}</loc>
    <lastmod>${c.updatedAt.toISOString()}</lastmod>
    <changefreq>daily</changefreq>
    <priority>0.8</priority>
  </url>`,
      ),
      ...articles.map(
        (a) => `  <url>
    <loc>${escapeXml(`${baseUrl}/${a.category.slug}/${a.slug}`)}</loc>
    <lastmod>${(a.updatedAt || a.publishedAt || new Date()).toISOString()}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.9</priority>
  </url>`,
      ),
    ];

    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.join('\n')}
</urlset>`;

    res.type('application/xml').send(xml);
  } catch (err) {
    console.error('[Sitemap]', err);
    res.status(500).type('text/plain').send('Failed to generate sitemap');
  }
});

seoRouter.get('/rss.xml', async (req, res) => {
  try {
    await publishDueScheduledArticles();
    const baseUrl = env.appUrl || `${req.protocol}://${req.get('host')}`;

    const articles = await prisma.article.findMany({
      where: {
        status: 'PUBLISHED',
        publishedAt: { lte: new Date() },
        category: activeCategoryWhere,
      },
      orderBy: { publishedAt: 'desc' },
      take: 30,
      include: {
        category: { select: { name: true, slug: true } },
        author: { select: { name: true } },
      },
    });

    const items = articles
      .map((a) => {
        const link = `${baseUrl}/${a.category.slug}/${a.slug}`;
        const pubDate = (a.publishedAt || a.createdAt).toUTCString();
        return `    <item>
      <title>${escapeXml(a.title)}</title>
      <link>${escapeXml(link)}</link>
      <guid isPermaLink="true">${escapeXml(link)}</guid>
      <description>${escapeXml(a.excerpt)}</description>
      <category>${escapeXml(a.category.name)}</category>
      <pubDate>${pubDate}</pubDate>
    </item>`;
      })
      .join('\n');

    const rss = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>TELLY SHINE ENTERTAINMENT</title>
    <link>${escapeXml(baseUrl)}</link>
    <description>Your Daily Dose of Entertainment — Indian TV Serials, Upcoming Episodes, BTS, Interviews &amp; Bollywood News.</description>
    <language>en-IN</language>
    <atom:link href="${escapeXml(`${baseUrl}/rss.xml`)}" rel="self" type="application/rss+xml" />
${items}
  </channel>
</rss>`;

    res.type('application/rss+xml').send(rss);
  } catch (err) {
    console.error('[RSS]', err);
    res.status(500).type('text/plain').send('Failed to generate RSS feed');
  }
});
