import { Router } from 'express';
import { z } from 'zod';
import { Prisma } from '@prisma/client';
import { prisma } from '../lib/prisma.js';
import { env } from '../lib/env.js';
import { publishDueScheduledArticles } from '../lib/scheduler.js';
import {
  activeCategoryWhere,
  DISCONTINUED_TAG_SLUGS,
  isDiscontinuedCategoryRecord,
  isDiscontinuedCategorySlug,
  isDiscontinuedTagSlug,
} from '../lib/categories.js';
import {
  createRateLimiter,
  getClientIp,
  hashIp,
  sanitizePlainText,
} from '../lib/security.js';

export const publicRouter = Router();

const commentLimiter = createRateLimiter({
  windowMs: 10 * 60 * 1000,
  maxRequests: 8,
  keyPrefix: 'comment',
});

const newsletterLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  maxRequests: 10,
  keyPrefix: 'newsletter',
});

const contactLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  maxRequests: 5,
  keyPrefix: 'contact',
});

const publicReadLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  maxRequests: 120,
  keyPrefix: 'public-read',
});

const articleSummarySelect = {
  id: true,
  title: true,
  slug: true,
  subtitle: true,
  excerpt: true,
  featuredImageUrl: true,
  featuredImageAlt: true,
  videoUrl: true,
  isFeatured: true,
  isTrending: true,
  isBreaking: true,
  viewsCount: true,
  readingTimeMinutes: true,
  publishedAt: true,
  category: {
    select: { id: true, name: true, slug: true },
  },
  author: {
    select: { id: true, name: true, avatarUrl: true },
  },
  tags: {
    select: {
      tag: { select: { id: true, name: true, slug: true } },
    },
  },
} satisfies Prisma.ArticleSelect;

function formatArticleSummary(a: Prisma.ArticleGetPayload<{ select: typeof articleSummarySelect }>) {
  return {
    ...a,
    tags: a.tags.map((t) => t.tag).filter((t) => !isDiscontinuedTagSlug(t.slug)),
  };
}

publicRouter.get('/home', publicReadLimiter, async (_req, res) => {
  try {
    await publishDueScheduledArticles();

    const publishedWhere: Prisma.ArticleWhereInput = {
      status: 'PUBLISHED',
      publishedAt: { lte: new Date() },
      category: activeCategoryWhere,
    };

    const [
      breakingRaw,
      heroRaw,
      latestRaw,
      trendingRaw,
      tvSerialRaw,
      upcomingEpisodesRaw,
      btsRaw,
      interviewsRaw,
      bollywoodRaw,
      exclusiveVideoArticlesRaw,
      videos,
      categories,
      settingsRows,
    ] = await Promise.all([
      prisma.article.findMany({
        where: { ...publishedWhere, isBreaking: true },
        orderBy: { publishedAt: 'desc' },
        take: 6,
        select: articleSummarySelect,
      }),
      prisma.article.findMany({
        where: { ...publishedWhere, isFeatured: true },
        orderBy: { publishedAt: 'desc' },
        take: 5,
        select: articleSummarySelect,
      }),
      prisma.article.findMany({
        where: publishedWhere,
        orderBy: { publishedAt: 'desc' },
        take: 12,
        select: articleSummarySelect,
      }),
      prisma.article.findMany({
        where: publishedWhere,
        orderBy: [{ isTrending: 'desc' }, { viewsCount: 'desc' }, { publishedAt: 'desc' }],
        take: 6,
        select: articleSummarySelect,
      }),
      prisma.article.findMany({
        where: {
          ...publishedWhere,
          category: { slug: { in: ['tv-serials', 'star-plus-shows', 'colors-tv-shows', 'sony-zee-tv'] } },
        },
        orderBy: { publishedAt: 'desc' },
        take: 6,
        select: articleSummarySelect,
      }),
      prisma.article.findMany({
        where: {
          ...publishedWhere,
          category: { slug: 'upcoming-episodes' },
        },
        orderBy: { publishedAt: 'desc' },
        take: 6,
        select: articleSummarySelect,
      }),
      prisma.article.findMany({
        where: {
          ...publishedWhere,
          category: { slug: { in: ['bts', 'behind-the-scenes', 'set-visits', 'off-screen-masti'] } },
        },
        orderBy: { publishedAt: 'desc' },
        take: 6,
        select: articleSummarySelect,
      }),
      prisma.article.findMany({
        where: {
          ...publishedWhere,
          category: { slug: { in: ['interviews', 'celebrity-news'] } },
        },
        orderBy: { publishedAt: 'desc' },
        take: 6,
        select: articleSummarySelect,
      }),
      prisma.article.findMany({
        where: {
          ...publishedWhere,
          category: { slug: { in: ['bollywood', 'film-announcements', 'events-premieres'] } },
        },
        orderBy: { publishedAt: 'desc' },
        take: 6,
        select: articleSummarySelect,
      }),
      prisma.article.findMany({
        where: {
          ...publishedWhere,
          OR: [{ category: { slug: 'exclusive-videos' } }, { videoUrl: { not: null } }],
        },
        orderBy: { publishedAt: 'desc' },
        take: 6,
        select: articleSummarySelect,
      }),
      prisma.video.findMany({
        orderBy: [{ isFeatured: 'desc' }, { sortOrder: 'asc' }, { publishedAt: 'desc' }],
        take: 6,
      }),
      prisma.category.findMany({
        where: { showInNav: true, parentId: null, ...activeCategoryWhere },
        orderBy: { sortOrder: 'asc' },
        include: {
          children: {
            where: activeCategoryWhere,
            orderBy: { sortOrder: 'asc' },
            select: { id: true, name: true, slug: true },
          },
        },
      }),
      prisma.siteSetting.findMany({
        where: { group: { in: ['general', 'social', 'seo'] } },
      }),
    ]);

    const heroArticles = (heroRaw.length > 0 ? heroRaw : latestRaw.slice(0, 4)).map(
      formatArticleSummary,
    );
    const heroIds = new Set(heroArticles.map((h) => h.id));
    const sideFeatureArticles = latestRaw
      .filter((a) => !heroIds.has(a.id))
      .slice(0, 3)
      .map(formatArticleSummary);

    const breakingNews = (breakingRaw.length > 0 ? breakingRaw : latestRaw.slice(0, 5)).map(
      formatArticleSummary,
    );

    const settings: Record<string, string> = {};
    for (const row of settingsRows) {
      settings[row.key] = row.value;
    }

    res.json({
      breakingNews,
      heroArticles,
      sideFeatureArticles,
      latestArticles: latestRaw.slice(0, 8).map(formatArticleSummary),
      trendingArticles: trendingRaw.map(formatArticleSummary),
      tvSerialArticles: tvSerialRaw.map(formatArticleSummary),
      upcomingEpisodesArticles: upcomingEpisodesRaw.map(formatArticleSummary),
      btsArticles: btsRaw.map(formatArticleSummary),
      interviewsArticles: interviewsRaw.map(formatArticleSummary),
      bollywoodArticles: bollywoodRaw.map(formatArticleSummary),
      exclusiveVideoArticles: exclusiveVideoArticlesRaw.map(formatArticleSummary),
      videos,
      categories,
      settings,
    });
  } catch (err) {
    console.error('[Public Home]', err);
    res.status(500).json({ error: 'Failed to load homepage content' });
  }
});

publicRouter.get('/categories', publicReadLimiter, async (_req, res) => {
  try {
    const categories = await prisma.category.findMany({
      where: activeCategoryWhere,
      orderBy: { sortOrder: 'asc' },
      include: {
        children: {
          where: activeCategoryWhere,
          orderBy: { sortOrder: 'asc' },
          select: { id: true, name: true, slug: true, description: true },
        },
        _count: {
          select: {
            articles: { where: { status: 'PUBLISHED' } },
          },
        },
      },
    });
    res.json({ categories });
  } catch (err) {
    console.error('[Public Categories]', err);
    res.status(500).json({ error: 'Failed to load categories' });
  }
});

publicRouter.get('/articles', publicReadLimiter, async (req, res) => {
  try {
    await publishDueScheduledArticles();

    const page = Math.max(1, Number(req.query.page || 1));
    const limit = Math.min(24, Math.max(1, Number(req.query.limit || 12)));
    const skip = (page - 1) * limit;

    const categorySlug = typeof req.query.category === 'string' ? req.query.category.trim() : '';
    const tagSlug = typeof req.query.tag === 'string' ? req.query.tag.trim() : '';
    const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    const featured = req.query.featured === 'true';
    const trending = req.query.trending === 'true';
    const sort = req.query.sort === 'popular' ? 'popular' : 'latest';

    if (categorySlug && isDiscontinuedCategorySlug(categorySlug)) {
      res.status(410).json({
        error: 'This category has been permanently discontinued.',
        articles: [],
        total: 0,
      });
      return;
    }

    if (tagSlug && isDiscontinuedTagSlug(tagSlug)) {
      res.status(410).json({
        error: 'This topic has been permanently discontinued.',
        articles: [],
        total: 0,
      });
      return;
    }

    const where: Prisma.ArticleWhereInput = {
      status: 'PUBLISHED',
      publishedAt: { lte: new Date() },
      category: activeCategoryWhere,
    };

    if (categorySlug && categorySlug !== 'all' && categorySlug !== 'trending') {
      const cat = await prisma.category.findUnique({
        where: { slug: categorySlug },
        include: {
          parent: { select: { slug: true, name: true } },
          children: { where: activeCategoryWhere, select: { id: true } },
        },
      });
      if (!cat) {
        res.status(404).json({ error: 'Category not found', articles: [], total: 0 });
        return;
      }
      if (isDiscontinuedCategoryRecord(cat)) {
        res.status(410).json({
          error: 'This category has been permanently discontinued.',
          articles: [],
          total: 0,
        });
        return;
      }
      const catIds = [cat.id, ...cat.children.map((c) => c.id)];
      where.categoryId = { in: catIds };
    } else if (categorySlug === 'trending' || trending) {
      where.isTrending = true;
    }

    if (featured) {
      where.isFeatured = true;
    }

    if (tagSlug) {
      where.tags = {
        some: {
          tag: { slug: tagSlug },
        },
      };
    }

    if (q) {
      where.OR = [
        { title: { contains: q, mode: 'insensitive' } },
        { subtitle: { contains: q, mode: 'insensitive' } },
        { excerpt: { contains: q, mode: 'insensitive' } },
        { contentHtml: { contains: q, mode: 'insensitive' } },
        { category: { name: { contains: q, mode: 'insensitive' } } },
        {
          tags: {
            some: {
              tag: { name: { contains: q, mode: 'insensitive' } },
            },
          },
        },
      ];
    }

    const orderBy: Prisma.ArticleOrderByWithRelationInput[] =
      sort === 'popular'
        ? [{ viewsCount: 'desc' }, { publishedAt: 'desc' }]
        : [{ publishedAt: 'desc' }];

    const [articlesRaw, total, categoryInfo] = await Promise.all([
      prisma.article.findMany({
        where,
        orderBy,
        skip,
        take: limit,
        select: articleSummarySelect,
      }),
      prisma.article.count({ where }),
      categorySlug
        ? prisma.category.findFirst({
            where: { slug: categorySlug, ...activeCategoryWhere },
            select: { id: true, name: true, slug: true, description: true },
          })
        : Promise.resolve(null),
    ]);

    res.json({
      articles: articlesRaw.map(formatArticleSummary),
      category: categoryInfo,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    });
  } catch (err) {
    console.error('[Public Articles]', err);
    res.status(500).json({ error: 'Failed to load articles' });
  }
});

publicRouter.get('/search/suggestions', publicReadLimiter, async (req, res) => {
  try {
    const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    if (q.length < 2) {
      res.json({ articles: [], categories: [], tags: [] });
      return;
    }

    const [articles, categories, tags] = await Promise.all([
      prisma.article.findMany({
        where: {
          status: 'PUBLISHED',
          publishedAt: { lte: new Date() },
          category: activeCategoryWhere,
          OR: [
            { title: { contains: q, mode: 'insensitive' } },
            { excerpt: { contains: q, mode: 'insensitive' } },
          ],
        },
        orderBy: { publishedAt: 'desc' },
        take: 5,
        select: {
          id: true,
          title: true,
          slug: true,
          featuredImageUrl: true,
          publishedAt: true,
          category: { select: { name: true, slug: true } },
        },
      }),
      prisma.category.findMany({
        where: {
          name: { contains: q, mode: 'insensitive' },
          ...activeCategoryWhere,
        },
        take: 4,
        select: { id: true, name: true, slug: true },
      }),
      prisma.tag.findMany({
        where: {
          name: { contains: q, mode: 'insensitive' },
          slug: { notIn: [...DISCONTINUED_TAG_SLUGS] },
          articles: {
            some: {
              article: {
                status: 'PUBLISHED',
                publishedAt: { lte: new Date() },
                category: activeCategoryWhere,
              },
            },
          },
        },
        take: 5,
        select: { id: true, name: true, slug: true },
      }),
    ]);

    res.json({ articles, categories, tags });
  } catch (err) {
    console.error('[Search Suggestions]', err);
    res.status(500).json({ error: 'Search failed' });
  }
});

publicRouter.get('/articles/:categorySlug/:articleSlug', publicReadLimiter, async (req, res) => {
  try {
    await publishDueScheduledArticles();

    const categorySlug = String(req.params.categorySlug);
    const articleSlug = String(req.params.articleSlug);

    if (isDiscontinuedCategorySlug(categorySlug)) {
      res.status(410).json({ error: 'This category has been permanently discontinued.' });
      return;
    }

    const article = await prisma.article.findFirst({
      where: {
        slug: articleSlug,
        category: { slug: categorySlug, ...activeCategoryWhere },
        status: 'PUBLISHED',
        publishedAt: { lte: new Date() },
      },
      include: {
        category: { select: { id: true, name: true, slug: true } },
        author: { select: { id: true, name: true, avatarUrl: true, bio: true } },
        tags: {
          select: { tag: { select: { id: true, name: true, slug: true } } },
        },
        comments: {
          where: { status: 'APPROVED' },
          orderBy: { createdAt: 'desc' },
          select: {
            id: true,
            authorName: true,
            content: true,
            createdAt: true,
          },
        },
      },
    });

    if (!article) {
      res.status(404).json({ error: 'Article not found' });
      return;
    }

    // Increment view count asynchronously
    void prisma.article
      .update({
        where: { id: article.id },
        data: { viewsCount: { increment: 1 } },
      })
      .catch(() => {});

    const publishedAtRef = article.publishedAt || article.createdAt;
    const activeTags = article.tags
      .map((t) => t.tag)
      .filter((t) => !isDiscontinuedTagSlug(t.slug));
    const tagIds = activeTags.map((t) => t.id);

    const [relatedRaw, previousArticle, nextArticle] = await Promise.all([
      prisma.article.findMany({
        where: {
          status: 'PUBLISHED',
          publishedAt: { lte: new Date() },
          category: activeCategoryWhere,
          id: { not: article.id },
          OR: [
            { categoryId: article.categoryId },
            tagIds.length > 0 ? { tags: { some: { tagId: { in: tagIds } } } } : {},
          ],
        },
        orderBy: { publishedAt: 'desc' },
        take: 4,
        select: articleSummarySelect,
      }),
      prisma.article.findFirst({
        where: {
          status: 'PUBLISHED',
          publishedAt: { lt: publishedAtRef, lte: new Date() },
          category: activeCategoryWhere,
        },
        orderBy: { publishedAt: 'desc' },
        select: {
          title: true,
          slug: true,
          featuredImageUrl: true,
          category: { select: { slug: true, name: true } },
        },
      }),
      prisma.article.findFirst({
        where: {
          status: 'PUBLISHED',
          publishedAt: { gt: publishedAtRef, lte: new Date() },
          category: activeCategoryWhere,
        },
        orderBy: { publishedAt: 'asc' },
        select: {
          title: true,
          slug: true,
          featuredImageUrl: true,
          category: { select: { slug: true, name: true } },
        },
      }),
    ]);

    res.json({
      article: {
        ...article,
        tags: activeTags,
      },
      relatedArticles: relatedRaw.map(formatArticleSummary),
      previousArticle,
      nextArticle,
    });
  } catch (err) {
    console.error('[Article Detail]', err);
    res.status(500).json({ error: 'Failed to load article' });
  }
});

publicRouter.get('/videos', publicReadLimiter, async (_req, res) => {
  try {
    const videos = await prisma.video.findMany({
      orderBy: [{ isFeatured: 'desc' }, { sortOrder: 'asc' }, { publishedAt: 'desc' }],
    });
    res.json({
      videos,
      channel: {
        handle: env.youtube.channelHandle,
        url: `https://www.youtube.com/${env.youtube.channelHandle.startsWith('@') ? env.youtube.channelHandle : `@${env.youtube.channelHandle}`}`,
        apiConfigured: Boolean(env.youtube.apiKey),
      },
    });
  } catch (err) {
    console.error('[Public Videos]', err);
    res.status(500).json({ error: 'Failed to load videos' });
  }
});

const commentSchema = z.object({
  authorName: z.string().trim().min(2, 'Name must be at least 2 characters').max(80),
  authorEmail: z.string().trim().email('Valid email is required').max(120),
  content: z.string().trim().min(5, 'Comment must be at least 5 characters').max(2000),
});

publicRouter.post('/articles/:id/comments', commentLimiter, async (req, res) => {
  try {
    const articleId = String(req.params.id);
    const article = await prisma.article.findFirst({
      where: {
        id: articleId,
        status: 'PUBLISHED',
        category: activeCategoryWhere,
      },
      select: { id: true },
    });
    if (!article) {
      res.status(404).json({ error: 'Article not found' });
      return;
    }

    const parsed = commentSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid comment' });
      return;
    }

    const comment = await prisma.comment.create({
      data: {
        articleId: article.id,
        authorName: sanitizePlainText(parsed.data.authorName),
        authorEmail: parsed.data.authorEmail.toLowerCase(),
        content: sanitizePlainText(parsed.data.content),
        status: 'PENDING',
        ipHash: hashIp(getClientIp(req)),
      },
      select: { id: true, status: true, createdAt: true },
    });

    res.status(201).json({
      message: 'Thank you! Your comment has been submitted and is awaiting editorial moderation.',
      comment,
    });
  } catch (err) {
    console.error('[Comment Submit]', err);
    res.status(500).json({ error: 'Failed to submit comment' });
  }
});

const newsletterSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address').max(160),
  source: z.string().trim().max(50).optional(),
});

publicRouter.post('/newsletter/subscribe', newsletterLimiter, async (req, res) => {
  try {
    const parsed = newsletterSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid email address' });
      return;
    }

    const email = parsed.data.email.toLowerCase();
    const existing = await prisma.newsletterSubscriber.findUnique({ where: { email } });

    if (existing && existing.status === 'ACTIVE') {
      res.status(409).json({
        error: 'This email is already subscribed to TELLY SHINE ENTERTAINMENT updates.',
      });
      return;
    }

    if (existing) {
      await prisma.newsletterSubscriber.update({
        where: { id: existing.id },
        data: { status: 'ACTIVE', source: parsed.data.source || existing.source },
      });
    } else {
      await prisma.newsletterSubscriber.create({
        data: {
          email,
          status: 'ACTIVE',
          source: parsed.data.source || 'website',
        },
      });
    }

    res.status(201).json({
      message: 'Subscribed! Welcome to TELLY SHINE ENTERTAINMENT daily updates.',
    });
  } catch (err) {
    console.error('[Newsletter Subscribe]', err);
    res.status(500).json({ error: 'Subscription failed. Please try again later.' });
  }
});

const unsubscribeSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address').max(160),
});

publicRouter.post('/newsletter/unsubscribe', newsletterLimiter, async (req, res) => {
  try {
    const parsed = unsubscribeSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid email address' });
      return;
    }

    const email = parsed.data.email.toLowerCase();
    const existing = await prisma.newsletterSubscriber.findUnique({ where: { email } });

    if (existing && existing.status === 'ACTIVE') {
      await prisma.newsletterSubscriber.update({
        where: { id: existing.id },
        data: { status: 'UNSUBSCRIBED' },
      });
    }

    res.json({
      message: 'If this email was subscribed, it has been unsubscribed from TELLY SHINE ENTERTAINMENT updates.',
    });
  } catch (err) {
    console.error('[Newsletter Unsubscribe]', err);
    res.status(500).json({ error: 'Unsubscribe request failed. Please try again later.' });
  }
});

const contactSchema = z.object({
  name: z.string().trim().min(2, 'Name is required').max(100),
  email: z.string().trim().email('Valid email is required').max(160),
  subject: z.string().trim().min(3, 'Subject is required').max(160),
  message: z.string().trim().min(10, 'Message must be at least 10 characters').max(3000),
  website: z.string().max(200).optional(),
});

publicRouter.post('/contact', contactLimiter, async (req, res) => {
  try {
    const parsed = contactSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid message' });
      return;
    }

    // Reject automated spam bots that fill hidden honeypot fields
    if (parsed.data.website && parsed.data.website.trim().length > 0) {
      res.status(201).json({
        message: 'Thank you for reaching out! Our editorial team has received your message.',
      });
      return;
    }

    await prisma.contactMessage.create({
      data: {
        name: sanitizePlainText(parsed.data.name),
        email: parsed.data.email.toLowerCase(),
        subject: sanitizePlainText(parsed.data.subject),
        message: sanitizePlainText(parsed.data.message),
      },
    });

    res.status(201).json({
      message: 'Thank you for reaching out! Our editorial team has received your message.',
    });
  } catch (err) {
    console.error('[Contact Submit]', err);
    res.status(500).json({ error: 'Failed to send your message. Please try again.' });
  }
});
