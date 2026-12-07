import React, { useCallback, useEffect, useState } from 'react';
import { UploadCloud, Search, Trash2, Copy, Check, AlertTriangle, Loader2, X, Edit3 } from 'lucide-react';
import { apiFetch, ApiError } from '@/lib/api';
import { AdminLayout } from '@/components/AdminLayout';
import type { MediaAsset } from '@/types';

export function AdminMediaPage() {
  const [media, setMedia] = useState<MediaAsset[]>([]);
  const [cloudinaryConfigured, setCloudinaryConfigured] = useState(true);
  const [query, setQuery] = useState('');
  const [folderFilter, setFolderFilter] = useState('all');

  const [file, setFile] = useState<File | null>(null);
  const [uploadFolder, setUploadFolder] = useState('articles');
  const [altText, setAltText] = useState('');
  const [caption, setCaption] = useState('');
  const [uploading, setUploading] = useState(false);

  const [error, setError] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [previewItem, setPreviewItem] = useState<MediaAsset | null>(null);
  const [editingItem, setEditingItem] = useState<MediaAsset | null>(null);
  const [editAlt, setEditAlt] = useState('');
  const [editCaption, setEditCaption] = useState('');
  const [editFolder, setEditFolder] = useState('articles');
  const [savingMeta, setSavingMeta] = useState(false);

  const loadMedia = useCallback(async () => {
    const params = new URLSearchParams();
    if (query.trim()) params.set('q', query.trim());
    if (folderFilter !== 'all') params.set('folder', folderFilter);
    const res = await apiFetch<{ media: MediaAsset[]; cloudinaryConfigured: boolean }>(
      `/api/admin/media?${params.toString()}`,
    );
    setMedia(res.media);
    setCloudinaryConfigured(res.cloudinaryConfigured);
  }, [query, folderFilter]);

  useEffect(() => {
    void loadMedia();
  }, [loadMedia]);

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) return;
    setUploading(true);
    setError('');
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('folder', uploadFolder);
      formData.append('altText', altText);
      formData.append('caption', caption);

      await apiFetch('/api/admin/media/upload', {
        method: 'POST',
        body: formData,
      });
      setFile(null);
      setAltText('');
      setCaption('');
      await loadMedia();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Upload failed.');
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (item: MediaAsset) => {
    setError('');
    try {
      await apiFetch(`/api/admin/media/${item.id}`, { method: 'DELETE' });
      await loadMedia();
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        if (window.confirm(`${err.message}\n\nForce delete this image anyway?`)) {
          try {
            await apiFetch(`/api/admin/media/${item.id}?force=true`, { method: 'DELETE' });
            await loadMedia();
          } catch (forceErr) {
            setError(forceErr instanceof ApiError ? forceErr.message : 'Failed to delete media.');
          }
        }
        return;
      }
      setError(err instanceof ApiError ? err.message : 'Failed to delete media.');
    }
  };

  const openEditMeta = (item: MediaAsset) => {
    setEditingItem(item);
    setEditAlt(item.altText || '');
    setEditCaption(item.caption || '');
    setEditFolder(item.folder || 'articles');
  };

  const handleSaveMeta = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingItem) return;
    setSavingMeta(true);
    setError('');
    try {
      await apiFetch(`/api/admin/media/${editingItem.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          altText: editAlt,
          caption: editCaption,
          folder: editFolder,
        }),
      });
      setEditingItem(null);
      await loadMedia();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to update metadata.');
    } finally {
      setSavingMeta(false);
    }
  };

  const handleCopy = async (item: MediaAsset) => {
    await navigator.clipboard.writeText(item.secureUrl);
    setCopiedId(item.id);
    setTimeout(() => setCopiedId(null), 1500);
  };

  return (
    <AdminLayout title="Media Library (Cloudinary)">
      <div className="space-y-6">
        {!cloudinaryConfigured && (
          <div className="p-4 rounded-2xl bg-amber-500/15 border border-amber-500/40 text-amber-200 text-xs flex items-start gap-2.5">
            <AlertTriangle className="w-5 h-5 text-amber-400 flex-shrink-0" />
            <div>
              <p className="font-bold text-amber-300">Cloudinary Credentials Not Configured</p>
              <p className="mt-1">
                Set <code>CLOUDINARY_CLOUD_NAME</code>, <code>CLOUDINARY_API_KEY</code>, and{' '}
                <code>CLOUDINARY_API_SECRET</code> in <code>.env</code> to enable direct image
                uploads.
              </p>
            </div>
          </div>
        )}

        {/* Upload Form */}
        <form
          onSubmit={handleUpload}
          className="rounded-2xl bg-white dark:bg-[#151515] border border-neutral-200 dark:border-white/10 p-5 space-y-4"
        >
          <h2 className="text-sm font-extrabold flex items-center gap-2">
            <UploadCloud className="w-4 h-4 text-[#FFB52E]" /> Upload New Image
          </h2>
          {error && <p className="text-xs text-rose-500">{error}</p>}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              required
              onChange={(e) => setFile(e.target.files?.[0] || null)}
              className="px-3 py-2 rounded-xl bg-neutral-50 dark:bg-[#0B0B0B] border border-neutral-300 dark:border-white/15 text-xs"
            />
            <select
              value={uploadFolder}
              onChange={(e) => setUploadFolder(e.target.value)}
              className="px-3 py-2 rounded-xl bg-neutral-50 dark:bg-[#0B0B0B] border border-neutral-300 dark:border-white/15 text-xs"
            >
              <option value="articles">Folder: articles</option>
              <option value="thumbnails">Folder: thumbnails</option>
              <option value="bts">Folder: bts</option>
              <option value="celebrities">Folder: celebrities</option>
            </select>
            <input
              type="text"
              value={altText}
              onChange={(e) => setAltText(e.target.value)}
              placeholder="Alt text (SEO & accessibility)"
              className="px-3 py-2 rounded-xl bg-neutral-50 dark:bg-[#0B0B0B] border border-neutral-300 dark:border-white/15 text-xs"
            />
            <input
              type="text"
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              placeholder="Caption (optional)"
              className="px-3 py-2 rounded-xl bg-neutral-50 dark:bg-[#0B0B0B] border border-neutral-300 dark:border-white/15 text-xs"
            />
          </div>
          <button
            type="submit"
            disabled={uploading || !cloudinaryConfigured}
            className="px-5 py-2.5 rounded-xl bg-[#FFB52E] text-[#0B0B0B] text-xs font-extrabold inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
          >
            {uploading && <Loader2 className="w-4 h-4 animate-spin" />}
            Upload to Cloudinary
          </button>
        </form>

        {/* Search & Filter */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[200px] max-w-sm">
            <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search filename or alt text..."
              className="w-full pl-9 pr-3 py-2 rounded-xl bg-white dark:bg-[#151515] border border-neutral-300 dark:border-white/15 text-xs"
            />
          </div>
          <select
            value={folderFilter}
            onChange={(e) => setFolderFilter(e.target.value)}
            className="px-3 py-2 rounded-xl bg-white dark:bg-[#151515] border border-neutral-300 dark:border-white/15 text-xs"
          >
            <option value="all">All Folders</option>
            <option value="articles">articles</option>
            <option value="thumbnails">thumbnails</option>
            <option value="bts">bts</option>
            <option value="celebrities">celebrities</option>
          </select>
        </div>

        {/* Media Grid */}
        {media.length === 0 ? (
          <div className="rounded-2xl bg-white dark:bg-[#151515] border border-neutral-200 dark:border-white/10 p-10 text-center text-xs text-neutral-500">
            No media items found. Upload images above once Cloudinary is configured.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {media.map((item) => (
              <div
                key={item.id}
                className="rounded-xl overflow-hidden bg-white dark:bg-[#1C1C1C] border border-neutral-200 dark:border-white/10"
              >
                <button
                  type="button"
                  onClick={() => setPreviewItem(item)}
                  className="w-full aspect-video bg-black block cursor-pointer"
                >
                  <img
                    src={item.secureUrl}
                    alt={item.altText || item.filename}
                    className="w-full h-full object-cover"
                  />
                </button>
                <div className="p-3 space-y-2">
                  <p className="text-xs font-bold truncate">{item.filename}</p>
                  <p className="text-[11px] text-neutral-500 truncate">
                    {item.folder} &bull; {item.width}x{item.height}
                  </p>
                  <div className="flex items-center justify-between pt-1">
                    <button
                      type="button"
                      onClick={() => handleCopy(item)}
                      className="inline-flex items-center gap-1 text-[11px] font-bold text-[#FFB52E] cursor-pointer"
                    >
                      {copiedId === item.id ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      {copiedId === item.id ? 'Copied' : 'Copy URL'}
                    </button>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openEditMeta(item)}
                        className="p-1.5 rounded-lg text-neutral-500 hover:text-[#FFB52E] hover:bg-white/10 cursor-pointer"
                        title="Edit Metadata"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(item)}
                        className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-500/15 cursor-pointer"
                        title="Delete Media"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {editingItem && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveMeta}
            className="max-w-md w-full rounded-2xl bg-[#151515] border border-[#FFB52E]/40 p-5 text-white space-y-3"
          >
            <div className="flex justify-between items-center">
              <p className="text-sm font-bold truncate">Edit Image Metadata</p>
              <button
                type="button"
                onClick={() => setEditingItem(null)}
                className="p-1 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-[#B8B8B8] mb-1">Folder</label>
              <select
                value={editFolder}
                onChange={(e) => setEditFolder(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[#0B0B0B] border border-white/15 text-xs"
              >
                <option value="articles">articles</option>
                <option value="thumbnails">thumbnails</option>
                <option value="bts">bts</option>
                <option value="celebrities">celebrities</option>
                <option value="general">general</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-[#B8B8B8] mb-1">
                Alt Text (SEO &amp; Accessibility)
              </label>
              <input
                type="text"
                value={editAlt}
                onChange={(e) => setEditAlt(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[#0B0B0B] border border-white/15 text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-[#B8B8B8] mb-1">Caption</label>
              <input
                type="text"
                value={editCaption}
                onChange={(e) => setEditCaption(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[#0B0B0B] border border-white/15 text-xs"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingItem(null)}
                className="px-4 py-2 rounded-xl bg-white/10 text-xs font-bold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingMeta}
                className="px-4 py-2 rounded-xl bg-[#FFB52E] text-[#0B0B0B] text-xs font-extrabold cursor-pointer disabled:opacity-60"
              >
                {savingMeta ? 'Saving...' : 'Save Metadata'}
              </button>
            </div>
          </form>
        </div>
      )}

      {previewItem && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="max-w-2xl w-full rounded-2xl bg-[#151515] border border-[#FFB52E]/40 p-5 text-white">
            <div className="flex justify-between items-center mb-3">
              <p className="text-sm font-bold truncate">{previewItem.filename}</p>
              <button type="button" onClick={() => setPreviewItem(null)} className="p-1 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <img
              src={previewItem.secureUrl}
              alt={previewItem.altText || previewItem.filename}
              className="w-full max-h-[65vh] object-contain rounded-xl bg-black"
            />
            {previewItem.altText && (
              <p className="text-xs text-[#B8B8B8] mt-2">Alt: {previewItem.altText}</p>
            )}
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
