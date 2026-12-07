import { Router } from 'express';
import { z } from 'zod';
import multer from 'multer';
import { Prisma } from '@prisma/client';
import { prisma } from '../lib/prisma.js';
import { env, isCloudinaryConfigured } from '../lib/env.js';
import {
  deleteFromCloudinary,
  uploadToCloudinary,
  validateImageMagicBytes,
} from '../lib/cloudinary.js';
import { publishDueScheduledArticles } from '../lib/scheduler.js';
import {
  activeCategoryWhere,
  isDiscontinuedCategoryName,
  isDiscontinuedCategoryRecord,
  isDiscontinuedCategorySlug,
} from '../lib/categories.js';
import {
  estimateReadingTime,
  getClientIp,
  hashPassword,
  logActivity,
  sanitizeArticleHtml,
  sanitizePlainText,
  slugify,
} from '../lib/security.js';
import { requireAuth, requireCsrf, requireRole } from '../middleware/auth.js';

export const adminRouter = Router();

adminRouter.use(requireAuth);
adminRouter.use(requireCsrf);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024, // 10 MB
  },
});

// ---------------------------------------------------------------------------
// DASHBOARD OVERVIEW
// ---------------------------------------------------------------------------
adminRouter.get('/dashboard', async (_req, res) => {
  try {
    await publishDueScheduledArticles();

    const [
      totalArticles,
      publishedArticles,
      draftArticles,
      scheduledArticles,
      archivedArticles,
      totalCategories,
      totalSubscribers,
      pendingComments,
      unreadContacts,
      recentArticles,
      recentActivity,
    ] = await Promise.all([
      prisma.article.count(),
      prisma.article.count({ where: { status: 'PUBLISHED' } }),
      prisma.article.count({ where: { status: 'DRAFT' } }),
      prisma.article.count({ where: { status: 'SCHEDULED' } }),
      prisma.article.count({ where: { status: 'ARCHIVED' } }),
      prisma.category.count({ where: activeCategoryWhere }),
      prisma.newsletterSubscriber.count({ where: { status: 'ACTIVE' } }),
      prisma.comment.count({ where: { status: 'PENDING' } }),
      prisma.contactMessage.count({ where: { isRead: false } }),
      prisma.article.findMany({
        orderBy: { updatedAt: 'desc' },
        take: 6,
        select: {
          id: true,
          title: true,
          slug: true,
          status: true,
          viewsCount: true,
          updatedAt: true,
          publishedAt: true,
          scheduledFor: true,
          category: { select: { name: true, slug: true } },
          author: { select: { name: true } },
        },
      }),
      prisma.activityLog.findMany({
        orderBy: { createdAt: 'desc' },
        take: 12,
        include: {
          user: { select: { name: true, role: true } },
        },
      }),
    ]);

    res.json({
      stats: {
        totalArticles,
        publishedArticles,
        draftArticles,
        scheduledArticles,
        archivedArticles,
        totalCategories,
        totalSubscribers,
        pendingComments,
        unreadContacts,
      },
      recentArticles,
      recentActivity,
    });
  } catch (err) {
    console.error('[Admin Dashboard]', err);
    res.status(500).json({ error: 'Failed to load dashboard metrics' });
  }
});

// ---------------------------------------------------------------------------
// ARTICLES MANAGEMENT
// ---------------------------------------------------------------------------
const galleryItemSchema = z.object({
  url: z.string().url(),
  alt: z.string().max(240).optional().default(''),
  caption: z.string().max(300).optional().default(''),
});

const articleInputSchema = z.object({
  title: z.string().trim().min(3, 'Title must be at least 3 characters').max(220),
  slug: z.string().trim().max(160).optional(),
  subtitle: z.string().trim().max(300).optional().nullable(),
  excerpt: z.string().trim().max(600).optional().default(''),
  contentHtml: z.string().min(1, 'Article content cannot be empty'),
  contentJson: z.unknown().optional(),
  featuredImageUrl: z.string().trim().max(1000).optional().nullable(),
  featuredImageAlt: z.string().trim().max(240).optional().nullable(),
  featuredImageCaption: z.string().trim().max(300).optional().nullable(),
  galleryJson: z.array(galleryItemSchema).optional().nullable(),
  videoUrl: z.string().trim().max(500).optional().nullable(),
  categoryId: z.string().min(1, 'Category is required'),
  authorId: z.string().optional(),
  tags: z.array(z.string().trim().min(1).max(60)).optional().default([]),
  status: z.enum(['DRAFT', 'SCHEDULED', 'PUBLISHED', 'ARCHIVED']).default('DRAFT'),
  scheduledFor: z.string().datetime().optional().nullable(),
  isFeatured: z.boolean().optional().default(false),
  isTrending: z.boolean().optional().default(false),
  isBreaking: z.boolean().optional().default(false),
  seoTitle: z.string().trim().max(160).optional().nullable(),
  metaDescription: z.string().trim().max(320).optional().nullable(),
  canonicalUrl: z.string().trim().max(500).optional().nullable(),
  ogImageUrl: z.string().trim().max(1000).optional().nullable(),
});

async function resolveUniqueSlug(categoryId: string, desiredSlug: string, excludeArticleId?: string) {
  const base = slugify(desiredSlug) || `article-${Date.now()}`;
  let candidate = base;
  let counter = 2;

  while (true) {
    const existing = await prisma.article.findFirst({
      where: {
        categoryId,
        slug: candidate,
        ...(excludeArticleId ? { id: { not: excludeArticleId } } : {}),
      },
      select: { id: true },
    });
    if (!existing) return candidate;
    candidate = `${base}-${counter}`;
    counter += 1;
  }
}

async function syncArticleTags(articleId: string, tagNames: string[]) {
  const cleanNames = Array.from(
    new Set(tagNames.map((t) => sanitizePlainText(t)).filter((t) => t.length > 0)),
  ).slice(0, 15);

  await prisma.articleTag.deleteMany({ where: { articleId } });

  for (const name of cleanNames) {
    const slug = slugify(name);
    if (!slug) continue;
    const tag = await prisma.tag.upsert({
      where: { slug },
      create: { name, slug },
      update: {},
    });
    await prisma.articleTag.create({
      data: { articleId, tagId: tag.id },
    });
  }
}

adminRouter.get('/articles', async (req, res) => {
  try {
    await publishDueScheduledArticles();

    const page = Math.max(1, Number(req.query.page || 1));
    const limit = Math.min(50, Math.max(1, Number(req.query.limit || 15)));
    const skip = (page - 1) * limit;

    const status = typeof req.query.status === 'string' ? req.query.status.toUpperCase() : '';
    const categoryId = typeof req.query.categoryId === 'string' ? req.query.categoryId : '';
    const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';

    const where: Prisma.ArticleWhereInput = {};
    if (['DRAFT', 'SCHEDULED', 'PUBLISHED', 'ARCHIVED'].includes(status)) {
      where.status = status as 'DRAFT' | 'SCHEDULED' | 'PUBLISHED' | 'ARCHIVED';
    }
    if (categoryId) {
      where.categoryId = categoryId;
    }
    if (q) {
      where.OR = [
        { title: { contains: q, mode: 'insensitive' } },
        { excerpt: { contains: q, mode: 'insensitive' } },
        { slug: { contains: q, mode: 'insensitive' } },
      ];
    }

    const [articles, total] = await Promise.all([
      prisma.article.findMany({
        where,
        orderBy: { updatedAt: 'desc' },
        skip,
        take: limit,
        include: {
          category: { select: { id: true, name: true, slug: true } },
          author: { select: { id: true, name: true, email: true } },
          tags: { select: { tag: { select: { id: true, name: true, slug: true } } } },
        },
      }),
      prisma.article.count({ where }),
    ]);

    res.json({
      articles: articles.map((a) => ({ ...a, tags: a.tags.map((t) => t.tag) })),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    });
  } catch (err) {
    console.error('[Admin Articles List]', err);
    res.status(500).json({ error: 'Failed to load articles' });
  }
});

adminRouter.get('/articles/:id', async (req, res) => {
  try {
    const article = await prisma.article.findUnique({
      where: { id: req.params.id },
      include: {
        category: { select: { id: true, name: true, slug: true } },
        author: { select: { id: true, name: true, email: true } },
        tags: { select: { tag: { select: { id: true, name: true, slug: true } } } },
      },
    });
    if (!article) {
      res.status(404).json({ error: 'Article not found' });
      return;
    }
    res.json({
      article: {
        ...article,
        tags: article.tags.map((t) => t.tag),
      },
    });
  } catch (err) {
    console.error('[Admin Article Detail]', err);
    res.status(500).json({ error: 'Failed to load article' });
  }
});

adminRouter.post('/articles', async (req, res) => {
  try {
    const parsed = articleInputSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid article data' });
      return;
    }

    const data = parsed.data;
    const category = await prisma.category.findUnique({
      where: { id: data.categoryId },
      include: { parent: { select: { slug: true, name: true } } },
    });
    if (!category) {
      res.status(400).json({ error: 'Selected category does not exist' });
      return;
    }
    if (isDiscontinuedCategoryRecord(category)) {
      res.status(400).json({
        error: 'The Spoilers and Written Updates categories have been permanently discontinued and cannot be assigned to articles.',
      });
      return;
    }

    const cleanHtml = sanitizeArticleHtml(data.contentHtml);
    const plainFallbackExcerpt = cleanHtml.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 180);
    const excerpt = data.excerpt ? sanitizePlainText(data.excerpt) : plainFallbackExcerpt || data.title;
    const slug = await resolveUniqueSlug(data.categoryId, data.slug || data.title);

    const assignedAuthorId =
      req.user!.role === 'ADMIN' && data.authorId ? data.authorId : req.user!.id;

    let publishedAt: Date | null = null;
    let scheduledFor: Date | null = null;

    if (data.status === 'PUBLISHED') {
      publishedAt = new Date();
    } else if (data.status === 'SCHEDULED') {
      if (!data.scheduledFor) {
        res.status(400).json({ error: 'Scheduled date/time is required for scheduled articles' });
        return;
      }
      scheduledFor = new Date(data.scheduledFor);
    }

    const created = await prisma.article.create({
      data: {
        title: sanitizePlainText(data.title),
        slug,
        subtitle: data.subtitle ? sanitizePlainText(data.subtitle) : null,
        excerpt,
        contentHtml: cleanHtml,
        contentJson: data.contentJson ? (data.contentJson as Prisma.InputJsonValue) : undefined,
        featuredImageUrl: data.featuredImageUrl || null,
        featuredImageAlt: data.featuredImageAlt ? sanitizePlainText(data.featuredImageAlt) : null,
        featuredImageCaption: data.featuredImageCaption
          ? sanitizePlainText(data.featuredImageCaption)
          : null,
        galleryJson: data.galleryJson ? (data.galleryJson as Prisma.InputJsonValue) : undefined,
        videoUrl: data.videoUrl || null,
        categoryId: data.categoryId,
        authorId: assignedAuthorId,
        status: data.status,
        isFeatured: data.isFeatured,
        isTrending: data.isTrending,
        isBreaking: data.isBreaking,
        readingTimeMinutes: estimateReadingTime(cleanHtml),
        seoTitle: data.seoTitle ? sanitizePlainText(data.seoTitle) : null,
        metaDescription: data.metaDescription ? sanitizePlainText(data.metaDescription) : null,
        canonicalUrl: data.canonicalUrl || null,
        ogImageUrl: data.ogImageUrl || null,
        publishedAt,
        scheduledFor,
      },
    });

    await syncArticleTags(created.id, data.tags);

    await logActivity({
      userId: req.user!.id,
      action: `ARTICLE_${data.status}`,
      entityType: 'Article',
      entityId: created.id,
      summary: `${req.user!.name} created article "${created.title}" (${data.status})`,
      ipAddress: getClientIp(req),
    });

    const full = await prisma.article.findUnique({
      where: { id: created.id },
      include: {
        category: { select: { id: true, name: true, slug: true } },
        author: { select: { id: true, name: true } },
        tags: { select: { tag: { select: { id: true, name: true, slug: true } } } },
      },
    });

    res.status(201).json({
      article: full ? { ...full, tags: full.tags.map((t) => t.tag) } : created,
    });
  } catch (err) {
    console.error('[Admin Create Article]', err);
    res.status(500).json({ error: 'Failed to create article' });
  }
});

adminRouter.patch('/articles/:id', async (req, res) => {
  try {
    const existing = await prisma.article.findUnique({
      where: { id: req.params.id },
      include: {
        category: {
          select: {
            id: true,
            slug: true,
            name: true,
            parent: { select: { slug: true, name: true } },
          },
        },
      },
    });
    if (!existing) {
      res.status(404).json({ error: 'Article not found' });
      return;
    }

    const partialSchema = articleInputSchema.partial();
    const parsed = partialSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid update payload' });
      return;
    }

    const data = parsed.data;
    let targetCategory = existing.category;
    if (data.categoryId !== undefined && data.categoryId !== existing.categoryId) {
      const cat = await prisma.category.findUnique({
        where: { id: data.categoryId },
        include: { parent: { select: { slug: true, name: true } } },
      });
      if (!cat) {
        res.status(400).json({ error: 'Selected category does not exist' });
        return;
      }
      if (isDiscontinuedCategoryRecord(cat)) {
        res.status(400).json({
          error: 'The Spoilers and Written Updates categories have been permanently discontinued and cannot be assigned to articles.',
        });
        return;
      }
      targetCategory = cat;
    }

    const targetCategoryId = targetCategory.id;
    const nextStatus = data.status ?? existing.status;

    if (
      (nextStatus === 'PUBLISHED' || nextStatus === 'SCHEDULED') &&
      isDiscontinuedCategoryRecord(targetCategory)
    ) {
      res.status(400).json({
        error: 'This article belongs to a discontinued category. Please reassign it to an active category before publishing or scheduling.',
      });
      return;
    }

    const cleanHtml =
      data.contentHtml !== undefined ? sanitizeArticleHtml(data.contentHtml) : existing.contentHtml;

    const nextSlug =
      data.slug !== undefined || data.categoryId !== undefined
        ? await resolveUniqueSlug(targetCategoryId, data.slug || existing.slug, existing.id)
        : existing.slug;

    let publishedAt = existing.publishedAt;
    let scheduledFor = existing.scheduledFor;

    if (nextStatus === 'PUBLISHED' && !publishedAt) {
      publishedAt = new Date();
      scheduledFor = null;
    } else if (nextStatus === 'DRAFT') {
      publishedAt = null;
      scheduledFor = null;
    } else if (nextStatus === 'ARCHIVED') {
      scheduledFor = null;
    } else if (nextStatus === 'SCHEDULED') {
      const targetSchedule = data.scheduledFor ? new Date(data.scheduledFor) : existing.scheduledFor;
      if (!targetSchedule) {
        res.status(400).json({ error: 'Scheduled date/time is required for scheduled status' });
        return;
      }
      scheduledFor = targetSchedule;
      publishedAt = null;
    }

    const updated = await prisma.article.update({
      where: { id: existing.id },
      data: {
        ...(data.title !== undefined ? { title: sanitizePlainText(data.title) } : {}),
        slug: nextSlug,
        ...(data.subtitle !== undefined
          ? { subtitle: data.subtitle ? sanitizePlainText(data.subtitle) : null }
          : {}),
        ...(data.excerpt !== undefined ? { excerpt: sanitizePlainText(data.excerpt) } : {}),
        contentHtml: cleanHtml,
        ...(data.contentJson !== undefined
          ? { contentJson: data.contentJson as Prisma.InputJsonValue }
          : {}),
        ...(data.featuredImageUrl !== undefined ? { featuredImageUrl: data.featuredImageUrl || null } : {}),
        ...(data.featuredImageAlt !== undefined
          ? { featuredImageAlt: data.featuredImageAlt ? sanitizePlainText(data.featuredImageAlt) : null }
          : {}),
        ...(data.featuredImageCaption !== undefined
          ? {
              featuredImageCaption: data.featuredImageCaption
                ? sanitizePlainText(data.featuredImageCaption)
                : null,
            }
          : {}),
        ...(data.galleryJson !== undefined
          ? { galleryJson: data.galleryJson ? (data.galleryJson as Prisma.InputJsonValue) : Prisma.JsonNull }
          : {}),
        ...(data.videoUrl !== undefined ? { videoUrl: data.videoUrl || null } : {}),
        categoryId: targetCategoryId,
        ...(req.user!.role === 'ADMIN' && data.authorId ? { authorId: data.authorId } : {}),
        status: nextStatus,
        ...(data.isFeatured !== undefined ? { isFeatured: data.isFeatured } : {}),
        ...(data.isTrending !== undefined ? { isTrending: data.isTrending } : {}),
        ...(data.isBreaking !== undefined ? { isBreaking: data.isBreaking } : {}),
        readingTimeMinutes: estimateReadingTime(cleanHtml),
        ...(data.seoTitle !== undefined
          ? { seoTitle: data.seoTitle ? sanitizePlainText(data.seoTitle) : null }
          : {}),
        ...(data.metaDescription !== undefined
          ? { metaDescription: data.metaDescription ? sanitizePlainText(data.metaDescription) : null }
          : {}),
        ...(data.canonicalUrl !== undefined ? { canonicalUrl: data.canonicalUrl || null } : {}),
        ...(data.ogImageUrl !== undefined ? { ogImageUrl: data.ogImageUrl || null } : {}),
        publishedAt,
        scheduledFor,
      },
    });

    if (data.tags !== undefined) {
      await syncArticleTags(updated.id, data.tags);
    }

    // Avoid spamming activity log on background autosave unless status changed or manual save
    if (!req.headers['x-autosave']) {
      await logActivity({
        userId: req.user!.id,
        action: data.status && data.status !== existing.status ? `ARTICLE_${data.status}` : 'ARTICLE_UPDATED',
        entityType: 'Article',
        entityId: updated.id,
        summary: `${req.user!.name} updated "${updated.title}" (${updated.status})`,
        ipAddress: getClientIp(req),
      });
    }

    const full = await prisma.article.findUnique({
      where: { id: updated.id },
      include: {
        category: { select: { id: true, name: true, slug: true } },
        author: { select: { id: true, name: true } },
        tags: { select: { tag: { select: { id: true, name: true, slug: true } } } },
      },
    });

    res.json({
      article: full ? { ...full, tags: full.tags.map((t) => t.tag) } : updated,
    });
  } catch (err) {
    console.error('[Admin Update Article]', err);
    res.status(500).json({ error: 'Failed to update article' });
  }
});

adminRouter.delete('/articles/:id', async (req, res) => {
  try {
    const existing = await prisma.article.findUnique({
      where: { id: req.params.id },
      select: { id: true, title: true, authorId: true },
    });
    if (!existing) {
      res.status(404).json({ error: 'Article not found' });
      return;
    }

    if (req.user!.role !== 'ADMIN' && existing.authorId !== req.user!.id) {
      res.status(403).json({ error: 'Only Administrators or the article author can delete this article' });
      return;
    }

    await prisma.article.delete({ where: { id: existing.id } });
    await logActivity({
      userId: req.user!.id,
      action: 'ARTICLE_DELETED',
      entityType: 'Article',
      entityId: existing.id,
      summary: `${req.user!.name} deleted article "${existing.title}"`,
      ipAddress: getClientIp(req),
    });

    res.json({ ok: true });
  } catch (err) {
    console.error('[Admin Delete Article]', err);
    res.status(500).json({ error: 'Failed to delete article' });
  }
});

// ---------------------------------------------------------------------------
// CATEGORIES MANAGEMENT
// ---------------------------------------------------------------------------
const categorySchema = z.object({
  name: z.string().trim().min(2).max(80),
  slug: z.string().trim().max(100).optional(),
  description: z.string().trim().max(400).optional().nullable(),
  parentId: z.string().optional().nullable(),
  sortOrder: z.number().int().min(0).max(999).optional().default(0),
  showInNav: z.boolean().optional().default(true),
});

adminRouter.get('/categories', async (_req, res) => {
  try {
    const categories = await prisma.category.findMany({
      where: activeCategoryWhere,
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
      include: {
        parent: { select: { id: true, name: true } },
        _count: { select: { articles: true } },
      },
    });
    res.json({ categories });
  } catch (err) {
    console.error('[Admin Categories List]', err);
    res.status(500).json({ error: 'Failed to load categories' });
  }
});

adminRouter.post('/categories', async (req, res) => {
  try {
    const parsed = categorySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid category' });
      return;
    }

    const slug = slugify(parsed.data.slug || parsed.data.name);
    if (!slug) {
      res.status(400).json({ error: 'Invalid category slug' });
      return;
    }

    if (isDiscontinuedCategoryName(parsed.data.name) || isDiscontinuedCategorySlug(slug)) {
      res.status(400).json({
        error: 'The Spoilers and Written Updates categories have been permanently discontinued and cannot be created.',
      });
      return;
    }

    if (parsed.data.parentId) {
      const parentCat = await prisma.category.findUnique({
        where: { id: parsed.data.parentId },
        include: { parent: { select: { slug: true, name: true } } },
      });
      if (!parentCat || isDiscontinuedCategoryRecord(parentCat)) {
        res.status(400).json({ error: 'Invalid or discontinued parent category' });
        return;
      }
    }

    const duplicate = await prisma.category.findUnique({ where: { slug } });
    if (duplicate) {
      res.status(409).json({ error: 'A category with this slug already exists' });
      return;
    }

    const created = await prisma.category.create({
      data: {
        name: sanitizePlainText(parsed.data.name),
        slug,
        description: parsed.data.description ? sanitizePlainText(parsed.data.description) : null,
        parentId: parsed.data.parentId || null,
        sortOrder: parsed.data.sortOrder,
        showInNav: parsed.data.showInNav,
      },
    });

    await logActivity({
      userId: req.user!.id,
      action: 'CATEGORY_CREATED',
      entityType: 'Category',
      entityId: created.id,
      summary: `Created category "${created.name}"`,
    });

    res.status(201).json({ category: created });
  } catch (err) {
    console.error('[Category Create]', err);
    res.status(500).json({ error: 'Failed to create category' });
  }
});

adminRouter.patch('/categories/:id', async (req, res) => {
  try {
    const parsed = categorySchema.partial().safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid category' });
      return;
    }

    const existing = await prisma.category.findUnique({
      where: { id: req.params.id },
      include: { parent: { select: { slug: true, name: true } } },
    });
    if (!existing) {
      res.status(404).json({ error: 'Category not found' });
      return;
    }
    if (isDiscontinuedCategoryRecord(existing)) {
      res.status(400).json({ error: 'Discontinued categories cannot be modified.' });
      return;
    }

    const nextSlug = parsed.data.slug ? slugify(parsed.data.slug) : undefined;
    if (
      (parsed.data.name && isDiscontinuedCategoryName(parsed.data.name)) ||
      (nextSlug && isDiscontinuedCategorySlug(nextSlug))
    ) {
      res.status(400).json({
        error: 'The Spoilers and Written Updates categories have been permanently discontinued.',
      });
      return;
    }

    const updated = await prisma.category.update({
      where: { id: req.params.id },
      data: {
        ...(parsed.data.name ? { name: sanitizePlainText(parsed.data.name) } : {}),
        ...(nextSlug ? { slug: nextSlug } : {}),
        ...(parsed.data.description !== undefined
          ? { description: parsed.data.description ? sanitizePlainText(parsed.data.description) : null }
          : {}),
        ...(parsed.data.parentId !== undefined ? { parentId: parsed.data.parentId || null } : {}),
        ...(parsed.data.sortOrder !== undefined ? { sortOrder: parsed.data.sortOrder } : {}),
        ...(parsed.data.showInNav !== undefined ? { showInNav: parsed.data.showInNav } : {}),
      },
    });

    res.json({ category: updated });
  } catch (err) {
    console.error('[Category Update]', err);
    res.status(500).json({ error: 'Failed to update category' });
  }
});

adminRouter.delete('/categories/:id', requireRole('ADMIN'), async (req, res) => {
  try {
    const id = String(req.params.id);
    const count = await prisma.article.count({ where: { categoryId: id } });
    if (count > 0) {
      res.status(409).json({
        error: `Cannot delete category because ${count} article(s) belong to it. Reassign those articles first.`,
      });
      return;
    }
    await prisma.category.delete({ where: { id } });
    res.json({ ok: true });
  } catch (err) {
    console.error('[Category Delete]', err);
    res.status(500).json({ error: 'Failed to delete category' });
  }
});

// ---------------------------------------------------------------------------
// TAGS MANAGEMENT
// ---------------------------------------------------------------------------
adminRouter.get('/tags', async (_req, res) => {
  try {
    const tags = await prisma.tag.findMany({
      orderBy: { name: 'asc' },
      include: { _count: { select: { articles: true } } },
    });
    res.json({ tags });
  } catch (err) {
    console.error('[Admin Tags List]', err);
    res.status(500).json({ error: 'Failed to load tags' });
  }
});

adminRouter.post('/tags', async (req, res) => {
  try {
    const name = typeof req.body.name === 'string' ? sanitizePlainText(req.body.name) : '';
    const slug = slugify(name);
    if (!name || !slug) {
      res.status(400).json({ error: 'Valid tag name is required' });
      return;
    }
    const tag = await prisma.tag.upsert({
      where: { slug },
      create: { name, slug },
      update: {},
    });
    res.status(201).json({ tag });
  } catch (err) {
    console.error('[Tag Create]', err);
    res.status(500).json({ error: 'Failed to create tag' });
  }
});

adminRouter.delete('/tags/:id', async (req, res) => {
  try {
    await prisma.tag.delete({ where: { id: req.params.id } });
    res.json({ ok: true });
  } catch (err) {
    console.error('[Tag Delete]', err);
    res.status(500).json({ error: 'Failed to delete tag' });
  }
});

// ---------------------------------------------------------------------------
// MEDIA MANAGEMENT (CLOUDINARY)
// ---------------------------------------------------------------------------
adminRouter.get('/media', async (req, res) => {
  try {
    const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    const folder = typeof req.query.folder === 'string' ? req.query.folder.trim() : '';

    const where: Prisma.MediaWhereInput = {};
    if (folder && folder !== 'all') where.folder = folder;
    if (q) {
      where.OR = [
        { filename: { contains: q, mode: 'insensitive' } },
        { altText: { contains: q, mode: 'insensitive' } },
        { caption: { contains: q, mode: 'insensitive' } },
      ];
    }

    const media = await prisma.media.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: 100,
      include: { uploadedBy: { select: { name: true } } },
    });

    res.json({
      media,
      cloudinaryConfigured: isCloudinaryConfigured(),
    });
  } catch (err) {
    console.error('[Admin Media List]', err);
    res.status(500).json({ error: 'Failed to load media library' });
  }
});

adminRouter.post('/media/upload', upload.single('file'), async (req, res) => {
  try {
    if (!isCloudinaryConfigured()) {
      res.status(503).json({
        error:
          'Cloudinary is not configured. Please set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET in your environment variables.',
      });
      return;
    }

    if (!req.file) {
      res.status(400).json({ error: 'No image file provided' });
      return;
    }

    const detectedMime = validateImageMagicBytes(req.file.buffer);
    if (!detectedMime) {
      res.status(400).json({
        error: 'Unsupported or invalid image file. Allowed formats: JPEG, PNG, WebP, GIF.',
      });
      return;
    }

    const folder =
      typeof req.body.folder === 'string' && req.body.folder.trim()
        ? slugify(req.body.folder.trim()) || 'general'
        : 'general';
    const altText =
      typeof req.body.altText === 'string' ? sanitizePlainText(req.body.altText) : '';
    const caption =
      typeof req.body.caption === 'string' ? sanitizePlainText(req.body.caption) : '';

    const uploaded = await uploadToCloudinary(req.file.buffer, folder, req.file.originalname);

    const record = await prisma.media.create({
      data: {
        publicId: uploaded.publicId,
        url: uploaded.url,
        secureUrl: uploaded.secureUrl,
        filename: sanitizePlainText(req.file.originalname),
        format: uploaded.format,
        width: uploaded.width,
        height: uploaded.height,
        bytes: uploaded.bytes,
        altText: altText || null,
        caption: caption || null,
        folder,
        uploadedById: req.user!.id,
      },
    });

    await logActivity({
      userId: req.user!.id,
      action: 'MEDIA_UPLOADED',
      entityType: 'Media',
      entityId: record.id,
      summary: `Uploaded image "${record.filename}" to ${folder}`,
    });

    res.status(201).json({ media: record });
  } catch (err) {
    console.error('[Media Upload]', err);
    res.status(500).json({ error: 'Image upload failed' });
  }
});

adminRouter.patch('/media/:id', async (req, res) => {
  try {
    const altText =
      typeof req.body.altText === 'string' ? sanitizePlainText(req.body.altText) : undefined;
    const caption =
      typeof req.body.caption === 'string' ? sanitizePlainText(req.body.caption) : undefined;
    const folder =
      typeof req.body.folder === 'string' ? slugify(req.body.folder) || 'general' : undefined;

    const updated = await prisma.media.update({
      where: { id: req.params.id },
      data: {
        ...(altText !== undefined ? { altText: altText || null } : {}),
        ...(caption !== undefined ? { caption: caption || null } : {}),
        ...(folder !== undefined ? { folder } : {}),
      },
    });
    res.json({ media: updated });
  } catch (err) {
    console.error('[Media Update]', err);
    res.status(500).json({ error: 'Failed to update media metadata' });
  }
});

adminRouter.delete('/media/:id', async (req, res) => {
  try {
    const record = await prisma.media.findUnique({ where: { id: req.params.id } });
    if (!record) {
      res.status(404).json({ error: 'Media item not found' });
      return;
    }

    const inUseCount = await prisma.article.count({
      where: {
        OR: [
          { featuredImageUrl: record.secureUrl },
          { ogImageUrl: record.secureUrl },
          { contentHtml: { contains: record.secureUrl } },
        ],
      },
    });

    if (inUseCount > 0 && req.query.force !== 'true') {
      res.status(409).json({
        error: `This image is referenced by ${inUseCount} article(s). Remove it from articles or confirm force delete.`,
        inUseCount,
      });
      return;
    }

    if (isCloudinaryConfigured() && !record.publicId.startsWith('local-seed/')) {
      await deleteFromCloudinary(record.publicId);
    }

    await prisma.media.delete({ where: { id: record.id } });
    res.json({ ok: true });
  } catch (err) {
    console.error('[Media Delete]', err);
    res.status(500).json({ error: 'Failed to delete media item' });
  }
});

// ---------------------------------------------------------------------------
// VIDEOS MANAGEMENT (YOUTUBE)
// ---------------------------------------------------------------------------
const videoSchema = z.object({
  title: z.string().trim().min(2).max(200),
  youtubeUrl: z.string().trim().url('Valid YouTube URL is required'),
  thumbnailUrl: z.string().trim().url().optional(),
  description: z.string().trim().max(500).optional().nullable(),
  categoryLabel: z.string().trim().max(60).optional().default('Exclusive Video'),
  duration: z.string().trim().max(20).optional().nullable(),
  isFeatured: z.boolean().optional().default(false),
  sortOrder: z.number().int().min(0).optional().default(0),
});

function extractYoutubeId(url: string): string | null {
  const patterns = [
    /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/|youtube\.com\/shorts\/)([A-Za-z0-9_-]{11})/,
  ];
  for (const regex of patterns) {
    const m = url.match(regex);
    if (m?.[1]) return m[1];
  }
  return null;
}

adminRouter.get('/videos', async (_req, res) => {
  try {
    const videos = await prisma.video.findMany({
      orderBy: [{ isFeatured: 'desc' }, { sortOrder: 'asc' }, { publishedAt: 'desc' }],
    });
    res.json({
      videos,
      youtubeApiConfigured: Boolean(
        env.youtube.apiKey && (env.youtube.channelId || env.youtube.channelHandle),
      ),
    });
  } catch (err) {
    console.error('[Admin Videos List]', err);
    res.status(500).json({ error: 'Failed to load videos' });
  }
});

adminRouter.post('/videos', async (req, res) => {
  try {
    const parsed = videoSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid video details' });
      return;
    }

    const youtubeId = extractYoutubeId(parsed.data.youtubeUrl);
    if (!youtubeId) {
      res.status(400).json({ error: 'Could not extract a valid 11-character YouTube Video ID' });
      return;
    }

    const thumbnailUrl =
      parsed.data.thumbnailUrl || `https://i.ytimg.com/vi/${youtubeId}/hqdefault.jpg`;

    const video = await prisma.video.upsert({
      where: { youtubeId },
      create: {
        title: sanitizePlainText(parsed.data.title),
        youtubeId,
        youtubeUrl: `https://www.youtube.com/watch?v=${youtubeId}`,
        thumbnailUrl,
        description: parsed.data.description ? sanitizePlainText(parsed.data.description) : null,
        categoryLabel: sanitizePlainText(parsed.data.categoryLabel),
        duration: parsed.data.duration || null,
        isFeatured: parsed.data.isFeatured,
        sortOrder: parsed.data.sortOrder,
      },
      update: {
        title: sanitizePlainText(parsed.data.title),
        thumbnailUrl,
        description: parsed.data.description ? sanitizePlainText(parsed.data.description) : null,
        categoryLabel: sanitizePlainText(parsed.data.categoryLabel),
        duration: parsed.data.duration || null,
        isFeatured: parsed.data.isFeatured,
        sortOrder: parsed.data.sortOrder,
      },
    });

    res.status(201).json({ video });
  } catch (err) {
    console.error('[Video Create]', err);
    res.status(500).json({ error: 'Failed to save video' });
  }
});

adminRouter.patch('/videos/:id', async (req, res) => {
  try {
    const parsed = videoSchema.partial().safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid video update' });
      return;
    }
    const updated = await prisma.video.update({
      where: { id: req.params.id },
      data: {
        ...(parsed.data.title ? { title: sanitizePlainText(parsed.data.title) } : {}),
        ...(parsed.data.description !== undefined
          ? { description: parsed.data.description ? sanitizePlainText(parsed.data.description) : null }
          : {}),
        ...(parsed.data.categoryLabel
          ? { categoryLabel: sanitizePlainText(parsed.data.categoryLabel) }
          : {}),
        ...(parsed.data.isFeatured !== undefined ? { isFeatured: parsed.data.isFeatured } : {}),
        ...(parsed.data.sortOrder !== undefined ? { sortOrder: parsed.data.sortOrder } : {}),
      },
    });
    res.json({ video: updated });
  } catch (err) {
    console.error('[Video Update]', err);
    res.status(500).json({ error: 'Failed to update video' });
  }
});

adminRouter.delete('/videos/:id', async (req, res) => {
  try {
    await prisma.video.delete({ where: { id: req.params.id } });
    res.json({ ok: true });
  } catch (err) {
    console.error('[Video Delete]', err);
    res.status(500).json({ error: 'Failed to delete video' });
  }
});

adminRouter.post('/videos/sync-youtube', async (_req, res) => {
  if (!env.youtube.apiKey || (!env.youtube.channelId && !env.youtube.channelHandle)) {
    res.status(503).json({
      error:
        'YOUTUBE_API_KEY and either YOUTUBE_CHANNEL_ID or YOUTUBE_CHANNEL_HANDLE must be configured in environment variables to auto-sync videos from YouTube Data API v3.',
    });
    return;
  }

  try {
    let channelId = env.youtube.channelId;
    if (!channelId && env.youtube.channelHandle) {
      const handleUrl = new URL('https://www.googleapis.com/youtube/v3/channels');
      handleUrl.searchParams.set('part', 'id');
      handleUrl.searchParams.set('forHandle', env.youtube.channelHandle.replace(/^@/, ''));
      handleUrl.searchParams.set('key', env.youtube.apiKey);
      const chRes = await fetch(handleUrl.toString());
      if (chRes.ok) {
        const chPayload = (await chRes.json()) as { items?: Array<{ id?: string }> };
        channelId = chPayload.items?.[0]?.id || '';
      }
    }

    if (!channelId) {
      res.status(502).json({ error: 'Could not resolve YouTube channel ID from handle' });
      return;
    }

    const apiUrl = new URL('https://www.googleapis.com/youtube/v3/search');
    apiUrl.searchParams.set('part', 'snippet');
    apiUrl.searchParams.set('channelId', channelId);
    apiUrl.searchParams.set('maxResults', '10');
    apiUrl.searchParams.set('order', 'date');
    apiUrl.searchParams.set('type', 'video');
    apiUrl.searchParams.set('key', env.youtube.apiKey);

    const response = await fetch(apiUrl.toString());
    if (!response.ok) {
      res.status(502).json({ error: 'YouTube Data API returned an error' });
      return;
    }

    const payload = (await response.json()) as {
      items?: Array<{
        id?: { videoId?: string };
        snippet?: {
          title?: string;
          description?: string;
          publishedAt?: string;
          thumbnails?: { high?: { url?: string }; medium?: { url?: string } };
        };
      }>;
    };

    let syncedCount = 0;
    for (const item of payload.items || []) {
      const videoId = item.id?.videoId;
      if (!videoId) continue;
      await prisma.video.upsert({
        where: { youtubeId: videoId },
        create: {
          title: item.snippet?.title || 'Telly Shine Video',
          youtubeId: videoId,
          youtubeUrl: `https://www.youtube.com/watch?v=${videoId}`,
          thumbnailUrl:
            item.snippet?.thumbnails?.high?.url ||
            item.snippet?.thumbnails?.medium?.url ||
            `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
          description: item.snippet?.description?.slice(0, 400) || null,
          categoryLabel: 'Official YouTube',
          publishedAt: item.snippet?.publishedAt ? new Date(item.snippet.publishedAt) : new Date(),
        },
        update: {
          title: item.snippet?.title || 'Telly Shine Video',
          thumbnailUrl:
            item.snippet?.thumbnails?.high?.url ||
            `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
        },
      });
      syncedCount += 1;
    }

    res.json({ syncedCount });
  } catch (err) {
    console.error('[YouTube Sync]', err);
    res.status(500).json({ error: 'Failed to sync videos from YouTube' });
  }
});

// ---------------------------------------------------------------------------
// COMMENTS MODERATION
// ---------------------------------------------------------------------------
adminRouter.get('/comments', async (req, res) => {
  try {
    const status = typeof req.query.status === 'string' ? req.query.status.toUpperCase() : '';
    const where: Prisma.CommentWhereInput = ['PENDING', 'APPROVED', 'REJECTED', 'SPAM'].includes(
      status,
    )
      ? { status: status as 'PENDING' | 'APPROVED' | 'REJECTED' | 'SPAM' }
      : {};

    const comments = await prisma.comment.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: 100,
      include: {
        article: {
          select: { id: true, title: true, slug: true, category: { select: { slug: true } } },
        },
      },
    });
    res.json({ comments });
  } catch (err) {
    console.error('[Admin Comments List]', err);
    res.status(500).json({ error: 'Failed to load comments' });
  }
});

adminRouter.patch('/comments/:id', async (req, res) => {
  try {
    const status = typeof req.body.status === 'string' ? req.body.status.toUpperCase() : '';
    if (!['PENDING', 'APPROVED', 'REJECTED', 'SPAM'].includes(status)) {
      res.status(400).json({ error: 'Invalid comment status' });
      return;
    }
    const comment = await prisma.comment.update({
      where: { id: req.params.id },
      data: { status: status as 'PENDING' | 'APPROVED' | 'REJECTED' | 'SPAM' },
    });
    res.json({ comment });
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2025') {
      res.status(404).json({ error: 'Comment not found' });
      return;
    }
    console.error('[Admin Comment Update]', err);
    res.status(500).json({ error: 'Failed to update comment' });
  }
});

adminRouter.delete('/comments/:id', async (req, res) => {
  try {
    await prisma.comment.delete({ where: { id: req.params.id } });
    res.json({ ok: true });
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2025') {
      res.status(404).json({ error: 'Comment not found' });
      return;
    }
    console.error('[Admin Comment Delete]', err);
    res.status(500).json({ error: 'Failed to delete comment' });
  }
});

// ---------------------------------------------------------------------------
// NEWSLETTER & CONTACT MESSAGES
// ---------------------------------------------------------------------------
function escapeCsvCell(value: string): string {
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return `"${safe.replace(/"/g, '""')}"`;
}

adminRouter.get('/newsletter', async (req, res) => {
  try {
    const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    const where: Prisma.NewsletterSubscriberWhereInput = q
      ? { email: { contains: q, mode: 'insensitive' } }
      : {};

    const subscribers = await prisma.newsletterSubscriber.findMany({
      where,
      orderBy: { subscribedAt: 'desc' },
    });
    res.json({ subscribers });
  } catch (err) {
    console.error('[Admin Newsletter List]', err);
    res.status(500).json({ error: 'Failed to load newsletter subscribers' });
  }
});

adminRouter.get('/newsletter/export', async (_req, res) => {
  try {
    const subscribers = await prisma.newsletterSubscriber.findMany({
      where: { status: 'ACTIVE' },
      orderBy: { subscribedAt: 'desc' },
    });
    const lines = [
      'email,status,source,subscribedAt',
      ...subscribers.map((s) =>
        [
          escapeCsvCell(s.email),
          escapeCsvCell(s.status),
          escapeCsvCell(s.source),
          escapeCsvCell(s.subscribedAt.toISOString()),
        ].join(','),
      ),
    ];
    res
      .setHeader('Content-Type', 'text/csv; charset=utf-8')
      .setHeader('Content-Disposition', 'attachment; filename="telly-shine-subscribers.csv"')
      .send(lines.join('\n'));
  } catch (err) {
    console.error('[Admin Newsletter Export]', err);
    res.status(500).json({ error: 'Failed to export subscribers' });
  }
});

adminRouter.patch('/newsletter/:id', async (req, res) => {
  try {
    const status = req.body.status === 'ACTIVE' || req.body.status === 'UNSUBSCRIBED' ? req.body.status : null;
    if (!status) {
      res.status(400).json({ error: 'Valid subscriber status (ACTIVE or UNSUBSCRIBED) is required' });
      return;
    }
    const id = String(req.params.id);
    const subscriber = await prisma.newsletterSubscriber.update({
      where: { id },
      data: { status },
    });
    res.json({ subscriber });
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2025') {
      res.status(404).json({ error: 'Subscriber not found' });
      return;
    }
    console.error('[Admin Newsletter Update]', err);
    res.status(500).json({ error: 'Failed to update subscriber' });
  }
});

adminRouter.delete('/newsletter/:id', requireRole('ADMIN'), async (req, res) => {
  try {
    const id = String(req.params.id);
    await prisma.newsletterSubscriber.delete({ where: { id } });
    res.json({ ok: true });
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2025') {
      res.status(404).json({ error: 'Subscriber not found' });
      return;
    }
    console.error('[Admin Newsletter Delete]', err);
    res.status(500).json({ error: 'Failed to delete subscriber' });
  }
});

adminRouter.get('/contacts', async (_req, res) => {
  try {
    const messages = await prisma.contactMessage.findMany({
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
    res.json({ messages });
  } catch (err) {
    console.error('[Admin Contacts List]', err);
    res.status(500).json({ error: 'Failed to load contact inquiries' });
  }
});

adminRouter.patch('/contacts/:id', async (req, res) => {
  try {
    const isRead = Boolean(req.body.isRead);
    const message = await prisma.contactMessage.update({
      where: { id: req.params.id },
      data: { isRead },
    });
    res.json({ message });
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2025') {
      res.status(404).json({ error: 'Inquiry not found' });
      return;
    }
    console.error('[Admin Contact Update]', err);
    res.status(500).json({ error: 'Failed to update inquiry' });
  }
});

adminRouter.delete('/contacts/:id', requireRole('ADMIN'), async (req, res) => {
  try {
    const id = String(req.params.id);
    await prisma.contactMessage.delete({ where: { id } });
    res.json({ ok: true });
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2025') {
      res.status(404).json({ error: 'Inquiry not found' });
      return;
    }
    console.error('[Admin Contact Delete]', err);
    res.status(500).json({ error: 'Failed to delete inquiry' });
  }
});

// ---------------------------------------------------------------------------
// USERS & ROLES (ADMIN ONLY)
// ---------------------------------------------------------------------------
const createUserSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().email(),
  password: z
    .string()
    .min(10, 'Password must be at least 10 characters')
    .regex(/[A-Z]/, 'Include an uppercase letter')
    .regex(/[a-z]/, 'Include a lowercase letter')
    .regex(/[0-9]/, 'Include a number'),
  role: z.enum(['ADMIN', 'EDITOR']).default('EDITOR'),
  bio: z.string().trim().max(400).optional().nullable(),
});

adminRouter.get('/users', requireRole('ADMIN'), async (_req, res) => {
  try {
    const users = await prisma.user.findMany({
      orderBy: { createdAt: 'asc' },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        isActive: true,
        bio: true,
        lastLoginAt: true,
        createdAt: true,
        _count: { select: { articles: true } },
      },
    });
    res.json({ users });
  } catch (err) {
    console.error('[Admin Users List]', err);
    res.status(500).json({ error: 'Failed to load users' });
  }
});

adminRouter.post('/users', requireRole('ADMIN'), async (req, res) => {
  try {
    const parsed = createUserSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid user data' });
      return;
    }

    const email = parsed.data.email.toLowerCase();
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      res.status(409).json({ error: 'A user with this email already exists' });
      return;
    }

    const user = await prisma.user.create({
      data: {
        name: sanitizePlainText(parsed.data.name),
        email,
        passwordHash: await hashPassword(parsed.data.password),
        role: parsed.data.role,
        bio: parsed.data.bio ? sanitizePlainText(parsed.data.bio) : null,
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        isActive: true,
        createdAt: true,
      },
    });

    await logActivity({
      userId: req.user!.id,
      action: 'USER_CREATED',
      entityType: 'User',
      entityId: user.id,
      summary: `Created ${user.role} account for ${user.email}`,
    });

    res.status(201).json({ user });
  } catch (err) {
    console.error('[User Create]', err);
    res.status(500).json({ error: 'Failed to create user' });
  }
});

adminRouter.patch('/users/:id', requireRole('ADMIN'), async (req, res) => {
  try {
    const id = String(req.params.id);
    const target = await prisma.user.findUnique({ where: { id } });
    if (!target) {
      res.status(404).json({ error: 'User not found' });
      return;
    }

    const role =
      req.body.role === 'ADMIN' || req.body.role === 'EDITOR' ? req.body.role : target.role;
    const isActive =
      typeof req.body.isActive === 'boolean' ? req.body.isActive : target.isActive;

    // Prevent locking out the last active ADMIN
    if (target.role === 'ADMIN' && (role !== 'ADMIN' || !isActive)) {
      const otherActiveAdmins = await prisma.user.count({
        where: { role: 'ADMIN', isActive: true, id: { not: target.id } },
      });
      if (otherActiveAdmins === 0) {
        res.status(409).json({ error: 'Cannot deactivate or demote the last active administrator' });
        return;
      }
    }

    const data: Prisma.UserUpdateInput = {
      role,
      isActive,
      ...(typeof req.body.name === 'string' && req.body.name.trim()
        ? { name: sanitizePlainText(req.body.name) }
        : {}),
    };

    if (typeof req.body.newPassword === 'string' && req.body.newPassword.length >= 10) {
      data.passwordHash = await hashPassword(req.body.newPassword);
    }

    const updated = await prisma.user.update({
      where: { id: target.id },
      data,
      select: { id: true, name: true, email: true, role: true, isActive: true },
    });

    res.json({ user: updated });
  } catch (err) {
    console.error('[User Update]', err);
    res.status(500).json({ error: 'Failed to update user' });
  }
});

adminRouter.delete('/users/:id', requireRole('ADMIN'), async (req, res) => {
  try {
    const id = String(req.params.id);
    if (id === req.user!.id) {
      res.status(400).json({ error: 'You cannot delete your own active account' });
      return;
    }
    const articleCount = await prisma.article.count({ where: { authorId: id } });
    if (articleCount > 0) {
      res.status(409).json({
        error: `User has ${articleCount} authored article(s). Deactivate the account instead of deleting.`,
      });
      return;
    }
    await prisma.user.delete({ where: { id } });
    res.json({ ok: true });
  } catch (err) {
    console.error('[Admin User Delete]', err);
    res.status(500).json({ error: 'Failed to delete user' });
  }
});

// ---------------------------------------------------------------------------
// SITE SETTINGS (ADMIN ONLY)
// ---------------------------------------------------------------------------
adminRouter.get('/settings', requireRole('ADMIN'), async (_req, res) => {
  try {
    const settings = await prisma.siteSetting.findMany({ orderBy: { key: 'asc' } });
    res.json({ settings });
  } catch (err) {
    console.error('[Admin Settings Get]', err);
    res.status(500).json({ error: 'Failed to load site settings' });
  }
});

adminRouter.put('/settings', requireRole('ADMIN'), async (req, res) => {
  try {
    const entries = req.body?.settings;
    if (!entries || typeof entries !== 'object') {
      res.status(400).json({ error: 'Settings object is required' });
      return;
    }

    const allowedKeys = new Set([
      'site_name',
      'tagline',
      'youtube_url',
      'instagram_url',
      'facebook_url',
      'whatsapp_number',
      'default_seo_title',
      'default_meta_description',
      'breaking_banner_enabled',
    ]);

    for (const [key, rawValue] of Object.entries(entries)) {
      if (!allowedKeys.has(key) || typeof rawValue !== 'string') continue;
      await prisma.siteSetting.upsert({
        where: { key },
        create: { key, value: sanitizePlainText(rawValue), group: 'general' },
        update: { value: sanitizePlainText(rawValue) },
      });
    }

    await logActivity({
      userId: req.user!.id,
      action: 'SETTINGS_UPDATED',
      entityType: 'SiteSetting',
      summary: `${req.user!.name} updated site settings`,
    });

    const settings = await prisma.siteSetting.findMany({ orderBy: { key: 'asc' } });
    res.json({ settings });
  } catch (err) {
    console.error('[Settings Update]', err);
    res.status(500).json({ error: 'Failed to update settings' });
  }
});
