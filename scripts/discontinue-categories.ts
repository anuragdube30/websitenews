import dotenv from 'dotenv';
import { prisma } from '../server/lib/prisma.js';
import { discontinuedCategoryCondition } from '../server/lib/categories.js';

dotenv.config();

/**
 * Non-destructive migration script to retire the Spoilers and Written Updates categories:
 * - Marks matching categories (and their child categories) hidden from navigation (`showInNav: false`)
 * - Archives all articles assigned to them (`status: 'ARCHIVED'`) and clears featured/trending/breaking/schedule flags
 * - Updates the default SEO meta description setting if it still references the discontinued categories
 * - Preserves all database records without hard-deleting any rows
 */
async function main() {
  console.log('Archiving discontinued categories (Spoilers & Written Updates)...');

  const discontinuedCategories = await prisma.category.findMany({
    where: discontinuedCategoryCondition,
    select: { id: true, name: true, slug: true },
  });

  if (discontinuedCategories.length === 0) {
    console.log('No discontinued categories found in database.');
  } else {
    const ids = discontinuedCategories.map((c) => c.id);

    const updatedCats = await prisma.category.updateMany({
      where: { id: { in: ids } },
      data: { showInNav: false },
    });

    const archivedArticles = await prisma.article.updateMany({
      where: { categoryId: { in: ids } },
      data: {
        status: 'ARCHIVED',
        isFeatured: false,
        isTrending: false,
        isBreaking: false,
        scheduledFor: null,
      },
    });

    await prisma.activityLog.create({
      data: {
        action: 'CATEGORIES_DISCONTINUED',
        entityType: 'Category',
        summary: `Discontinued ${updatedCats.count} category record(s) (${discontinuedCategories
          .map((c) => c.slug)
          .join(', ')}) and archived ${archivedArticles.count} article(s).`,
      },
    });

    console.log(
      `Updated ${updatedCats.count} category record(s) and archived ${archivedArticles.count} article(s).`,
    );
  }

  const cleanMetaDescription =
    'TELLY SHINE ENTERTAINMENT — Indian Television Serials, Upcoming Episodes, Exclusive BTS, Celebrity Interviews, Bollywood & Entertainment News.';

  const metaSetting = await prisma.siteSetting.findUnique({
    where: { key: 'default_meta_description' },
  });

  if (metaSetting && /spoiler|written\s*update/i.test(metaSetting.value)) {
    await prisma.siteSetting.update({
      where: { key: 'default_meta_description' },
      data: { value: cleanMetaDescription },
    });
    console.log('Updated default_meta_description setting.');
  }

  console.log('Non-destructive discontinuation complete.');
}

main()
  .catch((err) => {
    console.error('Discontinuation script failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
