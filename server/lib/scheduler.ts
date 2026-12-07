import { prisma } from './prisma.js';
import { activeCategoryWhere } from './categories.js';

let lastCheckAt = 0;

/**
 * Publishes any SCHEDULED articles whose scheduledFor timestamp has passed,
 * excluding articles in discontinued categories.
 * Throttled to avoid unnecessary write queries on every single read request.
 */
export async function publishDueScheduledArticles(force = false): Promise<number> {
  const nowMs = Date.now();
  if (!force && nowMs - lastCheckAt < 15_000) {
    return 0;
  }
  lastCheckAt = nowMs;

  try {
    const now = new Date();
    const dueArticles = await prisma.article.findMany({
      where: {
        status: 'SCHEDULED',
        scheduledFor: { lte: now },
        category: activeCategoryWhere,
      },
      select: { id: true, title: true, scheduledFor: true },
    });

    if (dueArticles.length === 0) {
      return 0;
    }

    const result = await prisma.article.updateMany({
      where: {
        id: { in: dueArticles.map((a) => a.id) },
        status: 'SCHEDULED',
      },
      data: {
        status: 'PUBLISHED',
        publishedAt: now,
      },
    });

    if (result.count > 0) {
      await prisma.activityLog.create({
        data: {
          action: 'AUTO_PUBLISH_SCHEDULED',
          entityType: 'Article',
          summary: `Automatically published ${result.count} scheduled article(s): ${dueArticles
            .map((a) => a.title)
            .join(', ')}`,
        },
      });
    }

    return result.count;
  } catch (err) {
    console.error('[Scheduler] Failed to process scheduled articles:', err);
    return 0;
  }
}
