export type UserRole = 'ADMIN' | 'EDITOR';
export type ArticleStatus = 'DRAFT' | 'SCHEDULED' | 'PUBLISHED' | 'ARCHIVED';
export type CommentStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'SPAM';

export interface TagItem {
  id: string;
  name: string;
  slug: string;
  _count?: { articles: number };
}

export interface CategoryNode {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  parentId?: string | null;
  sortOrder: number;
  showInNav?: boolean;
  children?: Array<{
    id: string;
    name: string;
    slug: string;
    description?: string | null;
  }>;
  _count?: { articles: number };
}

export interface ArticleSummary {
  id: string;
  title: string;
  slug: string;
  subtitle?: string | null;
  excerpt: string;
  featuredImageUrl?: string | null;
  featuredImageAlt?: string | null;
  videoUrl?: string | null;
  isFeatured: boolean;
  isTrending: boolean;
  isBreaking: boolean;
  viewsCount: number;
  readingTimeMinutes: number;
  publishedAt?: string | null;
  category: {
    id: string;
    name: string;
    slug: string;
  };
  author: {
    id: string;
    name: string;
    avatarUrl?: string | null;
  };
  tags: TagItem[];
}

export interface GalleryImage {
  url: string;
  alt: string;
  caption: string;
}

export interface PublicComment {
  id: string;
  authorName: string;
  content: string;
  createdAt: string;
}

export interface ArticleDetail extends ArticleSummary {
  contentHtml: string;
  featuredImageCaption?: string | null;
  galleryJson?: GalleryImage[] | null;
  seoTitle?: string | null;
  metaDescription?: string | null;
  canonicalUrl?: string | null;
  ogImageUrl?: string | null;
  createdAt: string;
  updatedAt: string;
  author: {
    id: string;
    name: string;
    avatarUrl?: string | null;
    bio?: string | null;
  };
  comments: PublicComment[];
}

export interface VideoItem {
  id: string;
  title: string;
  youtubeId: string;
  youtubeUrl: string;
  thumbnailUrl: string;
  description?: string | null;
  categoryLabel: string;
  duration?: string | null;
  isFeatured: boolean;
  publishedAt: string;
}

export interface HomePayload {
  breakingNews: ArticleSummary[];
  heroArticles: ArticleSummary[];
  sideFeatureArticles: ArticleSummary[];
  latestArticles: ArticleSummary[];
  trendingArticles: ArticleSummary[];
  tvSerialArticles: ArticleSummary[];
  upcomingEpisodesArticles: ArticleSummary[];
  btsArticles: ArticleSummary[];
  interviewsArticles: ArticleSummary[];
  bollywoodArticles: ArticleSummary[];
  exclusiveVideoArticles: ArticleSummary[];
  videos: VideoItem[];
  categories: CategoryNode[];
  settings: Record<string, string>;
}

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  avatarUrl?: string | null;
  bio?: string | null;
  lastLoginAt?: string | null;
}

export interface MediaAsset {
  id: string;
  publicId: string;
  url: string;
  secureUrl: string;
  filename: string;
  format?: string | null;
  width?: number | null;
  height?: number | null;
  bytes?: number | null;
  altText?: string | null;
  caption?: string | null;
  folder: string;
  createdAt: string;
  uploadedBy?: { name: string } | null;
}
