import { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Play, Youtube, Tv } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { BRAND } from '@/lib/constants';
import { PublicLayout } from '@/components/PublicLayout';
import { SEOHead } from '@/components/SEOHead';
import { ArticleCard } from '@/components/ArticleCard';
import type { ArticleSummary, VideoItem } from '@/types';

interface CategoryResponse {
  articles: ArticleSummary[];
  category?: { id: string; name: string; slug: string; description?: string | null } | null;
  pagination: { page: number; limit: number; total: number; totalPages: number };
}

export function CategoryPage({ tagMode = false }: { tagMode?: boolean }) {
  const { categorySlug, tagSlug } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const page = Math.max(1, Number(searchParams.get('page') || 1));
  const sort = searchParams.get('sort') === 'popular' ? 'popular' : 'latest';

  const [data, setData] = useState<CategoryResponse | null>(null);
  const [videos, setVideos] = useState<VideoItem[]>([]);
  const [activeVideo, setActiveVideo] = useState<VideoItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState('');

  const isVideosRoute = categorySlug === 'exclusive-videos';

  useEffect(() => {
    let active = true;
    setLoading(true);
    setNotFound(false);
    setError('');

    const params = new URLSearchParams({ page: String(page), limit: '12', sort });
    if (tagMode && tagSlug) {
      params.set('tag', tagSlug);
    } else if (categorySlug) {
      params.set('category', categorySlug);
    }

    Promise.all([
      apiFetch<CategoryResponse>(`/api/public/articles?${params.toString()}`),
      isVideosRoute
        ? apiFetch<{ videos: VideoItem[] }>('/api/public/videos')
        : Promise.resolve({ videos: [] }),
    ])
      .then(([res, vidRes]) => {
        if (!active) return;
        setData(res);
        setVideos(vidRes.videos);
      })
      .catch((err) => {
        if (!active) return;
        if (err?.status === 404 || err?.status === 410) {
          setNotFound(true);
        } else {
          setError(err instanceof Error ? err.message : 'Unable to load category articles.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [categorySlug, tagSlug, tagMode, page, sort, isVideosRoute]);

  const titleLabel = tagMode
    ? `#${tagSlug}`
    : categorySlug === 'trending'
      ? 'Trending Stories'
      : data?.category?.name || categorySlug?.replace(/-/g, ' ') || 'Category';

  if (!loading && notFound) {
    return (
      <PublicLayout>
        <SEOHead title="Page Not Found" noIndex />
        <div className="max-w-xl mx-auto px-4 py-20 text-center">
          <p className="font-monogram text-6xl font-extrabold text-[#FFB52E] mb-3">404</p>
          <h1 className="font-editorial text-2xl sm:text-3xl font-bold mb-3">
            Category Not Found
          </h1>
          <p className="text-sm text-neutral-600 dark:text-[#B8B8B8] mb-6">
            The section you requested is unavailable or has been discontinued. Explore our latest
            entertainment stories instead.
          </p>
          <Link
            to="/"
            className="inline-block px-6 py-3 rounded-lg bg-[#FFB52E] text-[#0B0B0B] text-sm font-bold"
          >
            Back to Homepage
          </Link>
        </div>
      </PublicLayout>
    );
  }

  return (
    <PublicLayout>
      <SEOHead
        title={titleLabel}
        description={
          data?.category?.description ||
          `Browse latest ${titleLabel} news, updates and features on ${BRAND.name}.`
        }
        canonicalPath={tagMode ? `/tag/${tagSlug}` : `/${categorySlug}`}
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        {/* Header */}
        <div className="rounded-2xl bg-white dark:bg-[#151515] border border-neutral-200 dark:border-[#FFB52E]/30 p-6 mb-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="text-xs text-neutral-500 dark:text-[#B8B8B8] mb-1">
              <Link to="/" className="hover:text-[#FFB52E]">
                Home
              </Link>{' '}
              / <span className="capitalize text-[#D98200] dark:text-[#FFB52E]">{titleLabel}</span>
            </div>
            <h1 className="font-editorial text-2xl sm:text-3xl font-bold capitalize text-neutral-900 dark:text-white flex items-center gap-2.5">
              <Tv className="w-6 h-6 text-[#FFB52E]" />
              {titleLabel}
            </h1>
            {data?.category?.description && (
              <p className="text-sm text-neutral-600 dark:text-[#B8B8B8] mt-1.5 max-w-2xl">
                {data.category.description}
              </p>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSearchParams({ page: '1', sort: 'latest' })}
              className={`px-3.5 py-2 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                sort === 'latest'
                  ? 'bg-[#FFB52E] text-[#0B0B0B]'
                  : 'bg-neutral-100 dark:bg-[#1C1C1C] text-neutral-700 dark:text-neutral-300'
              }`}
            >
              Latest
            </button>
            <button
              type="button"
              onClick={() => setSearchParams({ page: '1', sort: 'popular' })}
              className={`px-3.5 py-2 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                sort === 'popular'
                  ? 'bg-[#FFB52E] text-[#0B0B0B]'
                  : 'bg-neutral-100 dark:bg-[#1C1C1C] text-neutral-700 dark:text-neutral-300'
              }`}
            >
              Most Read
            </button>
          </div>
        </div>

        {/* YouTube Video Gallery for Exclusive Videos */}
        {isVideosRoute && videos.length > 0 && (
          <section className="mb-10">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold flex items-center gap-2">
                <Youtube className="w-5 h-5 text-[#FF0000]" />
                Official YouTube Videos
              </h2>
              <a
                href={BRAND.youtubeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3.5 py-1.5 rounded-lg bg-[#FF0000] text-white text-xs font-bold hover:opacity-90"
              >
                Visit YouTube Channel
              </a>
            </div>

            {activeVideo && (
              <div className="mb-6 rounded-2xl overflow-hidden bg-black border border-[#FFB52E]/40">
                <div className="aspect-video">
                  <iframe
                    src={`https://www.youtube-nocookie.com/embed/${activeVideo.youtubeId}?autoplay=1`}
                    title={activeVideo.title}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                    className="w-full h-full border-0"
                  />
                </div>
                <div className="p-4 bg-[#151515] text-white">
                  <h3 className="font-bold">{activeVideo.title}</h3>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {videos.map((v) => (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => setActiveVideo(v)}
                  className="text-left group rounded-xl overflow-hidden bg-white dark:bg-[#1C1C1C] border border-neutral-200 dark:border-white/10 hover:border-[#FFB52E] transition-colors cursor-pointer"
                >
                  <div className="relative aspect-video bg-black">
                    <img
                      src={v.thumbnailUrl}
                      alt={v.title}
                      loading="lazy"
                      className="w-full h-full object-cover"
                    />
                    <span className="absolute inset-0 flex items-center justify-center bg-black/35">
                      <span className="w-11 h-11 rounded-full bg-[#FF0000] text-white flex items-center justify-center group-hover:scale-110 transition-transform">
                        <Play className="w-5 h-5 fill-current ml-0.5" />
                      </span>
                    </span>
                  </div>
                  <div className="p-3.5">
                    <span className="text-[10px] font-bold uppercase text-[#D98200] dark:text-[#FFB52E]">
                      {v.categoryLabel}
                    </span>
                    <h3 className="text-sm font-bold mt-1 line-clamp-2">{v.title}</h3>
                  </div>
                </button>
              ))}
            </div>
          </section>
        )}

        {loading && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5 animate-pulse">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-72 rounded-xl bg-neutral-200 dark:bg-[#1C1C1C]" />
            ))}
          </div>
        )}

        {!loading && error && (
          <div className="rounded-xl p-6 bg-rose-500/10 border border-rose-500/30 text-center">
            <p className="text-sm font-semibold text-rose-500">{error}</p>
          </div>
        )}

        {!loading && data && (
          <>
            {data.articles.length === 0 ? (
              <div className="rounded-xl p-10 text-center bg-white dark:bg-[#1C1C1C] border border-neutral-200 dark:border-white/10">
                <p className="text-sm text-neutral-600 dark:text-[#B8B8B8]">
                  No published articles found in this section yet.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
                {data.articles.map((article) => (
                  <ArticleCard key={article.id} article={article} />
                ))}
              </div>
            )}

            {data.pagination.totalPages > 1 && (
              <div className="mt-10 flex items-center justify-center gap-2">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setSearchParams({ page: String(page - 1), sort })}
                  className="inline-flex items-center gap-1 px-3.5 py-2 rounded-lg text-xs font-bold border border-neutral-300 dark:border-white/15 disabled:opacity-40 cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" /> Prev
                </button>
                <span className="text-xs font-semibold px-3">
                  Page {data.pagination.page} of {data.pagination.totalPages}
                </span>
                <button
                  type="button"
                  disabled={page >= data.pagination.totalPages}
                  onClick={() => setSearchParams({ page: String(page + 1), sort })}
                  className="inline-flex items-center gap-1 px-3.5 py-2 rounded-lg text-xs font-bold border border-neutral-300 dark:border-white/15 disabled:opacity-40 cursor-pointer"
                >
                  Next <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </PublicLayout>
  );
}
