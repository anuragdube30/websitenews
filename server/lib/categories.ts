import type { Prisma } from '@prisma/client';

/**
 * Permanently discontinued category slugs (including legacy child slugs of Written Updates).
 * Articles assigned to these categories are archived/unpublished and must never appear publicly.
 */
export const DISCONTINUED_CATEGORY_SLUGS = [
  'spoilers',
  'spoiler',
  'written-updates',
  'written-update',
  'today-episode-highlights',
  'weekly-recaps',
] as const;

export const DISCONTINUED_TAG_SLUGS = [
  'spoilers',
  'spoiler',
  'written-updates',
  'written-update',
] as const;

const DISCONTINUED_CATEGORY_NAMES = [
  'spoilers',
  'spoiler',
  'written updates',
  'written update',
];

export function isDiscontinuedCategorySlug(slug: string | null | undefined): boolean {
  if (!slug) return false;
  return (DISCONTINUED_CATEGORY_SLUGS as readonly string[]).includes(slug.trim().toLowerCase());
}

export function isDiscontinuedCategoryName(name: string | null | undefined): boolean {
  if (!name) return false;
  const normalized = name.trim().toLowerCase().replace(/\s+/g, ' ');
  return DISCONTINUED_CATEGORY_NAMES.includes(normalized);
}

export function isDiscontinuedTagSlug(slug: string | null | undefined): boolean {
  if (!slug) return false;
  return (DISCONTINUED_TAG_SLUGS as readonly string[]).includes(slug.trim().toLowerCase());
}

export function isDiscontinuedPath(pathname: string): boolean {
  const firstSegment = pathname.replace(/^\/+/, '').split('/')[0]?.toLowerCase() || '';
  return isDiscontinuedCategorySlug(firstSegment);
}

export function isDiscontinuedCategoryRecord(category: {
  slug: string;
  name?: string;
  parent?: { slug: string; name?: string } | null;
}): boolean {
  return (
    isDiscontinuedCategorySlug(category.slug) ||
    isDiscontinuedCategoryName(category.name) ||
    Boolean(category.parent && isDiscontinuedCategoryRecord(category.parent))
  );
}

export const discontinuedCategoryCondition: Prisma.CategoryWhereInput = {
  OR: [
    { slug: { in: [...DISCONTINUED_CATEGORY_SLUGS] } },
    { name: { equals: 'Spoilers', mode: 'insensitive' } },
    { name: { equals: 'Spoiler', mode: 'insensitive' } },
    { name: { equals: 'Written Updates', mode: 'insensitive' } },
    { name: { equals: 'Written Update', mode: 'insensitive' } },
    { parent: { slug: { in: [...DISCONTINUED_CATEGORY_SLUGS] } } },
  ],
};

export const activeCategoryWhere: Prisma.CategoryWhereInput = {
  NOT: discontinuedCategoryCondition,
};
