import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, ChevronLeft, ChevronRight } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { PublicLayout } from '@/components/PublicLayout';
import { SEOHead } from '@/components/SEOHead';
import { ArticleCard } from '@/components/ArticleCard';
import type { ArticleSummary } from '@/types';

interface SearchResponse {
  articles: ArticleSummary[];
  pagination: { page: number; limit: number; total: number; totalPages: number };
}

export function SearchPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const q = searchParams.get('q') || '';
  const sort = searchParams.get('sort') === 'popular' ? 'popular' : 'latest';
  const page = Math.max(1, Number(searchParams.get('page') || 1));

  const [inputValue, setInputValue] = useState(q);
  const [data, setData] = useState<SearchResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setInputValue(q);
  }, [q]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    const params = new URLSearchParams({
      page: String(page),
      limit: '12',
      sort,
      ...(q ? { q } : {}),
    });

    apiFetch<SearchResponse>(`/api/public/articles?${params.toString()}`)
      .then((res) => {
        if (active) setData(res);
      })
      .catch((err) => {
        if (active) {
          setData(null);
          setError(err instanceof Error ? err.message : 'Search failed. Please try again.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [q, sort, page]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setSearchParams({ q: inputValue.trim(), sort, page: '1' });
  };

  return (
    <PublicLayout>
      <SEOHead
        title={q ? `Search: ${q}` : 'Search Articles'}
        description="Search TV serials, upcoming episodes, celebrities, BTS coverage, and Bollywood stories."
        canonicalPath="/search"
        noIndex={Boolean(q)}
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        <div className="rounded-2xl bg-white dark:bg-[#151515] border border-neutral-200 dark:border-[#FFB52E]/30 p-6 mb-8">
          <h1 className="font-editorial text-2xl sm:text-3xl font-bold mb-4">
            Search TELLY SHINE ENTERTAINMENT
          </h1>
          <form onSubmit={handleSearch} className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                placeholder="Search TV serials, upcoming episodes, actors, Bollywood, tags..."
                className="w-full pl-10 pr-4 py-3 rounded-xl bg-neutral-100 dark:bg-[#0B0B0B] border border-neutral-300 dark:border-white/15 text-sm focus:outline-none focus:border-[#FFB52E]"
              />
            </div>
            <button
              type="submit"
              className="px-6 py-3 rounded-xl bg-[#FFB52E] text-[#0B0B0B] text-sm font-extrabold hover:bg-[#e59f1f] cursor-pointer"
            >
              Search
            </button>
          </form>
        </div>

        {loading && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 animate-pulse">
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
            <p className="text-xs font-semibold text-neutral-600 dark:text-[#B8B8B8] mb-5">
              {q
                ? `Showing ${data.pagination.total} result(s) for "${q}"`
                : `Showing ${data.pagination.total} published article(s)`}
            </p>

            {data.articles.length === 0 ? (
              <div className="rounded-xl p-12 text-center bg-white dark:bg-[#1C1C1C] border border-neutral-200 dark:border-white/10">
                <h2 className="text-lg font-bold mb-1">No Matching Stories Found</h2>
                <p className="text-sm text-neutral-500 dark:text-[#B8B8B8]">
                  Try searching with a different show title, celebrity name, or category keyword.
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
                  onClick={() => setSearchParams({ q, sort, page: String(page - 1) })}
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
                  onClick={() => setSearchParams({ q, sort, page: String(page + 1) })}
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
