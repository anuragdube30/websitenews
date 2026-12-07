import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Plus,
  Edit3,
  Trash2,
  Eye,
  Save,
  Send,
  Clock,
  Archive,
  X,
  Image as ImageIcon,
  CheckCircle2,
  Loader2,
  Search,
} from 'lucide-react';
import DOMPurify from 'dompurify';
import { apiFetch, ApiError, formatDate } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import { AdminLayout } from '@/components/AdminLayout';
import { RichTextEditor } from '@/components/RichTextEditor';
import type { ArticleStatus, CategoryNode, GalleryImage, MediaAsset } from '@/types';

interface AdminArticleRow {
  id: string;
  title: string;
  slug: string;
  subtitle?: string | null;
  excerpt: string;
  contentHtml: string;
  featuredImageUrl?: string | null;
  featuredImageAlt?: string | null;
  featuredImageCaption?: string | null;
  galleryJson?: GalleryImage[] | null;
  videoUrl?: string | null;
  status: ArticleStatus;
  isFeatured: boolean;
  isTrending: boolean;
  isBreaking: boolean;
  viewsCount: number;
  seoTitle?: string | null;
  metaDescription?: string | null;
  canonicalUrl?: string | null;
  ogImageUrl?: string | null;
  scheduledFor?: string | null;
  updatedAt: string;
  categoryId: string;
  authorId: string;
  category: { id: string; name: string; slug: string };
  author: { id: string; name: string };
  tags: Array<{ id: string; name: string; slug: string }>;
}

interface EditorFormState {
  id: string | null;
  title: string;
  slug: string;
  subtitle: string;
  excerpt: string;
  contentHtml: string;
  contentJson: unknown;
  featuredImageUrl: string;
  featuredImageAlt: string;
  featuredImageCaption: string;
  galleryJson: GalleryImage[];
  videoUrl: string;
  categoryId: string;
  authorId: string;
  tagsInput: string;
  status: ArticleStatus;
  scheduledFor: string;
  isFeatured: boolean;
  isTrending: boolean;
  isBreaking: boolean;
  seoTitle: string;
  metaDescription: string;
  canonicalUrl: string;
  ogImageUrl: string;
}

const DISCONTINUED_SLUGS = new Set([
  'spoilers',
  'spoiler',
  'written-updates',
  'written-update',
  'today-episode-highlights',
  'weekly-recaps',
]);

const emptyForm = (defaultCategoryId = ''): EditorFormState => ({
  id: null,
  title: '',
  slug: '',
  subtitle: '',
  excerpt: '',
  contentHtml: '<p></p>',
  contentJson: null,
  featuredImageUrl: '',
  featuredImageAlt: '',
  featuredImageCaption: '',
  galleryJson: [],
  videoUrl: '',
  categoryId: defaultCategoryId,
  authorId: '',
  tagsInput: '',
  status: 'DRAFT',
  scheduledFor: '',
  isFeatured: false,
  isTrending: false,
  isBreaking: false,
  seoTitle: '',
  metaDescription: '',
  canonicalUrl: '',
  ogImageUrl: '',
});

export function AdminArticlesPage() {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const [articles, setArticles] = useState<AdminArticleRow[]>([]);
  const [categories, setCategories] = useState<CategoryNode[]>([]);
  const [mediaList, setMediaList] = useState<MediaAsset[]>([]);
  const [authors, setAuthors] = useState<Array<{ id: string; name: string }>>([]);

  const [statusFilter, setStatusFilter] = useState('');
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);

  const [editorOpen, setEditorOpen] = useState(false);
  const [form, setForm] = useState<EditorFormState>(() => emptyForm());
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [autosaveNote, setAutosaveNote] = useState('');
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');

  const [previewOpen, setPreviewOpen] = useState(false);
  const [mediaModalTarget, setMediaModalTarget] = useState<'featured' | 'editor' | 'gallery' | null>(null);
  const [insertEditorImg, setInsertEditorImg] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AdminArticleRow | null>(null);

  const loadArticles = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ limit: '40' });
      if (statusFilter) params.set('status', statusFilter);
      if (query.trim()) params.set('q', query.trim());
      const res = await apiFetch<{ articles: AdminArticleRow[] }>(
        `/api/admin/articles?${params.toString()}`,
      );
      setArticles(res.articles);
    } finally {
      setLoading(false);
    }
  }, [statusFilter, query]);

  useEffect(() => {
    void loadArticles();
  }, [loadArticles]);

  useEffect(() => {
    apiFetch<{ categories: CategoryNode[] }>('/api/admin/categories')
      .then((res) => setCategories(res.categories))
      .catch(() => {});
    apiFetch<{ media: MediaAsset[] }>('/api/admin/media')
      .then((res) => setMediaList(res.media))
      .catch(() => {});
    if (user?.role === 'ADMIN') {
      apiFetch<{ users: Array<{ id: string; name: string }> }>('/api/admin/users')
        .then((res) => setAuthors(res.users))
        .catch(() => {});
    }
  }, [user?.role]);

  const openEditorForArticle = useCallback((row: AdminArticleRow) => {
    setForm({
      id: row.id,
      title: row.title,
      slug: row.slug,
      subtitle: row.subtitle || '',
      excerpt: row.excerpt,
      contentHtml: row.contentHtml,
      contentJson: null,
      featuredImageUrl: row.featuredImageUrl || '',
      featuredImageAlt: row.featuredImageAlt || '',
      featuredImageCaption: row.featuredImageCaption || '',
      galleryJson: Array.isArray(row.galleryJson) ? row.galleryJson : [],
      videoUrl: row.videoUrl || '',
      categoryId: row.categoryId,
      authorId: row.authorId,
      tagsInput: row.tags.map((t) => t.name).join(', '),
      status: row.status,
      scheduledFor: row.scheduledFor
        ? new Date(row.scheduledFor).toISOString().slice(0, 16)
        : '',
      isFeatured: row.isFeatured,
      isTrending: row.isTrending,
      isBreaking: row.isBreaking,
      seoTitle: row.seoTitle || '',
      metaDescription: row.metaDescription || '',
      canonicalUrl: row.canonicalUrl || '',
      ogImageUrl: row.ogImageUrl || '',
    });
    setDirty(false);
    setAutosaveNote('');
    setError('');
    setFeedback('');
    setEditorOpen(true);
  }, []);

  // Handle ?new=1 or ?edit=<id> from Dashboard quick links
  useEffect(() => {
    const isNew = searchParams.get('new');
    const editId = searchParams.get('edit');
    if (isNew === '1') {
      setForm(emptyForm(categories[0]?.id || ''));
      setEditorOpen(true);
      setSearchParams({}, { replace: true });
    } else if (editId) {
      apiFetch<{ article: AdminArticleRow }>(`/api/admin/articles/${editId}`)
        .then((res) => openEditorForArticle(res.article))
        .catch(() => {});
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams, categories, openEditorForArticle]);

  const buildPayload = (overrideStatus?: ArticleStatus) => {
    const tags = form.tagsInput
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    return {
      title: form.title,
      slug: form.slug || undefined,
      subtitle: form.subtitle || null,
      excerpt: form.excerpt,
      contentHtml: form.contentHtml,
      contentJson: form.contentJson || undefined,
      featuredImageUrl: form.featuredImageUrl || null,
      featuredImageAlt: form.featuredImageAlt || null,
      featuredImageCaption: form.featuredImageCaption || null,
      galleryJson: form.galleryJson,
      videoUrl: form.videoUrl || null,
      categoryId: form.categoryId || categories[0]?.id,
      ...(user?.role === 'ADMIN' && form.authorId ? { authorId: form.authorId } : {}),
      tags,
      status: overrideStatus || form.status,
      scheduledFor:
        (overrideStatus || form.status) === 'SCHEDULED' && form.scheduledFor
          ? new Date(form.scheduledFor).toISOString()
          : null,
      isFeatured: form.isFeatured,
      isTrending: form.isTrending,
      isBreaking: form.isBreaking,
      seoTitle: form.seoTitle || null,
      metaDescription: form.metaDescription || null,
      canonicalUrl: form.canonicalUrl || null,
      ogImageUrl: form.ogImageUrl || null,
    };
  };

  // Reliable Auto-Save Draft mechanism (every 18 seconds when dirty)
  useEffect(() => {
    if (!editorOpen || !dirty || !form.title.trim() || !(form.categoryId || categories[0]?.id)) {
      return;
    }

    // Local draft backup
    try {
      localStorage.setItem('ts-article-draft-backup', JSON.stringify(form));
    } catch {
      // ignore storage errors
    }

    if (!form.id || form.status !== 'DRAFT') return;

    const timer = setTimeout(async () => {
      try {
        await apiFetch(`/api/admin/articles/${form.id}`, {
          method: 'PATCH',
          headers: { 'x-autosave': '1' },
          body: JSON.stringify(buildPayload('DRAFT')),
        });
        setDirty(false);
        setAutosaveNote(`Autosaved at ${new Date().toLocaleTimeString()}`);
      } catch {
        // silent retry on next edit
      }
    }, 18_000);

    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editorOpen, dirty, form]);

  const handleSave = async (targetStatus?: ArticleStatus) => {
    setSaving(true);
    setError('');
    setFeedback('');

    try {
      const payload = buildPayload(targetStatus);
      let saved: AdminArticleRow;
      if (form.id) {
        const res = await apiFetch<{ article: AdminArticleRow }>(`/api/admin/articles/${form.id}`, {
          method: 'PATCH',
          body: JSON.stringify(payload),
        });
        saved = res.article;
      } else {
        const res = await apiFetch<{ article: AdminArticleRow }>('/api/admin/articles', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        saved = res.article;
      }

      setForm((prev) => ({
        ...prev,
        id: saved.id,
        slug: saved.slug,
        status: saved.status,
      }));
      setDirty(false);
      setFeedback(`Article saved (${saved.status}).`);
      try {
        localStorage.removeItem('ts-article-draft-backup');
      } catch {
        // ignore
      }
      await loadArticles();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to save article.');
    } finally {
      setSaving(false);
    }
  };

  const handleQuickStatus = async (row: AdminArticleRow, nextStatus: ArticleStatus) => {
    try {
      await apiFetch(`/api/admin/articles/${row.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: nextStatus }),
      });
      await loadArticles();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Status update failed.');
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    try {
      await apiFetch(`/api/admin/articles/${deleteTarget.id}`, { method: 'DELETE' });
      setDeleteTarget(null);
      await loadArticles();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Delete failed.');
    }
  };

  const updateField = <K extends keyof EditorFormState>(key: K, value: EditorFormState[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setDirty(true);
  };

  const hasActiveCategorySelected = categories.some((c) => c.id === form.categoryId);

  return (
    <AdminLayout title="Articles Management">
      {!editorOpen ? (
        <div className="space-y-5">
          {/* Toolbar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2 flex-1">
              <div className="relative flex-1 min-w-[200px] max-w-sm">
                <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search articles..."
                  className="w-full pl-9 pr-3 py-2 rounded-xl bg-white dark:bg-[#151515] border border-neutral-300 dark:border-white/15 text-xs focus:outline-none focus:border-[#FFB52E]"
                />
              </div>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-3 py-2 rounded-xl bg-white dark:bg-[#151515] border border-neutral-300 dark:border-white/15 text-xs font-semibold"
              >
                <option value="">All Statuses</option>
                <option value="PUBLISHED">Published</option>
                <option value="DRAFT">Draft</option>
                <option value="SCHEDULED">Scheduled</option>
                <option value="ARCHIVED">Archived</option>
              </select>
            </div>

            <button
              type="button"
              onClick={() => {
                setForm(emptyForm(categories[0]?.id || ''));
                setDirty(false);
                setError('');
                setFeedback('');
                setEditorOpen(true);
              }}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#FFB52E] text-[#0B0B0B] text-xs font-extrabold hover:bg-[#e59f1f] cursor-pointer"
            >
              <Plus className="w-4 h-4" /> Create Article
            </button>
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-rose-500/15 text-rose-400 text-xs">{error}</div>
          )}

          {/* Articles Table */}
          <div className="rounded-2xl bg-white dark:bg-[#151515] border border-neutral-200 dark:border-white/10 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-neutral-200 dark:border-white/10 text-neutral-500 dark:text-[#B8B8B8]">
                <tr>
                  <th className="p-3.5 font-bold">Title</th>
                  <th className="p-3.5 font-bold">Category</th>
                  <th className="p-3.5 font-bold">Status</th>
                  <th className="p-3.5 font-bold">Updated</th>
                  <th className="p-3.5 font-bold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100 dark:divide-white/5">
                {loading ? (
                  <tr>
                    <td colSpan={5} className="p-8 text-center text-neutral-500">
                      Loading articles...
                    </td>
                  </tr>
                ) : articles.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="p-8 text-center text-neutral-500">
                      No articles found.
                    </td>
                  </tr>
                ) : (
                  articles.map((row) => (
                    <tr key={row.id} className="hover:bg-neutral-50 dark:hover:bg-white/[0.02]">
                      <td className="p-3.5 max-w-md">
                        <p className="font-bold text-sm line-clamp-1">{row.title}</p>
                        <p className="text-[11px] text-neutral-500 mt-0.5">
                          /{row.category.slug}/{row.slug} &bull; {row.author.name}
                        </p>
                      </td>
                      <td className="p-3.5 whitespace-nowrap font-semibold">
                        {row.category.name}
                        {DISCONTINUED_SLUGS.has(row.category.slug) && (
                          <span className="ml-1.5 text-[10px] font-normal text-neutral-400">
                            (Archived Category)
                          </span>
                        )}
                      </td>
                      <td className="p-3.5 whitespace-nowrap">
                        <span
                          className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold uppercase ${
                            row.status === 'PUBLISHED'
                              ? 'bg-emerald-500/15 text-emerald-500'
                              : row.status === 'SCHEDULED'
                                ? 'bg-sky-500/15 text-sky-400'
                                : row.status === 'ARCHIVED'
                                  ? 'bg-neutral-500/20 text-neutral-400'
                                  : 'bg-amber-500/15 text-amber-500'
                          }`}
                        >
                          {row.status}
                        </span>
                      </td>
                      <td className="p-3.5 whitespace-nowrap text-neutral-500">
                        {formatDate(row.updatedAt)}
                      </td>
                      <td className="p-3.5 whitespace-nowrap text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditorForArticle(row)}
                            title="Edit"
                            className="p-1.5 rounded-lg bg-neutral-100 dark:bg-[#1C1C1C] hover:text-[#FFB52E] cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          {row.status === 'PUBLISHED' ? (
                            <button
                              type="button"
                              onClick={() => handleQuickStatus(row, 'DRAFT')}
                              title="Unpublish to Draft"
                              className="px-2 py-1 rounded-lg bg-amber-500/15 text-amber-500 font-bold text-[10px] cursor-pointer"
                            >
                              Unpublish
                            </button>
                          ) : !DISCONTINUED_SLUGS.has(row.category.slug) ? (
                            <button
                              type="button"
                              onClick={() => handleQuickStatus(row, 'PUBLISHED')}
                              title="Publish Now"
                              className="px-2 py-1 rounded-lg bg-emerald-500/15 text-emerald-500 font-bold text-[10px] cursor-pointer"
                            >
                              Publish
                            </button>
                          ) : null}
                          <button
                            type="button"
                            onClick={() => handleQuickStatus(row, 'ARCHIVED')}
                            title="Archive"
                            className="p-1.5 rounded-lg bg-neutral-100 dark:bg-[#1C1C1C] hover:text-amber-400 cursor-pointer"
                          >
                            <Archive className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(row)}
                            title="Delete"
                            className="p-1.5 rounded-lg bg-rose-500/15 text-rose-500 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* ARTICLE EDITOR WORKSPACE */
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-neutral-200 dark:border-white/10">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setEditorOpen(false)}
                className="px-3 py-1.5 rounded-lg bg-neutral-200 dark:bg-[#1C1C1C] text-xs font-bold cursor-pointer"
              >
                &larr; Back to List
              </button>
              <span className="text-xs text-neutral-500 dark:text-[#B8B8B8]">
                {autosaveNote || (dirty ? 'Unsaved changes...' : 'All changes saved')}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setPreviewOpen(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-neutral-200 dark:bg-[#1C1C1C] text-xs font-bold cursor-pointer"
              >
                <Eye className="w-3.5 h-3.5" /> Preview
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => handleSave('DRAFT')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#FFB52E] text-[#D98200] dark:text-[#FFB52E] text-xs font-bold cursor-pointer disabled:opacity-60"
              >
                {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                Save Draft
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => handleSave('PUBLISHED')}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#FFB52E] text-[#0B0B0B] text-xs font-extrabold cursor-pointer disabled:opacity-60"
              >
                <Send className="w-3.5 h-3.5" /> Publish Now
              </button>
            </div>
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-400 text-xs">
              {error}
            </div>
          )}
          {feedback && (
            <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 text-xs flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4" />
              <span>{feedback}</span>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left Main Content Editor */}
            <div className="lg:col-span-8 space-y-4">
              <div className="rounded-2xl bg-white dark:bg-[#151515] border border-neutral-200 dark:border-white/10 p-5 space-y-4">
                <div>
                  <label className="block text-xs font-bold mb-1">Headline *</label>
                  <input
                    type="text"
                    required
                    value={form.title}
                    onChange={(e) => updateField('title', e.target.value)}
                    placeholder="Enter compelling entertainment headline..."
                    className="w-full px-3.5 py-2.5 rounded-xl bg-neutral-50 dark:bg-[#0B0B0B] border border-neutral-300 dark:border-white/15 text-base font-bold focus:outline-none focus:border-[#FFB52E]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold mb-1">Subtitle / Deck</label>
                  <input
                    type="text"
                    value={form.subtitle}
                    onChange={(e) => updateField('subtitle', e.target.value)}
                    placeholder="Optional secondary headline..."
                    className="w-full px-3.5 py-2 rounded-xl bg-neutral-50 dark:bg-[#0B0B0B] border border-neutral-300 dark:border-white/15 text-sm focus:outline-none focus:border-[#FFB52E]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold mb-1">Short Excerpt</label>
                  <textarea
                    rows={2}
                    value={form.excerpt}
                    onChange={(e) => updateField('excerpt', e.target.value)}
                    placeholder="Summary shown on article cards and search snippets..."
                    className="w-full px-3.5 py-2 rounded-xl bg-neutral-50 dark:bg-[#0B0B0B] border border-neutral-300 dark:border-white/15 text-sm focus:outline-none focus:border-[#FFB52E]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold mb-1.5">Article Body *</label>
                  <RichTextEditor
                    valueHtml={form.contentHtml}
                    onChange={(html, json) => {
                      setForm((prev) => ({ ...prev, contentHtml: html, contentJson: json }));
                      setDirty(true);
                    }}
                    onOpenMediaPicker={() => setMediaModalTarget('editor')}
                    insertImageUrl={insertEditorImg}
                    onImageInserted={() => setInsertEditorImg(null)}
                  />
                </div>
              </div>

              {/* Gallery & Video */}
              <div className="rounded-2xl bg-white dark:bg-[#151515] border border-neutral-200 dark:border-white/10 p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-extrabold">Article Photo Gallery &amp; Video</h3>
                  <button
                    type="button"
                    onClick={() => setMediaModalTarget('gallery')}
                    className="px-3 py-1.5 rounded-lg bg-[#FFB52E]/15 text-[#D98200] dark:text-[#FFB52E] text-xs font-bold cursor-pointer"
                  >
                    + Add Gallery Image
                  </button>
                </div>

                {form.galleryJson.length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {form.galleryJson.map((g, idx) => (
                      <div
                        key={`${g.url}-${idx}`}
                        className="p-2.5 rounded-xl bg-neutral-50 dark:bg-[#1C1C1C] border border-neutral-200 dark:border-white/10 space-y-2"
                      >
                        <div className="relative aspect-video rounded-lg overflow-hidden bg-black">
                          <img src={g.url} alt={g.alt} className="w-full h-full object-cover" />
                          <button
                            type="button"
                            onClick={() =>
                              updateField(
                                'galleryJson',
                                form.galleryJson.filter((_, i) => i !== idx),
                              )
                            }
                            className="absolute top-1.5 right-1.5 p-1 rounded bg-black/75 text-rose-400 cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <input
                          type="text"
                          value={g.alt}
                          onChange={(e) => {
                            const next = [...form.galleryJson];
                            next[idx] = { ...g, alt: e.target.value };
                            updateField('galleryJson', next);
                          }}
                          placeholder="Image alt text"
                          className="w-full px-2.5 py-1.5 rounded bg-white dark:bg-[#0B0B0B] border border-neutral-300 dark:border-white/10 text-xs"
                        />
                        <input
                          type="text"
                          value={g.caption}
                          onChange={(e) => {
                            const next = [...form.galleryJson];
                            next[idx] = { ...g, caption: e.target.value };
                            updateField('galleryJson', next);
                          }}
                          placeholder="Image caption"
                          className="w-full px-2.5 py-1.5 rounded bg-white dark:bg-[#0B0B0B] border border-neutral-300 dark:border-white/10 text-xs"
                        />
                      </div>
                    ))}
                  </div>
                )}

                <div>
                  <label className="block text-xs font-bold mb-1">
                    Embedded YouTube Video URL (BTS / Promo / Interview)
                  </label>
                  <input
                    type="url"
                    value={form.videoUrl}
                    onChange={(e) => updateField('videoUrl', e.target.value)}
                    placeholder="https://www.youtube.com/watch?v=..."
                    className="w-full px-3.5 py-2 rounded-xl bg-neutral-50 dark:bg-[#0B0B0B] border border-neutral-300 dark:border-white/15 text-xs"
                  />
                </div>
              </div>
            </div>

            {/* Right Sidebar Controls */}
            <div className="lg:col-span-4 space-y-4">
              {/* Publishing & Schedule */}
              <div className="rounded-2xl bg-white dark:bg-[#151515] border border-neutral-200 dark:border-white/10 p-5 space-y-3">
                <h3 className="text-sm font-extrabold">Publishing &amp; Placement</h3>

                <div>
                  <label className="block text-xs font-bold mb-1">Category *</label>
                  <select
                    value={hasActiveCategorySelected ? form.categoryId : ''}
                    onChange={(e) => updateField('categoryId', e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-neutral-50 dark:bg-[#0B0B0B] border border-neutral-300 dark:border-white/15 text-xs"
                  >
                    {!hasActiveCategorySelected && (
                      <option value="">-- Select Active Category --</option>
                    )}
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                  {form.id && !hasActiveCategorySelected && categories.length > 0 && (
                    <p className="mt-1.5 text-[11px] text-amber-500 font-medium">
                      This archived article belonged to a discontinued category. Choose an active
                      category above before publishing.
                    </p>
                  )}
                </div>

                {user?.role === 'ADMIN' && authors.length > 0 && (
                  <div>
                    <label className="block text-xs font-bold mb-1">Author</label>
                    <select
                      value={form.authorId}
                      onChange={(e) => updateField('authorId', e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-neutral-50 dark:bg-[#0B0B0B] border border-neutral-300 dark:border-white/15 text-xs"
                    >
                      <option value="">Current User ({user.name})</option>
                      {authors.map((a) => (
                        <option key={a.id} value={a.id}>
                          {a.name}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-bold mb-1">Tags (comma-separated)</label>
                  <input
                    type="text"
                    value={form.tagsInput}
                    onChange={(e) => updateField('tagsInput', e.target.value)}
                    placeholder="Anupamaa, Upcoming Twist, BTS"
                    className="w-full px-3 py-2 rounded-xl bg-neutral-50 dark:bg-[#0B0B0B] border border-neutral-300 dark:border-white/15 text-xs"
                  />
                </div>

                <div className="pt-2 space-y-2 text-xs">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.isFeatured}
                      onChange={(e) => updateField('isFeatured', e.target.checked)}
                    />
                    <span className="font-semibold">Featured in Hero Carousel</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.isTrending}
                      onChange={(e) => updateField('isTrending', e.target.checked)}
                    />
                    <span className="font-semibold">Mark as Trending Story</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.isBreaking}
                      onChange={(e) => updateField('isBreaking', e.target.checked)}
                    />
                    <span className="font-semibold text-[#F23559]">Show in Breaking News Bar</span>
                  </label>
                </div>

                <div className="pt-3 border-t border-neutral-200 dark:border-white/10 space-y-2">
                  <label className="block text-xs font-bold">Schedule Publication</label>
                  <input
                    type="datetime-local"
                    value={form.scheduledFor}
                    onChange={(e) => updateField('scheduledFor', e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-neutral-50 dark:bg-[#0B0B0B] border border-neutral-300 dark:border-white/15 text-xs"
                  />
                  <button
                    type="button"
                    disabled={saving || !form.scheduledFor}
                    onClick={() => handleSave('SCHEDULED')}
                    className="w-full inline-flex items-center justify-center gap-1.5 py-2 rounded-xl bg-sky-500/20 text-sky-400 text-xs font-bold hover:bg-sky-500/30 disabled:opacity-40 cursor-pointer"
                  >
                    <Clock className="w-3.5 h-3.5" /> Schedule Article
                  </button>
                </div>
              </div>

              {/* Featured Image */}
              <div className="rounded-2xl bg-white dark:bg-[#151515] border border-neutral-200 dark:border-white/10 p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-extrabold">Featured Cover Image</h3>
                  <button
                    type="button"
                    onClick={() => setMediaModalTarget('featured')}
                    className="inline-flex items-center gap-1 text-xs font-bold text-[#FFB52E] cursor-pointer"
                  >
                    <ImageIcon className="w-3.5 h-3.5" /> Choose Media
                  </button>
                </div>
                {form.featuredImageUrl && (
                  <img
                    src={form.featuredImageUrl}
                    alt={form.featuredImageAlt || 'Preview'}
                    className="w-full aspect-video rounded-xl object-cover border border-white/10"
                  />
                )}
                <input
                  type="text"
                  value={form.featuredImageUrl}
                  onChange={(e) => updateField('featuredImageUrl', e.target.value)}
                  placeholder="Image URL"
                  className="w-full px-3 py-2 rounded-xl bg-neutral-50 dark:bg-[#0B0B0B] border border-neutral-300 dark:border-white/15 text-xs"
                />
                <input
                  type="text"
                  value={form.featuredImageAlt}
                  onChange={(e) => updateField('featuredImageAlt', e.target.value)}
                  placeholder="Alt text (accessibility & SEO)"
                  className="w-full px-3 py-2 rounded-xl bg-neutral-50 dark:bg-[#0B0B0B] border border-neutral-300 dark:border-white/15 text-xs"
                />
                <input
                  type="text"
                  value={form.featuredImageCaption}
                  onChange={(e) => updateField('featuredImageCaption', e.target.value)}
                  placeholder="Image caption"
                  className="w-full px-3 py-2 rounded-xl bg-neutral-50 dark:bg-[#0B0B0B] border border-neutral-300 dark:border-white/15 text-xs"
                />
              </div>

              {/* SEO Settings */}
              <div className="rounded-2xl bg-white dark:bg-[#151515] border border-neutral-200 dark:border-white/10 p-5 space-y-3">
                <h3 className="text-sm font-extrabold">SEO &amp; Social Metadata</h3>
                <input
                  type="text"
                  value={form.slug}
                  onChange={(e) => updateField('slug', e.target.value)}
                  placeholder="Custom URL slug (auto-generated if blank)"
                  className="w-full px-3 py-2 rounded-xl bg-neutral-50 dark:bg-[#0B0B0B] border border-neutral-300 dark:border-white/15 text-xs"
                />
                <input
                  type="text"
                  value={form.seoTitle}
                  onChange={(e) => updateField('seoTitle', e.target.value)}
                  placeholder="SEO Title"
                  className="w-full px-3 py-2 rounded-xl bg-neutral-50 dark:bg-[#0B0B0B] border border-neutral-300 dark:border-white/15 text-xs"
                />
                <textarea
                  rows={2}
                  value={form.metaDescription}
                  onChange={(e) => updateField('metaDescription', e.target.value)}
                  placeholder="Meta Description"
                  className="w-full px-3 py-2 rounded-xl bg-neutral-50 dark:bg-[#0B0B0B] border border-neutral-300 dark:border-white/15 text-xs"
                />
                <input
                  type="url"
                  value={form.canonicalUrl}
                  onChange={(e) => updateField('canonicalUrl', e.target.value)}
                  placeholder="Canonical URL (optional)"
                  className="w-full px-3 py-2 rounded-xl bg-neutral-50 dark:bg-[#0B0B0B] border border-neutral-300 dark:border-white/15 text-xs"
                />
                <input
                  type="url"
                  value={form.ogImageUrl}
                  onChange={(e) => updateField('ogImageUrl', e.target.value)}
                  placeholder="Social Sharing OG Image URL (optional)"
                  className="w-full px-3 py-2 rounded-xl bg-neutral-50 dark:bg-[#0B0B0B] border border-neutral-300 dark:border-white/15 text-xs"
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Media Picker Modal */}
      {mediaModalTarget && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <div className="w-full max-w-3xl max-h-[85vh] overflow-y-auto rounded-2xl bg-white dark:bg-[#151515] border border-[#FFB52E]/40 p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-base">Select Image from Media Library</h3>
              <button
                type="button"
                onClick={() => setMediaModalTarget(null)}
                className="p-1.5 rounded-lg hover:bg-white/10"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {mediaList.length === 0 ? (
              <p className="text-xs text-neutral-500 py-8 text-center">
                No uploaded media items yet. Upload images in the Media Library section, or paste an image URL directly.
              </p>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {mediaList.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => {
                      if (mediaModalTarget === 'featured') {
                        updateField('featuredImageUrl', m.secureUrl);
                        if (m.altText) updateField('featuredImageAlt', m.altText);
                      } else if (mediaModalTarget === 'editor') {
                        setInsertEditorImg(m.secureUrl);
                      } else if (mediaModalTarget === 'gallery') {
                        updateField('galleryJson', [
                          ...form.galleryJson,
                          { url: m.secureUrl, alt: m.altText || '', caption: m.caption || '' },
                        ]);
                      }
                      setMediaModalTarget(null);
                    }}
                    className="group rounded-xl overflow-hidden border border-neutral-200 dark:border-white/10 hover:border-[#FFB52E] text-left cursor-pointer"
                  >
                    <img
                      src={m.secureUrl}
                      alt={m.altText || m.filename}
                      className="w-full aspect-video object-cover"
                    />
                    <p className="p-2 text-[11px] truncate">{m.filename}</p>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Preview Modal */}
      {previewOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-2xl bg-white dark:bg-[#0B0B0B] border border-[#FFB52E]/40 p-6 sm:p-8">
            <div className="flex items-center justify-between pb-3 mb-5 border-b border-neutral-200 dark:border-white/10">
              <span className="text-xs font-extrabold uppercase text-[#FFB52E]">
                Article Preview ({form.status})
              </span>
              <button
                type="button"
                onClick={() => setPreviewOpen(false)}
                className="p-1.5 rounded-lg hover:bg-white/10 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <h1 className="font-editorial text-2xl sm:text-3xl font-bold mb-2">
              {form.title || 'Untitled Article'}
            </h1>
            {form.subtitle && <p className="text-sm text-[#B8B8B8] mb-4">{form.subtitle}</p>}
            {form.featuredImageUrl && (
              <img
                src={form.featuredImageUrl}
                alt={form.featuredImageAlt}
                className="w-full max-h-80 object-cover rounded-xl mb-5"
              />
            )}
            <div
              className="article-prose"
              dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(form.contentHtml) }}
            />
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-[#151515] border border-rose-500/40 p-6">
            <h3 className="text-base font-bold mb-2">Delete Article?</h3>
            <p className="text-xs text-neutral-600 dark:text-[#B8B8B8] mb-5">
              Are you sure you want to permanently delete <strong>{deleteTarget.title}</strong>?
              This action cannot be undone.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 rounded-xl bg-neutral-200 dark:bg-[#1C1C1C] text-xs font-bold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDeleteConfirm}
                className="px-4 py-2 rounded-xl bg-rose-600 text-white text-xs font-bold cursor-pointer"
              >
                Delete Permanently
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
