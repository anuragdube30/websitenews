import fs from 'node:fs';
import path from 'node:path';
import request from 'supertest';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  activeCategoryWhere,
  isDiscontinuedCategoryName,
  isDiscontinuedCategoryRecord,
  isDiscontinuedCategorySlug,
  isDiscontinuedPath,
} from '../server/lib/categories.js';
import { signSessionToken } from '../server/lib/security.js';

const mockPrisma = vi.hoisted(() => ({
  article: {
    findMany: vi.fn(),
    findFirst: vi.fn(),
    findUnique: vi.fn(),
    count: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    updateMany: vi.fn(),
  },
  category: {
    findMany: vi.fn(),
    findFirst: vi.fn(),
    findUnique: vi.fn(),
    count: vi.fn(),
    create: vi.fn(),
  },
  tag: {
    findMany: vi.fn(),
    upsert: vi.fn(),
  },
  articleTag: {
    deleteMany: vi.fn(),
    create: vi.fn(),
  },
  video: {
    findMany: vi.fn(),
  },
  siteSetting: {
    findMany: vi.fn(),
  },
  user: {
    findUnique: vi.fn(),
  },
  activityLog: {
    create: vi.fn(),
  },
}));

vi.mock('../server/lib/prisma.js', () => ({
  prisma: mockPrisma,
}));

describe('Discontinued Categories Guardrails (Spoilers & Written Updates)', () => {
  let app: ReturnType<typeof import('../server/app.js').createApp>;

  beforeAll(async () => {
    const mod = await import('../server/app.js');
    app = mod.createApp();
  });

  beforeEach(() => {
    vi.clearAllMocks();
    mockPrisma.article.findMany.mockResolvedValue([]);
    mockPrisma.article.count.mockResolvedValue(0);
    mockPrisma.category.findMany.mockResolvedValue([]);
    mockPrisma.tag.findMany.mockResolvedValue([]);
    mockPrisma.video.findMany.mockResolvedValue([]);
    mockPrisma.siteSetting.findMany.mockResolvedValue([]);
    mockPrisma.activityLog.create.mockResolvedValue({});
  });

  it('identifies discontinued slugs, names, records, and URL paths accurately', () => {
    expect(isDiscontinuedCategorySlug('spoilers')).toBe(true);
    expect(isDiscontinuedCategorySlug('written-updates')).toBe(true);
    expect(isDiscontinuedCategorySlug('today-episode-highlights')).toBe(true);
    expect(isDiscontinuedCategorySlug('weekly-recaps')).toBe(true);
    expect(isDiscontinuedCategorySlug('tv-serials')).toBe(false);
    expect(isDiscontinuedCategorySlug('upcoming-episodes')).toBe(false);

    expect(isDiscontinuedCategoryName('Spoilers')).toBe(true);
    expect(isDiscontinuedCategoryName('Written Updates')).toBe(true);
    expect(isDiscontinuedCategoryName('Upcoming Episodes')).toBe(false);

    expect(isDiscontinuedPath('/spoilers')).toBe(true);
    expect(isDiscontinuedPath('/spoilers/some-old-article')).toBe(true);
    expect(isDiscontinuedPath('/written-updates')).toBe(true);
    expect(isDiscontinuedPath('/written-updates/anupamaa-update')).toBe(true);
    expect(isDiscontinuedPath('/tv-serials')).toBe(false);

    expect(
      isDiscontinuedCategoryRecord({
        slug: 'custom-child',
        parent: { slug: 'written-updates', name: 'Written Updates' },
      }),
    ).toBe(true);
  });

  it('returns 410 Gone for discontinued public category and article routes', async () => {
    const urls = [
      '/spoilers',
      '/spoilers/upcoming-twists',
      '/written-updates',
      '/written-updates/anupamaa-written-update',
      '/today-episode-highlights',
      '/weekly-recaps',
      '/api/public/articles?category=spoilers',
      '/api/public/articles?category=written-updates',
      '/api/public/articles?category=today-episode-highlights',
      '/api/public/articles?category=weekly-recaps',
      '/api/public/articles?tag=written-update',
      '/api/public/articles/spoilers/some-story',
      '/api/public/articles/written-updates/some-story',
    ];

    for (const url of urls) {
      const res = await request(app).get(url);
      expect(res.status, `Expected 410 for ${url}`).toBe(410);
    }
  });

  it('excludes discontinued categories and writtenUpdates from GET /api/public/home', async () => {
    const res = await request(app).get('/api/public/home');
    expect(res.status).toBe(200);
    expect(res.body).not.toHaveProperty('writtenUpdates');
    expect(res.body).not.toHaveProperty('upcomingSpoilersArticles');
    expect(res.body).toHaveProperty('upcomingEpisodesArticles');

    const articleCalls = mockPrisma.article.findMany.mock.calls;
    expect(articleCalls.length).toBeGreaterThan(0);
    for (const [args] of articleCalls) {
      const catFilter = args?.where?.category;
      expect(catFilter).toBeDefined();
      if (catFilter?.slug?.in) {
        expect(catFilter.slug.in).not.toContain('spoilers');
        expect(catFilter.slug.in).not.toContain('written-updates');
      } else if (typeof catFilter?.slug === 'string') {
        expect(catFilter.slug).not.toBe('spoilers');
        expect(catFilter.slug).not.toBe('written-updates');
      } else {
        expect(catFilter).toEqual(activeCategoryWhere);
      }
    }

    expect(mockPrisma.category.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining(activeCategoryWhere),
      }),
    );
  });

  it('filters discontinued categories from sitemap.xml and rss.xml', async () => {
    mockPrisma.category.findMany.mockResolvedValueOnce([
      { slug: 'tv-serials', updatedAt: new Date('2026-12-01T00:00:00Z') },
    ]);
    mockPrisma.article.findMany.mockResolvedValueOnce([
      {
        slug: 'yrkkh-news',
        updatedAt: new Date('2026-12-01T00:00:00Z'),
        publishedAt: new Date('2026-12-01T00:00:00Z'),
        category: { slug: 'tv-serials' },
      },
    ]);

    const sitemapRes = await request(app).get('/sitemap.xml');
    expect(sitemapRes.status).toBe(200);
    expect(sitemapRes.text).toContain('/tv-serials');
    expect(sitemapRes.text).not.toMatch(/spoilers|written-updates/i);

    mockPrisma.article.findMany.mockResolvedValueOnce([
      {
        title: 'TV Serial Update',
        slug: 'tv-serial-update',
        excerpt: 'Latest news',
        publishedAt: new Date('2026-12-01T00:00:00Z'),
        createdAt: new Date('2026-12-01T00:00:00Z'),
        category: { name: 'TV Serials', slug: 'tv-serials' },
        author: { name: 'Editorial Desk' },
      },
    ]);

    const rssRes = await request(app).get('/rss.xml');
    expect(rssRes.status).toBe(200);
    expect(rssRes.text).not.toMatch(/spoiler|written update/i);
  });

  it('blocks creating discontinued categories or assigning/publishing articles to them in admin APIs', async () => {
    const token = await signSessionToken({
      sub: 'admin_1',
      email: 'admin@tellyshine.test',
      role: 'ADMIN',
      name: 'Admin User',
    });
    mockPrisma.user.findUnique.mockResolvedValue({
      id: 'admin_1',
      name: 'Admin User',
      email: 'admin@tellyshine.test',
      role: 'ADMIN',
      isActive: true,
    });

    const csrfToken = 'test-csrf-token-123';
    const cookies = [`ts_session=${token}`, `ts_csrf=${csrfToken}`];

    const catRes1 = await request(app)
      .post('/api/admin/categories')
      .set('Cookie', cookies)
      .set('x-csrf-token', csrfToken)
      .send({ name: 'Spoilers' });
    expect(catRes1.status).toBe(400);

    const catRes2 = await request(app)
      .post('/api/admin/categories')
      .set('Cookie', cookies)
      .set('x-csrf-token', csrfToken)
      .send({ name: 'Written Updates' });
    expect(catRes2.status).toBe(400);

    mockPrisma.category.findUnique.mockResolvedValueOnce({
      id: 'cat_spoilers',
      name: 'Spoilers',
      slug: 'spoilers',
      parent: null,
    });
    const artCreateRes = await request(app)
      .post('/api/admin/articles')
      .set('Cookie', cookies)
      .set('x-csrf-token', csrfToken)
      .send({
        title: 'Test Spoiler Story',
        contentHtml: '<p>Test body</p>',
        categoryId: 'cat_spoilers',
        status: 'PUBLISHED',
      });
    expect(artCreateRes.status).toBe(400);

    mockPrisma.article.findUnique.mockResolvedValueOnce({
      id: 'art_1',
      slug: 'old-written-update',
      status: 'ARCHIVED',
      categoryId: 'cat_wu',
      contentHtml: '<p>Old content</p>',
      publishedAt: null,
      scheduledFor: null,
      category: {
        id: 'cat_wu',
        name: 'Written Updates',
        slug: 'written-updates',
        parent: null,
      },
    });
    const artPublishRes = await request(app)
      .patch('/api/admin/articles/art_1')
      .set('Cookie', cookies)
      .set('x-csrf-token', csrfToken)
      .send({ status: 'PUBLISHED' });
    expect(artPublishRes.status).toBe(400);
  });

  it('removes all public UI and SEO references to Spoilers and Written Updates', () => {
    const publicFiles = [
      'index.html',
      'src/components/SiteHeader.tsx',
      'src/components/SiteFooter.tsx',
      'src/components/SEOHead.tsx',
      'src/components/NewsletterWidget.tsx',
      'src/pages/public/HomePage.tsx',
      'src/pages/public/SearchPage.tsx',
      'src/pages/public/StaticPages.tsx',
    ];

    for (const relPath of publicFiles) {
      const content = fs.readFileSync(path.resolve(process.cwd(), relPath), 'utf8');
      expect(content, `Unexpected reference in ${relPath}`).not.toMatch(
        /spoiler|written.?update/i,
      );
    }
  });
});
