import { useState } from 'react';
import { Youtube, Play, ExternalLink, CheckCircle2 } from 'lucide-react';
import { BRAND } from '@/lib/constants';
import type { VideoItem } from '@/types';

export function YouTubeChannelCard({ videos }: { videos: VideoItem[] }) {
  const featured = videos.find((v) => v.isFeatured) || videos[0];
  const [activeVideo, setActiveVideo] = useState<VideoItem | null>(null);

  return (
    <section
      aria-labelledby="yt-sidebar-heading"
      className="rounded-xl bg-white dark:bg-[#1C1C1C] border border-neutral-200 dark:border-[#FFB52E]/30 p-5 shadow-sm"
    >
      <div className="flex items-center justify-between gap-2 mb-3">
        <h2
          id="yt-sidebar-heading"
          className="text-base font-bold text-neutral-900 dark:text-white flex items-center gap-2"
        >
          <Youtube className="w-5 h-5 text-[#FF0000]" />
          YouTube Channel
        </h2>
        <span className="text-[11px] font-semibold text-[#D98200] dark:text-[#FFB52E]">
          @TellyShineofficial456
        </span>
      </div>

      <div className="rounded-xl bg-neutral-100 dark:bg-[#151515] border border-neutral-200 dark:border-white/10 p-3.5">
        <div className="flex items-center justify-between gap-3 mb-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 rounded-full bg-[#FF0000] text-white flex items-center justify-center flex-shrink-0">
              <Youtube className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1">
                <p className="text-xs font-bold text-neutral-900 dark:text-white truncate">
                  Telly Shine Entertainment
                </p>
                <CheckCircle2 className="w-3.5 h-3.5 text-sky-400 flex-shrink-0" />
              </div>
              <p className="text-[11px] text-neutral-500 dark:text-[#B8B8B8]">
                Official Video Hub
              </p>
            </div>
          </div>

          <a
            href={`${BRAND.youtubeUrl}?sub_confirmation=1`}
            target="_blank"
            rel="noopener noreferrer"
            className="px-3 py-1.5 rounded-lg bg-[#FF0000] hover:bg-[#d90000] text-white text-xs font-bold transition-colors whitespace-nowrap"
          >
            Subscribe
          </a>
        </div>

        {featured ? (
          <div>
            {activeVideo?.id === featured.id ? (
              <div className="aspect-video rounded-lg overflow-hidden bg-black">
                <iframe
                  src={`https://www.youtube-nocookie.com/embed/${featured.youtubeId}?autoplay=1`}
                  title={featured.title}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                  className="w-full h-full border-0"
                />
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setActiveVideo(featured)}
                className="relative w-full aspect-video rounded-lg overflow-hidden group cursor-pointer block bg-black"
              >
                <img
                  src={featured.thumbnailUrl}
                  alt={featured.title}
                  loading="lazy"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
                <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
                  <span className="w-12 h-12 rounded-full bg-[#FF0000] text-white flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform">
                    <Play className="w-5 h-5 fill-current ml-0.5" />
                  </span>
                </div>
              </button>
            )}
            <p className="mt-2.5 text-xs font-semibold text-neutral-900 dark:text-white line-clamp-2">
              {featured.title}
            </p>
          </div>
        ) : (
          <div className="rounded-lg overflow-hidden bg-[#0B0B0B] border border-[#FFB52E]/25 p-4 text-center">
            <img
              src="/images/editorial-bts.svg"
              alt="Telly Shine YouTube Channel"
              className="w-full h-28 object-cover rounded-md mb-3 opacity-85"
            />
            <p className="text-xs text-neutral-300 mb-3">
              Watch exclusive TV serial BTS clips, promos, and celebrity interviews on YouTube.
            </p>
          </div>
        )}

        <a
          href={BRAND.youtubeUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-3 w-full inline-flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-bold border border-neutral-300 dark:border-[#FFB52E]/35 text-neutral-800 dark:text-[#FFB52E] hover:bg-[#FFB52E] hover:text-[#0B0B0B] transition-colors"
        >
          Watch on YouTube <ExternalLink className="w-3.5 h-3.5" />
        </a>
      </div>
    </section>
  );
}
