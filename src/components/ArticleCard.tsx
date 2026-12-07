import { Link } from 'react-router-dom';
import { Calendar, Eye, ArrowRight, PlayCircle } from 'lucide-react';
import { formatDate, formatViews } from '@/lib/api';
import type { ArticleSummary } from '@/types';

interface ArticleCardProps {
  article: ArticleSummary;
  variant?: 'default' | 'compact' | 'horizontal';
}

export function ArticleCard({ article, variant = 'default' }: ArticleCardProps) {
  const url = `/${article.category.slug}/${article.slug}`;
  const thumb = article.featuredImageUrl || '/images/editorial-tv-serial.svg';

  if (variant === 'compact') {
    return (
      <Link
        to={url}
        className="group flex gap-3 p-2.5 rounded-xl bg-white dark:bg-[#1C1C1C] border border-neutral-200 dark:border-white/10 hover:border-[#FFB52E]/60 transition-all duration-200"
      >
        <div className="relative w-24 h-20 sm:w-28 sm:h-20 flex-shrink-0 rounded-lg overflow-hidden bg-neutral-900">
          <img
            src={thumb}
            alt={article.featuredImageAlt || article.title}
            loading="lazy"
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          />
          {article.videoUrl && (
            <span className="absolute inset-0 flex items-center justify-center bg-black/30">
              <PlayCircle className="w-6 h-6 text-[#FFB52E]" />
            </span>
          )}
        </div>
        <div className="flex flex-col justify-between min-w-0 flex-1">
          <div>
            <span className="inline-block px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wide bg-[#FFB52E] text-[#0B0B0B] mb-1">
              {article.category.name}
            </span>
            <h3 className="text-sm font-bold leading-snug text-neutral-900 dark:text-white group-hover:text-[#D98200] dark:group-hover:text-[#FFB52E] line-clamp-2 transition-colors">
              {article.title}
            </h3>
          </div>
          <span className="flex items-center gap-1 text-[11px] text-neutral-500 dark:text-[#B8B8B8] mt-1">
            <Calendar className="w-3 h-3" />
            {formatDate(article.publishedAt)}
          </span>
        </div>
      </Link>
    );
  }

  return (
    <article className="group flex flex-col rounded-xl overflow-hidden bg-white dark:bg-[#1C1C1C] border border-neutral-200 dark:border-white/10 hover:border-[#FFB52E]/65 hover:-translate-y-0.5 transition-all duration-200 shadow-sm">
      <Link to={url} className="relative aspect-video overflow-hidden bg-neutral-900 block">
        <img
          src={thumb}
          alt={article.featuredImageAlt || article.title}
          loading="lazy"
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-transparent opacity-80" />
        <span className="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-md text-[11px] font-bold uppercase tracking-wide bg-[#FFB52E] text-[#0B0B0B] shadow">
          {article.category.name}
        </span>
        {article.isBreaking && (
          <span className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded-md text-[10px] font-bold uppercase bg-[#F23559] text-white">
            Breaking
          </span>
        )}
        {article.videoUrl && (
          <span className="absolute bottom-2.5 right-2.5 w-8 h-8 rounded-full bg-black/70 text-[#FFB52E] flex items-center justify-center border border-[#FFB52E]/50">
            <PlayCircle className="w-5 h-5" />
          </span>
        )}
      </Link>

      <div className="p-4 flex flex-col flex-1 justify-between">
        <div>
          <h3 className="text-base font-bold leading-snug text-neutral-900 dark:text-white group-hover:text-[#D98200] dark:group-hover:text-[#FFB52E] line-clamp-2 transition-colors">
            <Link to={url}>{article.title}</Link>
          </h3>
          <p className="text-xs text-neutral-600 dark:text-[#B8B8B8] mt-2 line-clamp-2 leading-relaxed">
            {article.excerpt}
          </p>
        </div>

        <div className="mt-4 pt-3 border-t border-neutral-200 dark:border-white/10 flex items-center justify-between text-xs text-neutral-500 dark:text-[#B8B8B8]">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5 text-[#FFB52E]" />
              {formatDate(article.publishedAt)}
            </span>
            <span className="inline-flex items-center gap-1">
              <Eye className="w-3.5 h-3.5 text-[#FFB52E]" />
              {formatViews(article.viewsCount)}
            </span>
          </div>
          <Link
            to={url}
            className="inline-flex items-center gap-1 font-semibold text-[#D98200] dark:text-[#FFB52E] hover:underline"
          >
            Read <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
    </article>
  );
}
