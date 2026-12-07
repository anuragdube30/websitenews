import React, { useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { apiFetch, ApiError } from '@/lib/api';
import { AdminLayout } from '@/components/AdminLayout';
import type { CategoryNode, TagItem } from '@/types';

export function AdminCategoriesPage() {
  const [categories, setCategories] = useState<CategoryNode[]>([]);
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [description, setDescription] = useState('');
  const [parentId, setParentId] = useState('');
  const [sortOrder, setSortOrder] = useState(0);
  const [error, setError] = useState('');

  const load = () => {
    apiFetch<{ categories: CategoryNode[] }>('/api/admin/categories')
      .then((res) => setCategories(res.categories))
      .catch(() => {});
  };

  useEffect(() => {
    load();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const normalizedName = name.trim().toLowerCase().replace(/\s+/g, ' ');
    const normalizedSlug = slug.trim().toLowerCase();
    if (
      ['spoilers', 'spoiler', 'written updates', 'written update'].includes(normalizedName) ||
      ['spoilers', 'spoiler', 'written-updates', 'written-update', 'today-episode-highlights', 'weekly-recaps'].includes(normalizedSlug)
    ) {
      setError('The Spoilers and Written Updates categories have been permanently discontinued.');
      return;
    }
    try {
      await apiFetch('/api/admin/categories', {
        method: 'POST',
        body: JSON.stringify({
          name,
          slug: slug || undefined,
          description: description || null,
          parentId: parentId || null,
          sortOrder: Number(sortOrder),
        }),
      });
      setName('');
      setSlug('');
      setDescription('');
      setParentId('');
      load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to create category');
    }
  };

  const handleDelete = async (id: string) => {
    setError('');
    try {
      await apiFetch(`/api/admin/categories/${id}`, { method: 'DELETE' });
      load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Delete failed');
    }
  };

  return (
    <AdminLayout title="Categories Management">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form
          onSubmit={handleCreate}
          className="lg:col-span-4 rounded-2xl bg-white dark:bg-[#151515] border border-neutral-200 dark:border-white/10 p-5 space-y-3 h-fit"
        >
          <h2 className="text-sm font-extrabold">Add New Category</h2>
          {error && <p className="text-xs text-rose-500">{error}</p>}
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Category Name"
            className="w-full px-3 py-2 rounded-xl bg-neutral-50 dark:bg-[#0B0B0B] border border-neutral-300 dark:border-white/15 text-xs"
          />
          <input
            type="text"
            value={slug}
            onChange={(e) => setSlug(e.target.value)}
            placeholder="Slug (optional)"
            className="w-full px-3 py-2 rounded-xl bg-neutral-50 dark:bg-[#0B0B0B] border border-neutral-300 dark:border-white/15 text-xs"
          />
          <select
            value={parentId}
            onChange={(e) => setParentId(e.target.value)}
            className="w-full px-3 py-2 rounded-xl bg-neutral-50 dark:bg-[#0B0B0B] border border-neutral-300 dark:border-white/15 text-xs"
          >
            <option value="">Top-Level Category</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                Child of: {c.name}
              </option>
            ))}
          </select>
          <input
            type="number"
            value={sortOrder}
            onChange={(e) => setSortOrder(Number(e.target.value))}
            placeholder="Sort Order"
            className="w-full px-3 py-2 rounded-xl bg-neutral-50 dark:bg-[#0B0B0B] border border-neutral-300 dark:border-white/15 text-xs"
          />
          <textarea
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Category description"
            className="w-full px-3 py-2 rounded-xl bg-neutral-50 dark:bg-[#0B0B0B] border border-neutral-300 dark:border-white/15 text-xs"
          />
          <button
            type="submit"
            className="w-full py-2.5 rounded-xl bg-[#FFB52E] text-[#0B0B0B] text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Create Category
          </button>
        </form>

        <div className="lg:col-span-8 rounded-2xl bg-white dark:bg-[#151515] border border-neutral-200 dark:border-white/10 p-5">
          <h2 className="text-sm font-extrabold mb-4">All Categories ({categories.length})</h2>
          <div className="space-y-2">
            {categories.map((cat) => (
              <div
                key={cat.id}
                className="flex items-center justify-between p-3 rounded-xl bg-neutral-50 dark:bg-[#1C1C1C] border border-neutral-200 dark:border-white/10"
              >
                <div>
                  <p className="text-sm font-bold">{cat.name}</p>
                  <p className="text-[11px] text-neutral-500">
                    /{cat.slug} &bull; {cat._count?.articles ?? 0} article(s)
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleDelete(cat.id)}
                  className="p-2 rounded-lg text-rose-500 hover:bg-rose-500/15 cursor-pointer"
                  title="Delete category"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}

export function AdminTagsPage() {
  const [tags, setTags] = useState<TagItem[]>([]);
  const [name, setName] = useState('');
  const [error, setError] = useState('');

  const load = () => {
    apiFetch<{ tags: TagItem[] }>('/api/admin/tags')
      .then((res) => setTags(res.tags))
      .catch(() => {});
  };

  useEffect(() => {
    load();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      await apiFetch('/api/admin/tags', {
        method: 'POST',
        body: JSON.stringify({ name }),
      });
      setName('');
      load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to create tag');
    }
  };

  const handleDelete = async (id: string) => {
    await apiFetch(`/api/admin/tags/${id}`, { method: 'DELETE' });
    load();
  };

  return (
    <AdminLayout title="Tags Management">
      <div className="max-w-3xl space-y-6">
        <form onSubmit={handleCreate} className="flex gap-2">
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="New tag name (e.g. Yeh Rishta Kya Kehlata Hai)"
            className="flex-1 px-4 py-2.5 rounded-xl bg-white dark:bg-[#151515] border border-neutral-300 dark:border-white/15 text-sm"
          />
          <button
            type="submit"
            className="px-5 py-2.5 rounded-xl bg-[#FFB52E] text-[#0B0B0B] text-xs font-extrabold cursor-pointer"
          >
            Add Tag
          </button>
        </form>
        {error && <p className="text-xs text-rose-500">{error}</p>}

        <div className="flex flex-wrap gap-2">
          {tags.map((tag) => (
            <div
              key={tag.id}
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white dark:bg-[#1C1C1C] border border-neutral-200 dark:border-white/10 text-xs font-semibold"
            >
              <span>#{tag.name}</span>
              <span className="text-[10px] text-neutral-500">({tag._count?.articles ?? 0})</span>
              <button
                type="button"
                onClick={() => handleDelete(tag.id)}
                className="text-rose-500 hover:text-rose-400 cursor-pointer"
                title="Delete tag"
              >
                <Trash2 className="w-3 h-3" />
              </button>
            </div>
          ))}
        </div>
      </div>
    </AdminLayout>
  );
}
