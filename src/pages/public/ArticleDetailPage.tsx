import React, { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import DOMPurify from 'dompurify';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Check,
  Clock,
  Eye,
  MessageSquare,
  Share2,
  Tag as TagIcon,
  User,
} from 'lucide-react';
import { apiFetch, ApiError, formatDate, formatViews } from '@/lib/api';
import { BRAND } from '@/lib/constants';
import { PublicLayout } from '@/components/PublicLayout';
import { SEOHead } from '@/components/SEOHead';
import { ArticleCard } from '@/components/ArticleCard';
import { NewsletterWidget } from '@/components/NewsletterWidget';
import type { ArticleDetail, ArticleSummary } from '@/types';

interface ArticleDetailResponse {
  article: ArticleDetail;
  relatedArticles: ArticleSummary[];
  previousArticle: {
    title: string;
    slug: string;
    category: { slug: string; name: string };
  } | null;
  nextArticle: {
    title: string;
    slug: string;
    category: { slug: string; name: string };
  } | null;
}

function getYoutubeEmbedUrl(url?: string | null): string | null {
  if (!url) return null;
  const m = url.match(
    /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/|youtube\.com\/shorts\/)([A-Za-z0-9_-]{11})/,
  );
  return m?.[1] ? `https://www.youtube-nocookie.com/embed/${m[1]}` : null;
}

export function ArticleDetailPage() {
  const { categorySlug, articleSlug } = useParams();
  const [payload, setPayload] = useState<ArticleDetailResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [copied, setCopied] = useState(false);

  // Comment form state
  const [authorName, setAuthorName] = useState('');
  const [authorEmail, setAuthorEmail] = useState('');
  const [commentBody, setCommentBody] = useState('');
  const [commentStatus, setCommentStatus] = useState<'idle' | 'submitting' | 'success' | 'error'>(
    'idle',
  );
  const [commentMessage, setCommentMessage] = useState('');

  useEffect(() => {
    if (!categorySlug || !articleSlug) return;
    let active = true;
    setLoading(true);
    setNotFound(false);

    apiFetch<ArticleDetailResponse>(`/api/public/articles/${categorySlug}/${articleSlug}`)
      .then((res) => {
        if (active) setPayload(res);
      })
      .catch((err) => {
        if (active && (err?.status === 404 || err?.status === 410)) setNotFound(true);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [categorySlug, articleSlug]);

  const sanitizedHtml = useMemo(() => {
    if (!payload?.article?.contentHtml) return '';
    return DOMPurify.sanitize(payload.article.contentHtml, {
      ADD_TAGS: ['iframe'],
      ADD_ATTR: ['allow', 'allowfullscreen', 'frameborder', 'target', 'rel'],
    });
  }, [payload?.article?.contentHtml]);

  const handleCopyShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleCommentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payload?.article) return;

    setCommentStatus('submitting');
    setCommentMessage('');
    try {
      const res = await apiFetch<{ message: string }>(
        `/api/public/articles/${payload.article.id}/comments`,
        {
          method: 'POST',
          body: JSON.stringify({
            authorName,
            authorEmail,
            content: commentBody,
          }),
        },
      );
      setCommentStatus('success');
      setCommentMessage(res.message);
      setAuthorName('');
      setAuthorEmail('');
      setCommentBody('');
    } catch (err) {
      setCommentStatus('error');
      setCommentMessage(
        err instanceof ApiError ? err.message : 'Unable to submit comment.',
      );
    }
  };

  if (loading) {
    return (
      <PublicLayout>
        <div className="max-w-4xl mx-auto px-4 py-12 animate-pulse space-y-6">
          <div className="h-8 w-2/3 rounded bg-neutral-200 dark:bg-[#1C1C1C]" />
          <div className="h-96 rounded-2xl bg-neutral-200 dark:bg-[#1C1C1C]" />
          <div className="h-40 rounded-xl bg-neutral-200 dark:bg-[#1C1C1C]" />
        </div>
      </PublicLayout>
    );
  }

  if (notFound || !payload?.article) {
    return (
      <PublicLayout>
        <SEOHead title="Article Not Found" noIndex />
        <div className="max-w-2xl mx-auto px-4 py-20 text-center">
          <h1 className="font-editorial text-3xl font-bold mb-3">Story Not Found</h1>
          <p className="text-sm text-neutral-600 dark:text-[#B8B8B8] mb-6">
            The article you requested may have been moved, archived, or is not published yet.
          </p>
          <Link
            to="/"
            className="inline-block px-6 py-3 rounded-lg bg-[#FFB52E] text-[#0B0B0B] text-sm font-bold"
          >
            Return to Homepage
          </Link>
        </div>
      </PublicLayout>
    );
  }

  const { article, relatedArticles, previousArticle, nextArticle } = payload;
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const articleUrl = origin
    ? `${origin}/${article.category.slug}/${article.slug}`
    : `/${article.category.slug}/${article.slug}`;
  const youtubeEmbed = getYoutubeEmbedUrl(article.videoUrl);

  const jsonLd = [
    {
      '@context': 'https://schema.org',
      '@type': 'NewsArticle',
      headline: article.seoTitle || article.title,
      description: article.metaDescription || article.excerpt,
      image: article.ogImageUrl || article.featuredImageUrl || undefined,
      datePublished: article.publishedAt || article.createdAt,
      dateModified: article.updatedAt,
      author: {
        '@type': 'Person',
        name: article.author.name,
      },
      publisher: {
        '@type': 'Organization',
        name: BRAND.name,
        logo: {
          '@type': 'ImageObject',
          url: origin ? `${origin}/images/ts-logo.svg` : '/images/ts-logo.svg',
        },
      },
      mainEntityOfPage: articleUrl,
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: origin ? `${origin}/` : '/' },
        {
          '@type': 'ListItem',
          position: 2,
          name: article.category.name,
          item: origin ? `${origin}/${article.category.slug}` : `/${article.category.slug}`,
        },
        { '@type': 'ListItem', position: 3, name: article.title, item: articleUrl },
      ],
    },
  ];

  return (
    <PublicLayout>
      <SEOHead
        title={article.seoTitle || article.title}
        description={article.metaDescription || article.excerpt}
        canonicalPath={article.canonicalUrl || `/${article.category.slug}/${article.slug}`}
        ogType="article"
        ogImage={article.ogImageUrl || article.featuredImageUrl || '/images/editorial-tv-serial.svg'}
        publishedTime={article.publishedAt}
        modifiedTime={article.updatedAt}
        authorName={article.author.name}
        jsonLd={jsonLd}
      />

      <article className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        {/* Breadcrumb */}
        <nav aria-label="Breadcrumb" className="text-xs text-neutral-500 dark:text-[#B8B8B8] mb-5">
          <ol className="flex flex-wrap items-center gap-1.5">
            <li>
              <Link to="/" className="hover:text-[#FFB52E]">
                Home
              </Link>
            </li>
            <li>/</li>
            <li>
              <Link
                to={`/${article.category.slug}`}
                className="text-[#D98200] dark:text-[#FFB52E] font-semibold hover:underline"
              >
                {article.category.name}
              </Link>
            </li>
            <li>/</li>
            <li className="truncate max-w-xs sm:max-w-md">{article.title}</li>
          </ol>
        </nav>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* MAIN ARTICLE COLUMN */}
          <div className="lg:col-span-8">
            <div className="mb-4 flex flex-wrap items-center gap-2">
              <Link
                to={`/${article.category.slug}`}
                className="px-3 py-1 rounded-md text-xs font-extrabold uppercase tracking-wide bg-[#FFB52E] text-[#0B0B0B]"
              >
                {article.category.name}
              </Link>
              {article.isBreaking && (
                <span className="px-2.5 py-1 rounded-md text-xs font-bold uppercase bg-[#F23559] text-white">
                  Breaking
                </span>
              )}
            </div>

            <h1 className="font-editorial text-2xl sm:text-4xl font-bold leading-tight text-neutral-900 dark:text-white">
              {article.title}
            </h1>

            {article.subtitle && (
              <p className="mt-3 text-base sm:text-lg text-neutral-600 dark:text-[#B8B8B8] leading-relaxed">
                {article.subtitle}
              </p>
            )}

            {/* Metadata row */}
            <div className="mt-5 py-3.5 border-y border-neutral-200 dark:border-white/10 flex flex-wrap items-center justify-between gap-3 text-xs text-neutral-600 dark:text-[#B8B8B8]">
              <div className="flex flex-wrap items-center gap-4">
                <span className="inline-flex items-center gap-1.5 font-semibold text-neutral-900 dark:text-white">
                  <User className="w-4 h-4 text-[#FFB52E]" />
                  {article.author.name}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5 text-[#FFB52E]" />
                  Published: {formatDate(article.publishedAt)}
                </span>
                <span className="inline-flex items-center gap-1">
                  Updated: {formatDate(article.updatedAt)}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5 text-[#FFB52E]" />
                  {article.readingTimeMinutes} min read
                </span>
                <span className="inline-flex items-center gap-1">
                  <Eye className="w-3.5 h-3.5 text-[#FFB52E]" />
                  {formatViews(article.viewsCount)} views
                </span>
              </div>

              {/* Social Share */}
              <div className="flex items-center gap-2">
                <a
                  href={`https://wa.me/?text=${encodeURIComponent(`${article.title} ${articleUrl}`)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-2.5 py-1 rounded-md bg-[#25D366]/15 text-[#128C7E] dark:text-[#25D366] font-semibold hover:bg-[#25D366]/25"
                >
                  WhatsApp
                </a>
                <a
                  href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(articleUrl)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-2.5 py-1 rounded-md bg-[#1877F2]/15 text-[#1877F2] font-semibold hover:bg-[#1877F2]/25"
                >
                  Facebook
                </a>
                <button
                  type="button"
                  onClick={handleCopyShare}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-neutral-200 dark:bg-[#1C1C1C] font-semibold cursor-pointer"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Share2 className="w-3.5 h-3.5" />}
                  {copied ? 'Copied' : 'Share'}
                </button>
              </div>
            </div>

            {/* Featured Image */}
            {article.featuredImageUrl && (
              <figure className="my-6">
                <div className="rounded-2xl overflow-hidden border border-neutral-200 dark:border-white/10 bg-neutral-900">
                  <img
                    src={article.featuredImageUrl}
                    alt={article.featuredImageAlt || article.title}
                    fetchPriority="high"
                    decoding="async"
                    className="w-full max-h-[500px] object-cover"
                  />
                </div>
                {article.featuredImageCaption && (
                  <figcaption className="mt-2 text-xs italic text-neutral-500 dark:text-[#B8B8B8] text-center">
                    {article.featuredImageCaption}
                  </figcaption>
                )}
              </figure>
            )}

            {/* Embedded Video */}
            {youtubeEmbed && (
              <div className="my-6 rounded-2xl overflow-hidden border border-[#FFB52E]/35 bg-black aspect-video">
                <iframe
                  src={youtubeEmbed}
                  title={article.title}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                  className="w-full h-full border-0"
                />
              </div>
            )}

            {/* Rich Article Content */}
            <div
              className="article-prose mt-6"
              dangerouslySetInnerHTML={{ __html: sanitizedHtml }}
            />

            {/* Image Gallery */}
            {Array.isArray(article.galleryJson) && article.galleryJson.length > 0 && (
              <section className="mt-8 pt-6 border-t border-neutral-200 dark:border-white/10">
                <h2 className="text-lg font-bold mb-4">Photo Gallery</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {article.galleryJson.map((img, i) => (
                    <figure
                      key={`${img.url}-${i}`}
                      className="rounded-xl overflow-hidden bg-white dark:bg-[#1C1C1C] border border-neutral-200 dark:border-white/10"
                    >
                      <img
                        src={img.url}
                        alt={img.alt || `${article.title} photo ${i + 1}`}
                        loading="lazy"
                        className="w-full aspect-video object-cover"
                      />
                      {img.caption && (
                        <figcaption className="p-2.5 text-xs text-neutral-600 dark:text-[#B8B8B8]">
                          {img.caption}
                        </figcaption>
                      )}
                    </figure>
                  ))}
                </div>
              </section>
            )}

            {/* Tags */}
            {article.tags.length > 0 && (
              <div className="mt-8 pt-5 border-t border-neutral-200 dark:border-white/10 flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 text-xs font-bold text-neutral-600 dark:text-[#B8B8B8]">
                  <TagIcon className="w-3.5 h-3.5 text-[#FFB52E]" /> Tags:
                </span>
                {article.tags.map((tag) => (
                  <Link
                    key={tag.id}
                    to={`/tag/${tag.slug}`}
                    className="px-3 py-1 rounded-full text-xs font-semibold bg-neutral-200 dark:bg-[#1C1C1C] hover:bg-[#FFB52E] hover:text-[#0B0B0B] transition-colors"
                  >
                    #{tag.name}
                  </Link>
                ))}
              </div>
            )}

            {/* Previous / Next Navigation */}
            {(previousArticle || nextArticle) && (
              <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 gap-4">
                {previousArticle ? (
                  <Link
                    to={`/${previousArticle.category.slug}/${previousArticle.slug}`}
                    className="p-4 rounded-xl bg-white dark:bg-[#1C1C1C] border border-neutral-200 dark:border-white/10 hover:border-[#FFB52E] transition-colors"
                  >
                    <span className="text-[11px] font-bold uppercase text-[#D98200] dark:text-[#FFB52E] flex items-center gap-1 mb-1">
                      <ArrowLeft className="w-3.5 h-3.5" /> Previous Story
                    </span>
                    <p className="text-sm font-bold line-clamp-2">{previousArticle.title}</p>
                  </Link>
                ) : (
                  <div />
                )}
                {nextArticle && (
                  <Link
                    to={`/${nextArticle.category.slug}/${nextArticle.slug}`}
                    className="p-4 rounded-xl bg-white dark:bg-[#1C1C1C] border border-neutral-200 dark:border-white/10 hover:border-[#FFB52E] transition-colors text-right"
                  >
                    <span className="text-[11px] font-bold uppercase text-[#D98200] dark:text-[#FFB52E] inline-flex items-center gap-1 mb-1">
                      Next Story <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                    <p className="text-sm font-bold line-clamp-2">{nextArticle.title}</p>
                  </Link>
                )}
              </div>
            )}

            {/* Comments Section with Moderation */}
            <section
              aria-labelledby="comments-heading"
              className="mt-10 pt-8 border-t border-neutral-200 dark:border-white/10"
            >
              <h2
                id="comments-heading"
                className="text-xl font-bold flex items-center gap-2 mb-5"
              >
                <MessageSquare className="w-5 h-5 text-[#FFB52E]" />
                Reader Comments ({article.comments.length})
              </h2>

              {article.comments.length > 0 ? (
                <div className="space-y-3 mb-7">
                  {article.comments.map((c) => (
                    <div
                      key={c.id}
                      className="p-4 rounded-xl bg-white dark:bg-[#1C1C1C] border border-neutral-200 dark:border-white/10"
                    >
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="text-sm font-bold">{c.authorName}</span>
                        <span className="text-xs text-neutral-500">{formatDate(c.createdAt)}</span>
                      </div>
                      <p className="text-sm text-neutral-700 dark:text-neutral-300">{c.content}</p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-neutral-500 dark:text-[#B8B8B8] mb-6">
                  Be the first to share your thoughts on this story!
                </p>
              )}

              <form
                onSubmit={handleCommentSubmit}
                className="p-5 rounded-xl bg-white dark:bg-[#151515] border border-neutral-200 dark:border-[#FFB52E]/25 space-y-3"
              >
                <h3 className="text-sm font-bold">Leave a Comment</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    required
                    value={authorName}
                    onChange={(e) => setAuthorName(e.target.value)}
                    placeholder="Your Name"
                    className="px-3.5 py-2.5 rounded-lg text-sm bg-neutral-100 dark:bg-[#1C1C1C] border border-neutral-300 dark:border-white/15 focus:outline-none focus:border-[#FFB52E]"
                  />
                  <input
                    type="email"
                    required
                    value={authorEmail}
                    onChange={(e) => setAuthorEmail(e.target.value)}
                    placeholder="Your Email (not published)"
                    className="px-3.5 py-2.5 rounded-lg text-sm bg-neutral-100 dark:bg-[#1C1C1C] border border-neutral-300 dark:border-white/15 focus:outline-none focus:border-[#FFB52E]"
                  />
                </div>
                <textarea
                  required
                  rows={3}
                  value={commentBody}
                  onChange={(e) => setCommentBody(e.target.value)}
                  placeholder="Write your comment..."
                  className="w-full px-3.5 py-2.5 rounded-lg text-sm bg-neutral-100 dark:bg-[#1C1C1C] border border-neutral-300 dark:border-white/15 focus:outline-none focus:border-[#FFB52E]"
                />
                <button
                  type="submit"
                  disabled={commentStatus === 'submitting'}
                  className="px-5 py-2.5 rounded-lg bg-[#FFB52E] text-[#0B0B0B] text-xs font-extrabold hover:bg-[#e59f1f] transition-colors cursor-pointer disabled:opacity-60"
                >
                  {commentStatus === 'submitting' ? 'Submitting...' : 'Post Comment'}
                </button>
                {commentMessage && (
                  <p
                    className={`text-xs font-medium ${
                      commentStatus === 'success' ? 'text-emerald-500' : 'text-rose-500'
                    }`}
                  >
                    {commentMessage}
                  </p>
                )}
              </form>
            </section>
          </div>

          {/* RIGHT SIDEBAR */}
          <aside className="lg:col-span-4 space-y-6">
            <NewsletterWidget source="article-detail" />

            {relatedArticles.length > 0 && (
              <section className="rounded-xl bg-white dark:bg-[#1C1C1C] border border-neutral-200 dark:border-white/10 p-5">
                <h2 className="text-base font-bold mb-4 pb-2 border-b border-neutral-200 dark:border-white/10">
                  Related Stories
                </h2>
                <div className="space-y-3">
                  {relatedArticles.map((item) => (
                    <ArticleCard key={item.id} article={item} variant="compact" />
                  ))}
                </div>
              </section>
            )}
          </aside>
        </div>
      </article>
    </PublicLayout>
  );
}
