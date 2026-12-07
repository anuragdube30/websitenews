import React, { useEffect, useState } from 'react';
import { Youtube, Plus, Trash2, RefreshCw, Star } from 'lucide-react';
import { apiFetch, ApiError } from '@/lib/api';
import { AdminLayout } from '@/components/AdminLayout';
import type { VideoItem } from '@/types';

export function AdminVideosPage() {
  const [videos, setVideos] = useState<VideoItem[]>([]);
  const [youtubeApiConfigured, setYoutubeApiConfigured] = useState(false);

  const [title, setTitle] = useState('');
  const [youtubeUrl, setYoutubeUrl] = useState('');
  const [categoryLabel, setCategoryLabel] = useState('BTS');
  const [isFeatured, setIsFeatured] = useState(false);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const load = () => {
    apiFetch<{ videos: VideoItem[]; youtubeApiConfigured: boolean }>('/api/admin/videos')
      .then((res) => {
        setVideos(res.videos);
        setYoutubeApiConfigured(res.youtubeApiConfigured);
      })
      .catch(() => {});
  };

  useEffect(() => {
    load();
  }, []);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setFeedback('');
    try {
      await apiFetch('/api/admin/videos', {
        method: 'POST',
        body: JSON.stringify({ title, youtubeUrl, categoryLabel, isFeatured }),
      });
      setTitle('');
      setYoutubeUrl('');
      setIsFeatured(false);
      setFeedback('Video added successfully.');
      load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to add video');
    }
  };

  const handleSync = async () => {
    setError('');
    setFeedback('');
    try {
      const res = await apiFetch<{ syncedCount: number }>('/api/admin/videos/sync-youtube', {
        method: 'POST',
      });
      setFeedback(`Synced ${res.syncedCount} video(s) from official YouTube channel.`);
      load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'YouTube sync failed');
    }
  };

  const handleToggleFeatured = async (v: VideoItem) => {
    await apiFetch(`/api/admin/videos/${v.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ isFeatured: !v.isFeatured }),
    });
    load();
  };

  const handleDelete = async (id: string) => {
    await apiFetch(`/api/admin/videos/${id}`, { method: 'DELETE' });
    load();
  };

  return (
    <AdminLayout title="YouTube Videos Management">
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white dark:bg-[#151515] border border-neutral-200 dark:border-white/10 p-5">
          <div>
            <h2 className="text-sm font-extrabold flex items-center gap-2">
              <Youtube className="w-4 h-4 text-[#FF0000]" />
              Channel: @TellyShineofficial456
            </h2>
            <p className="text-xs text-neutral-500 mt-0.5">
              {youtubeApiConfigured
                ? 'YouTube Data API v3 sync is active.'
                : 'Add YouTube video links manually below, or set YOUTUBE_API_KEY & YOUTUBE_CHANNEL_ID in .env for auto-sync.'}
            </p>
          </div>
          <button
            type="button"
            onClick={handleSync}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-neutral-200 dark:bg-[#1C1C1C] text-xs font-bold cursor-pointer hover:border-[#FFB52E] border border-transparent"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Sync from YouTube API
          </button>
        </div>

        {error && <p className="text-xs text-rose-500">{error}</p>}
        {feedback && <p className="text-xs text-emerald-500">{feedback}</p>}

        <form
          onSubmit={handleAdd}
          className="rounded-2xl bg-white dark:bg-[#151515] border border-neutral-200 dark:border-white/10 p-5 space-y-3"
        >
          <h3 className="text-sm font-bold">Add YouTube Video</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Video Title"
              className="px-3 py-2 rounded-xl bg-neutral-50 dark:bg-[#0B0B0B] border border-neutral-300 dark:border-white/15 text-xs"
            />
            <input
              type="url"
              required
              value={youtubeUrl}
              onChange={(e) => setYoutubeUrl(e.target.value)}
              placeholder="https://www.youtube.com/watch?v=..."
              className="px-3 py-2 rounded-xl bg-neutral-50 dark:bg-[#0B0B0B] border border-neutral-300 dark:border-white/15 text-xs"
            />
            <input
              type="text"
              value={categoryLabel}
              onChange={(e) => setCategoryLabel(e.target.value)}
              placeholder="Label (BTS, Promo, Interview)"
              className="px-3 py-2 rounded-xl bg-neutral-50 dark:bg-[#0B0B0B] border border-neutral-300 dark:border-white/15 text-xs"
            />
          </div>
          <div className="flex items-center justify-between pt-1">
            <label className="inline-flex items-center gap-2 text-xs cursor-pointer">
              <input
                type="checkbox"
                checked={isFeatured}
                onChange={(e) => setIsFeatured(e.target.checked)}
              />
              <span>Set as Featured Channel Video on Homepage</span>
            </label>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#FFB52E] text-[#0B0B0B] text-xs font-extrabold cursor-pointer"
            >
              <Plus className="w-4 h-4" /> Save Video
            </button>
          </div>
        </form>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {videos.map((v) => (
            <div
              key={v.id}
              className="rounded-xl overflow-hidden bg-white dark:bg-[#1C1C1C] border border-neutral-200 dark:border-white/10"
            >
              <img src={v.thumbnailUrl} alt={v.title} className="w-full aspect-video object-cover" />
              <div className="p-3.5 space-y-2">
                <span className="text-[10px] font-bold uppercase text-[#FFB52E]">
                  {v.categoryLabel}
                </span>
                <p className="text-xs font-bold line-clamp-2">{v.title}</p>
                <div className="flex items-center justify-between pt-2 border-t border-white/10">
                  <button
                    type="button"
                    onClick={() => handleToggleFeatured(v)}
                    className={`inline-flex items-center gap-1 text-[11px] font-bold cursor-pointer ${
                      v.isFeatured ? 'text-[#FFB52E]' : 'text-neutral-500'
                    }`}
                  >
                    <Star className="w-3.5 h-3.5" />
                    {v.isFeatured ? 'Featured' : 'Set Featured'}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(v.id)}
                    className="p-1.5 text-rose-500 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </AdminLayout>
  );
}
