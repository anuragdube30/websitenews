import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Calendar,
  Camera,
  ChevronLeft,
  ChevronRight,
  Film,
  Flame,
  Instagram,
  Facebook,
  Mic,
  Play,
  Sparkles,
  Star,
  TrendingUp,
  Tv,
  User,
  Youtube,
} from 'lucide-react';
import { apiFetch, formatDate } from '@/lib/api';
import { BRAND } from '@/lib/constants';
import { PublicLayout } from '@/components/PublicLayout';
import { SEOHead } from '@/components/SEOHead';
import { ArticleCard } from '@/components/ArticleCard';
import { NewsletterWidget } from '@/components/NewsletterWidget';
import { YouTubeChannelCard } from '@/components/YouTubeSection';
import type { ArticleSummary, HomePayload, VideoItem } from '@/types';

function SectionHeader({
  title,
  icon,
  to,
  linkLabel = 'View All',
  darkSurface = false,
}: {
  title: string;
  icon: React.ReactNode;
  to: string;
  linkLabel?: string;
  darkSurface?: boolean;
}) {
  return (
    <div
      className={`flex items-center justify-between gap-3 mb-4 pb-2.5 border-b ${
        darkSurface
          ? 'border-white/15'
          : 'border-neutral-200 dark:border-[#D4A017]/25'
      }`}
    >
      <h2
        className={`text-lg sm:text-xl font-extrabold flex items-center gap-2 ${
          darkSurface ? 'text-white' : 'text-[#202020] dark:text-white'
        }`}
      >
        <span className="text-[#D4A017] dark:text-[#E8C66A]">{icon}</span>
        <span>{title}</span>
      </h2>
      <Link
        to={to}
        className="inline-flex items-center gap-1 text-xs font-bold text-[#B8860B] dark:text-[#E8C66A] hover:underline whitespace-nowrap"
      >
        {linkLabel} <ArrowRight className="w-3.5 h-3.5" />
      </Link>
    </div>
  );
}

function SectionEmptyState({
  label,
  categoryPath,
  darkSurface = false,
}: {
  label: string;
  categoryPath: string;
  darkSurface?: boolean;
}) {
  return (
    <div
      className={`rounded-xl border border-dashed p-6 text-center ${
        darkSurface
          ? 'border-[#D4A017]/35 bg-white/5 text-neutral-300'
          : 'border-neutral-300 dark:border-[#D4A017]/25 bg-white dark:bg-[#151515] text-neutral-600 dark:text-[#B8B8B8]'
      }`}
    >
      <p className="text-xs font-medium">
        No published stories in <strong>{label}</strong> yet. New updates published from the
        editorial desk appear here automatically.
      </p>
      <Link
        to={categoryPath}
        className="mt-2.5 inline-flex items-center gap-1 text-xs font-bold text-[#D4A017] dark:text-[#E8C66A] hover:underline"
      >
        Browse {label} <ArrowRight className="w-3.5 h-3.5" />
      </Link>
    </div>
  );
}

export function HomePage() {
  const [data, setData] = useState<HomePayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [heroIndex, setHeroIndex] = useState(0);
  const [activeVideo, setActiveVideo] = useState<VideoItem | null>(null);

  useEffect(() => {
    let active = true;
    apiFetch<HomePayload>('/api/public/home')
      .then((res) => {
        if (active) {
          setData(res);
          setError(null);
        }
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Unable to load news feed.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const heroList = data?.heroArticles || [];
  const activeHero: ArticleSummary | undefined = heroList[heroIndex] || heroList[0];

  const handlePrevHero = () => {
    if (heroList.length <= 1) return;
    setHeroIndex((i) => (i - 1 + heroList.length) % heroList.length);
  };

  const handleNextHero = () => {
    if (heroList.length <= 1) return;
    setHeroIndex((i) => (i + 1) % heroList.length);
  };

  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const orgJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'NewsMediaOrganization',
    name: BRAND.name,
    description: BRAND.tagline,
    url: origin,
    logo: origin ? `${origin}/images/ts-logo.svg` : '/images/ts-logo.svg',
    sameAs: [BRAND.youtubeUrl, BRAND.instagramUrl, BRAND.facebookUrl],
    potentialAction: {
      '@type': 'SearchAction',
      target: `${origin}/search?q={search_term_string}`,
      'query-input': 'required name=search_term_string',
    },
  };

  return (
    <PublicLayout breakingNews={data?.breakingNews || []}>
      <SEOHead
        title="Indian TV Serials, Upcoming Episodes, BTS & Bollywood News"
        description={`${BRAND.name} — ${BRAND.tagline} Read Indian TV serial news, upcoming episode previews, behind-the-scenes set coverage, celebrity interviews, and Bollywood news.`}
        canonicalPath="/"
        jsonLd={orgJsonLd}
      />

      <div className="max-w-7xl mx-auto px-3 sm:px-6 py-6 space-y-10">
        {loading && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 animate-pulse">
            <div className="lg:col-span-8 space-y-6">
              <div className="h-[380px] rounded-2xl bg-neutral-200 dark:bg-[#1C1C1C]" />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="h-56 rounded-xl bg-neutral-200 dark:bg-[#1C1C1C]" />
                <div className="h-56 rounded-xl bg-neutral-200 dark:bg-[#1C1C1C]" />
              </div>
            </div>
            <div className="lg:col-span-4 space-y-6">
              <div className="h-80 rounded-2xl bg-neutral-200 dark:bg-[#1C1C1C]" />
              <div className="h-64 rounded-2xl bg-neutral-200 dark:bg-[#1C1C1C]" />
            </div>
          </div>
        )}

        {!loading && error && (
          <div className="rounded-xl p-6 bg-rose-500/10 border border-rose-500/30 text-center">
            <p className="text-sm font-semibold text-rose-600 dark:text-rose-300">{error}</p>
            <p className="text-xs text-neutral-600 dark:text-[#B8B8B8] mt-1">
              Ensure the backend API and PostgreSQL database are running and seeded.
            </p>
          </div>
        )}

        {!loading && data && (
          <>
            {/* MAIN 2-COLUMN NEWS PORTAL GRID (Balanced height, zero empty void) */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* LEFT MAIN CONTENT COLUMN (8 cols) */}
              <div className="lg:col-span-8 space-y-9 min-w-0">
                {/* 1. FEATURED ENTERTAINMENT STORIES (Hero Carousel + Stacked Side Cards) */}
                <section aria-labelledby="featured-stories-heading">
                  <SectionHeader
                    title="Featured Entertainment Stories"
                    icon={<Flame className="w-5 h-5" />}
                    to="/trending"
                  />

                  <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
                    <div className={data.sideFeatureArticles.length > 0 ? 'xl:col-span-8' : 'xl:col-span-12'}>
                      {activeHero ? (
                        <div className="relative h-[320px] sm:h-[390px] rounded-2xl overflow-hidden border border-[#D4A017]/40 bg-[#0B0B0B] shadow-lg group">
                          <img
                            src={activeHero.featuredImageUrl || '/images/editorial-tv-serial.svg'}
                            alt={activeHero.featuredImageAlt || activeHero.title}
                            fetchPriority="high"
                            decoding="async"
                            className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-500"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-black via-black/45 to-transparent" />

                          <div className="absolute top-3.5 left-3.5 flex items-center gap-2">
                            <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold bg-[#F23559] text-white shadow">
                              <Flame className="w-3.5 h-3.5" />
                              {activeHero.isBreaking ? 'Breaking News' : 'Trending Now'}
                            </span>
                          </div>

                          {heroList.length > 1 && (
                            <>
                              <button
                                type="button"
                                onClick={handlePrevHero}
                                aria-label="Previous featured article"
                                className="absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-black/65 hover:bg-[#D4A017] text-white hover:text-[#0B0B0B] border border-white/20 flex items-center justify-center transition-colors cursor-pointer"
                              >
                                <ChevronLeft className="w-5 h-5" />
                              </button>
                              <button
                                type="button"
                                onClick={handleNextHero}
                                aria-label="Next featured article"
                                className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-black/65 hover:bg-[#D4A017] text-white hover:text-[#0B0B0B] border border-white/20 flex items-center justify-center transition-colors cursor-pointer"
                              >
                                <ChevronRight className="w-5 h-5" />
                              </button>
                            </>
                          )}

                          <div className="absolute inset-x-0 bottom-0 p-4 sm:p-6">
                            <h1 className="font-editorial text-xl sm:text-2xl font-bold text-white leading-tight drop-shadow">
                              <Link
                                to={`/${activeHero.category.slug}/${activeHero.slug}`}
                                className="hover:text-[#E8C66A] transition-colors"
                              >
                                {activeHero.title}
                              </Link>
                            </h1>

                            <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                              <div className="flex flex-wrap items-center gap-3 text-xs text-neutral-200">
                                <span className="inline-flex items-center gap-1">
                                  <Calendar className="w-3.5 h-3.5 text-[#E8C66A]" />
                                  {formatDate(activeHero.publishedAt)}
                                </span>
                                <span className="inline-flex items-center gap-1 text-[#E8C66A] font-semibold">
                                  {activeHero.category.name}
                                </span>
                                <span className="inline-flex items-center gap-1">
                                  <User className="w-3.5 h-3.5 text-[#E8C66A]" />
                                  {activeHero.author.name}
                                </span>
                              </div>

                              <Link
                                to={`/${activeHero.category.slug}/${activeHero.slug}`}
                                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-gradient-to-r from-[#D4A017] to-[#E8C66A] hover:opacity-95 text-[#0B0B0B] text-xs font-extrabold transition-opacity"
                              >
                                Read More <ArrowRight className="w-3.5 h-3.5" />
                              </Link>
                            </div>

                            {heroList.length > 1 && (
                              <div className="mt-3 flex items-center justify-center gap-1.5">
                                {heroList.map((item, idx) => (
                                  <button
                                    key={item.id}
                                    type="button"
                                    onClick={() => setHeroIndex(idx)}
                                    aria-label={`Slide ${idx + 1}`}
                                    className={`h-1.5 rounded-full transition-all cursor-pointer ${
                                      idx === heroIndex
                                        ? 'w-6 bg-[#E8C66A]'
                                        : 'w-2 bg-white/40 hover:bg-white/70'
                                    }`}
                                  />
                                ))}
                              </div>
                            )}
                          </div>
                        </div>
                      ) : (
                        <SectionEmptyState
                          label="Featured Entertainment Stories"
                          categoryPath="/tv-serials"
                        />
                      )}
                    </div>

                    {data.sideFeatureArticles.length > 0 && (
                      <div className="xl:col-span-4 flex flex-col gap-3 justify-between">
                        {data.sideFeatureArticles.map((article) => (
                          <ArticleCard key={article.id} article={article} variant="compact" />
                        ))}
                      </div>
                    )}
                  </div>
                </section>

                {/* 2. LATEST ARTICLES */}
                <section aria-labelledby="latest-articles-heading">
                  <SectionHeader
                    title="Latest Articles"
                    icon={<Star className="w-5 h-5 fill-current" />}
                    to="/search"
                  />
                  {data.latestArticles.length > 0 ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                      {data.latestArticles.slice(0, 6).map((article) => (
                        <ArticleCard key={article.id} article={article} />
                      ))}
                    </div>
                  ) : (
                    <SectionEmptyState label="Latest Articles" categoryPath="/search" />
                  )}
                </section>

                {/* 3. LATEST TV SERIAL NEWS */}
                <section aria-labelledby="tv-serials-heading">
                  <SectionHeader
                    title="Latest TV Serial News"
                    icon={<Tv className="w-5 h-5" />}
                    to="/tv-serials"
                  />
                  {data.tvSerialArticles.length > 0 ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                      {data.tvSerialArticles.slice(0, 3).map((article) => (
                        <ArticleCard key={article.id} article={article} />
                      ))}
                    </div>
                  ) : (
                    <SectionEmptyState label="Latest TV Serial News" categoryPath="/tv-serials" />
                  )}
                </section>

                {/* 4. UPCOMING EPISODES */}
                <section aria-labelledby="upcoming-episodes-heading">
                  <SectionHeader
                    title="Upcoming Episodes"
                    icon={<Sparkles className="w-5 h-5" />}
                    to="/upcoming-episodes"
                  />
                  {data.upcomingEpisodesArticles.length > 0 ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {data.upcomingEpisodesArticles.slice(0, 4).map((article) => (
                        <ArticleCard key={article.id} article={article} variant="compact" />
                      ))}
                    </div>
                  ) : (
                    <SectionEmptyState
                      label="Upcoming Episodes"
                      categoryPath="/upcoming-episodes"
                    />
                  )}
                </section>
              </div>

              {/* RIGHT SIDEBAR (4 cols) */}
              <aside className="lg:col-span-4 space-y-6 lg:sticky lg:top-4">
                {/* TRENDING STORIES */}
                <section
                  aria-labelledby="trending-heading"
                  className="rounded-xl bg-white dark:bg-[#1C1C1C] border border-neutral-200 dark:border-[#D4A017]/30 p-5 shadow-sm"
                >
                  <div className="flex items-center justify-between mb-4 pb-2 border-b border-neutral-200 dark:border-white/10">
                    <h2
                      id="trending-heading"
                      className="text-lg font-extrabold text-[#202020] dark:text-white flex items-center gap-2"
                    >
                      <TrendingUp className="w-5 h-5 text-[#D4A017] dark:text-[#E8C66A]" />
                      Trending Stories
                    </h2>
                    <Link
                      to="/trending"
                      className="text-xs font-bold text-[#B8860B] dark:text-[#E8C66A] hover:underline"
                    >
                      More
                    </Link>
                  </div>

                  {data.trendingArticles.length > 0 ? (
                    <ol className="space-y-3">
                      {data.trendingArticles.slice(0, 5).map((item, index) => (
                        <li key={item.id}>
                          <Link
                            to={`/${item.category.slug}/${item.slug}`}
                            className="group flex items-center gap-3 p-1.5 rounded-lg hover:bg-neutral-100 dark:hover:bg-white/5 transition-colors"
                          >
                            <span className="w-6 h-6 rounded-full bg-gradient-to-br from-[#D4A017] to-[#E8C66A] text-[#0B0B0B] text-xs font-extrabold flex items-center justify-center flex-shrink-0">
                              {index + 1}
                            </span>
                            <img
                              src={item.featuredImageUrl || '/images/editorial-tv-serial.svg'}
                              alt={item.featuredImageAlt || item.title}
                              loading="lazy"
                              className="w-14 h-11 rounded-md object-cover flex-shrink-0 bg-neutral-800"
                            />
                            <div className="min-w-0 flex-1">
                              <h3 className="text-xs font-bold leading-snug text-[#202020] dark:text-white group-hover:text-[#D4A017] dark:group-hover:text-[#E8C66A] line-clamp-2">
                                {item.title}
                              </h3>
                              <span className="text-[10px] text-neutral-500 dark:text-[#B8B8B8]">
                                {item.category.name}
                              </span>
                            </div>
                          </Link>
                        </li>
                      ))}
                    </ol>
                  ) : (
                    <p className="text-xs text-neutral-500 dark:text-[#B8B8B8]">
                      Trending stories will appear once articles are published.
                    </p>
                  )}
                </section>

                {/* YOUTUBE CHANNEL */}
                <YouTubeChannelCard videos={data.videos} />

                {/* NEWSLETTER */}
                <NewsletterWidget source="home-sidebar" />

                {/* SOCIAL CONNECT */}
                <section
                  aria-labelledby="social-connect-heading"
                  className="rounded-xl bg-white dark:bg-[#1C1C1C] border border-neutral-200 dark:border-white/10 p-5 shadow-sm"
                >
                  <h2
                    id="social-connect-heading"
                    className="text-base font-bold text-[#202020] dark:text-white mb-2"
                  >
                    Connect With Telly Shine
                  </h2>
                  <p className="text-xs text-neutral-600 dark:text-[#B8B8B8] mb-4">
                    Catch our daily reels, red-carpet clips, and live TV updates on social media.
                  </p>
                  <div className="grid grid-cols-1 gap-2.5">
                    <a
                      href={BRAND.instagramUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-between px-3.5 py-2.5 rounded-lg bg-gradient-to-r from-[#F58529]/15 via-[#DD2A7B]/15 to-[#8134AF]/15 border border-[#DD2A7B]/35 hover:border-[#DD2A7B] text-xs font-bold text-[#202020] dark:text-white transition-colors"
                    >
                      <span className="flex items-center gap-2">
                        <Instagram className="w-4 h-4 text-[#E1306C]" />
                        Watch Official Instagram Reel
                      </span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </a>
                    <a
                      href={BRAND.facebookUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-between px-3.5 py-2.5 rounded-lg bg-[#1877F2]/12 border border-[#1877F2]/35 hover:border-[#1877F2] text-xs font-bold text-[#202020] dark:text-white transition-colors"
                    >
                      <span className="flex items-center gap-2">
                        <Facebook className="w-4 h-4 text-[#1877F2]" />
                        Follow on Facebook
                      </span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </a>
                  </div>
                </section>
              </aside>
            </div>

            {/* 5. BEHIND THE SCENES (BTS) FLAGSHIP SHOWCASE */}
            <section
              aria-labelledby="bts-heading"
              className="rounded-2xl bg-[#151515] border border-[#D4A017]/45 p-5 sm:p-7 text-white shadow-lg"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6 pb-3 border-b border-white/10">
                <div>
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest text-[#E8C66A] mb-1">
                    <Camera className="w-3.5 h-3.5" /> Exclusive On-Set Coverage
                  </span>
                  <h2 id="bts-heading" className="font-editorial text-2xl font-bold text-white">
                    Behind The Scenes (BTS) &amp; Set Visits
                  </h2>
                </div>
                <Link
                  to="/bts"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-gradient-to-r from-[#D4A017] to-[#E8C66A] text-[#0B0B0B] text-xs font-extrabold hover:opacity-95 transition-opacity self-start sm:self-auto"
                >
                  Explore All BTS <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              {data.btsArticles.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                  {data.btsArticles.slice(0, 3).map((article) => (
                    <ArticleCard key={article.id} article={article} />
                  ))}
                </div>
              ) : (
                <SectionEmptyState label="Behind The Scenes (BTS)" categoryPath="/bts" darkSurface />
              )}
            </section>

            {/* 6. CELEBRITY INTERVIEWS */}
            <section aria-labelledby="interviews-heading">
              <SectionHeader
                title="Celebrity Interviews"
                icon={<Mic className="w-5 h-5" />}
                to="/interviews"
              />
              {data.interviewsArticles.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {data.interviewsArticles.slice(0, 4).map((article) => (
                    <ArticleCard key={article.id} article={article} variant="compact" />
                  ))}
                </div>
              ) : (
                <SectionEmptyState label="Celebrity Interviews" categoryPath="/interviews" />
              )}
            </section>

            {/* 8. BOLLYWOOD ENTERTAINMENT NEWS */}
            <section aria-labelledby="bollywood-heading">
              <SectionHeader
                title="Bollywood Entertainment News"
                icon={<Film className="w-5 h-5" />}
                to="/bollywood"
              />
              {data.bollywoodArticles.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                  {data.bollywoodArticles.slice(0, 3).map((article) => (
                    <ArticleCard key={article.id} article={article} />
                  ))}
                </div>
              ) : (
                <SectionEmptyState
                  label="Bollywood Entertainment News"
                  categoryPath="/bollywood"
                />
              )}
            </section>

            {/* 9. EXCLUSIVE VIDEOS */}
            <section aria-labelledby="exclusive-videos-heading">
              <SectionHeader
                title="Exclusive Videos"
                icon={<Youtube className="w-5 h-5 text-[#FF0000]" />}
                to="/exclusive-videos"
                linkLabel="Watch More"
              />

              {activeVideo && (
                <div className="mb-5 rounded-2xl overflow-hidden bg-black border border-[#D4A017]/50 max-w-3xl">
                  <div className="aspect-video">
                    <iframe
                      src={`https://www.youtube-nocookie.com/embed/${activeVideo.youtubeId}?autoplay=1`}
                      title={activeVideo.title}
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                      className="w-full h-full border-0"
                    />
                  </div>
                  <div className="p-3.5 bg-[#151515] text-white flex items-center justify-between gap-3">
                    <p className="text-sm font-bold truncate">{activeVideo.title}</p>
                    <button
                      type="button"
                      onClick={() => setActiveVideo(null)}
                      className="text-xs font-bold text-[#E8C66A] cursor-pointer"
                    >
                      Close
                    </button>
                  </div>
                </div>
              )}

              {data.videos.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                  {data.videos.slice(0, 3).map((vid) => (
                    <button
                      key={vid.id}
                      type="button"
                      onClick={() => setActiveVideo(vid)}
                      className="text-left group rounded-xl overflow-hidden bg-white dark:bg-[#1C1C1C] border border-neutral-200 dark:border-white/10 hover:border-[#D4A017] transition-colors cursor-pointer"
                    >
                      <div className="relative aspect-video bg-black">
                        <img
                          src={vid.thumbnailUrl}
                          alt={vid.title}
                          loading="lazy"
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                        <span className="absolute inset-0 flex items-center justify-center bg-black/35">
                          <span className="w-11 h-11 rounded-full bg-[#FF0000] text-white flex items-center justify-center group-hover:scale-110 transition-transform">
                            <Play className="w-5 h-5 fill-current ml-0.5" />
                          </span>
                        </span>
                      </div>
                      <div className="p-3.5">
                        <span className="text-[10px] font-bold uppercase text-[#D4A017] dark:text-[#E8C66A]">
                          {vid.categoryLabel}
                        </span>
                        <h3 className="text-sm font-bold mt-1 text-[#202020] dark:text-white line-clamp-2 group-hover:text-[#D4A017]">
                          {vid.title}
                        </h3>
                      </div>
                    </button>
                  ))}
                </div>
              ) : data.exclusiveVideoArticles.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                  {data.exclusiveVideoArticles.slice(0, 3).map((article) => (
                    <ArticleCard key={article.id} article={article} />
                  ))}
                </div>
              ) : (
                <div className="rounded-xl border border-dashed border-neutral-300 dark:border-[#D4A017]/30 bg-white dark:bg-[#151515] p-6 flex flex-col sm:flex-row items-center justify-between gap-4">
                  <div>
                    <h3 className="text-sm font-bold text-[#202020] dark:text-white">
                      Official Telly Shine YouTube Videos
                    </h3>
                    <p className="text-xs text-neutral-600 dark:text-[#B8B8B8] mt-1">
                      Watch our latest TV serial promos, BTS clips, and star interviews on our official YouTube channel.
                    </p>
                  </div>
                  <a
                    href={BRAND.youtubeUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#FF0000] text-white text-xs font-extrabold hover:opacity-90 whitespace-nowrap"
                  >
                    <Youtube className="w-4 h-4" /> Visit @TellyShineofficial456
                  </a>
                </div>
              )}
            </section>
          </>
        )}
      </div>
    </PublicLayout>
  );
}
