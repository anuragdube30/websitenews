import React, { useEffect, useState } from 'react';
import { UserPlus, Shield, Save, CheckCircle2 } from 'lucide-react';
import { apiFetch, ApiError, formatDate } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import { AdminLayout } from '@/components/AdminLayout';
import type { UserRole } from '@/types';

interface AdminUserRow {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  isActive: boolean;
  lastLoginAt?: string | null;
  _count: { articles: number };
}

export function AdminUsersPage() {
  const { user } = useAuth();
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<UserRole>('EDITOR');
  const [error, setError] = useState('');

  const load = () => {
    if (user?.role !== 'ADMIN') return;
    apiFetch<{ users: AdminUserRow[] }>('/api/admin/users')
      .then((res) => setUsers(res.users))
      .catch(() => {});
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.role]);

  if (user?.role !== 'ADMIN') {
    return (
      <AdminLayout title="Users & Roles">
        <div className="p-8 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-sm text-rose-400">
          Only Administrators can manage user accounts and roles.
        </div>
      </AdminLayout>
    );
  }

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      await apiFetch('/api/admin/users', {
        method: 'POST',
        body: JSON.stringify({ name, email, password, role }),
      });
      setName('');
      setEmail('');
      setPassword('');
      load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to create user');
    }
  };

  const toggleActive = async (row: AdminUserRow) => {
    setError('');
    try {
      await apiFetch(`/api/admin/users/${row.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ isActive: !row.isActive }),
      });
      load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Update failed');
    }
  };

  const toggleRole = async (row: AdminUserRow) => {
    setError('');
    try {
      await apiFetch(`/api/admin/users/${row.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ role: row.role === 'ADMIN' ? 'EDITOR' : 'ADMIN' }),
      });
      load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Role change failed');
    }
  };

  return (
    <AdminLayout title="Users & Role Permissions">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form
          onSubmit={handleCreate}
          className="lg:col-span-4 rounded-2xl bg-white dark:bg-[#151515] border border-neutral-200 dark:border-white/10 p-5 space-y-3 h-fit"
        >
          <h2 className="text-sm font-extrabold flex items-center gap-2">
            <UserPlus className="w-4 h-4 text-[#FFB52E]" /> Add Team Member
          </h2>
          {error && <p className="text-xs text-rose-500">{error}</p>}
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Full Name"
            className="w-full px-3 py-2 rounded-xl bg-neutral-50 dark:bg-[#0B0B0B] border border-neutral-300 dark:border-white/15 text-xs"
          />
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Email Address"
            className="w-full px-3 py-2 rounded-xl bg-neutral-50 dark:bg-[#0B0B0B] border border-neutral-300 dark:border-white/15 text-xs"
          />
          <input
            type="password"
            required
            minLength={10}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Password (min 10 chars, A-z + 0-9)"
            className="w-full px-3 py-2 rounded-xl bg-neutral-50 dark:bg-[#0B0B0B] border border-neutral-300 dark:border-white/15 text-xs"
          />
          <select
            value={role}
            onChange={(e) => setRole(e.target.value as UserRole)}
            className="w-full px-3 py-2 rounded-xl bg-neutral-50 dark:bg-[#0B0B0B] border border-neutral-300 dark:border-white/15 text-xs"
          >
            <option value="EDITOR">Role: EDITOR</option>
            <option value="ADMIN">Role: ADMIN</option>
          </select>
          <button
            type="submit"
            className="w-full py-2.5 rounded-xl bg-[#FFB52E] text-[#0B0B0B] text-xs font-extrabold cursor-pointer"
          >
            Create Account
          </button>
        </form>

        <div className="lg:col-span-8 rounded-2xl bg-white dark:bg-[#151515] border border-neutral-200 dark:border-white/10 p-5 space-y-3">
          <h2 className="text-sm font-extrabold flex items-center gap-2">
            <Shield className="w-4 h-4 text-[#FFB52E]" /> Team Accounts ({users.length})
          </h2>
          {users.map((u) => (
            <div
              key={u.id}
              className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl bg-neutral-50 dark:bg-[#1C1C1C] border border-neutral-200 dark:border-white/10 text-xs"
            >
              <div>
                <p className="font-bold text-sm">{u.name}</p>
                <p className="text-neutral-500">
                  {u.email} &bull; {u._count.articles} article(s) &bull; Last login:{' '}
                  {formatDate(u.lastLoginAt)}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => toggleRole(u)}
                  className="px-2.5 py-1 rounded-lg bg-[#FFB52E]/15 text-[#FFB52E] font-bold cursor-pointer"
                >
                  {u.role}
                </button>
                <button
                  type="button"
                  onClick={() => toggleActive(u)}
                  className={`px-2.5 py-1 rounded-lg font-bold cursor-pointer ${
                    u.isActive
                      ? 'bg-emerald-500/15 text-emerald-500'
                      : 'bg-rose-500/15 text-rose-500'
                  }`}
                >
                  {u.isActive ? 'Active' : 'Disabled'}
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </AdminLayout>
  );
}

export function AdminSettingsPage() {
  const { user } = useAuth();
  const [settings, setSettings] = useState<Record<string, string>>({});
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (user?.role !== 'ADMIN') return;
    apiFetch<{ settings: Array<{ key: string; value: string }> }>('/api/admin/settings')
      .then((res) => {
        const map: Record<string, string> = {};
        for (const item of res.settings) map[item.key] = item.value;
        setSettings(map);
      })
      .catch(() => {});
  }, [user?.role]);

  if (user?.role !== 'ADMIN') {
    return (
      <AdminLayout title="Site Settings">
        <div className="p-8 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-sm text-rose-400">
          Only Administrators can modify global site settings.
        </div>
      </AdminLayout>
    );
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaved(false);
    await apiFetch('/api/admin/settings', {
      method: 'PUT',
      body: JSON.stringify({ settings }),
    });
    setSaved(true);
  };

  const fields = [
    { key: 'site_name', label: 'Publication Name' },
    { key: 'tagline', label: 'Tagline' },
    { key: 'youtube_url', label: 'Official YouTube Channel URL' },
    { key: 'instagram_url', label: 'Official Instagram URL' },
    { key: 'facebook_url', label: 'Official Facebook URL' },
    { key: 'whatsapp_number', label: 'WhatsApp Contact Number' },
    { key: 'default_seo_title', label: 'Default SEO Title' },
    { key: 'default_meta_description', label: 'Default Meta Description' },
  ];

  return (
    <AdminLayout title="Site Settings">
      <form
        onSubmit={handleSave}
        className="max-w-3xl rounded-2xl bg-white dark:bg-[#151515] border border-neutral-200 dark:border-white/10 p-6 space-y-4"
      >
        {fields.map((f) => (
          <div key={f.key}>
            <label className="block text-xs font-bold mb-1">{f.label}</label>
            <input
              type="text"
              value={settings[f.key] || ''}
              onChange={(e) => setSettings((prev) => ({ ...prev, [f.key]: e.target.value }))}
              className="w-full px-3.5 py-2.5 rounded-xl bg-neutral-50 dark:bg-[#0B0B0B] border border-neutral-300 dark:border-white/15 text-sm"
            />
          </div>
        ))}

        <div className="flex items-center gap-3 pt-2">
          <button
            type="submit"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#FFB52E] text-[#0B0B0B] text-xs font-extrabold cursor-pointer"
          >
            <Save className="w-4 h-4" /> Save Settings
          </button>
          {saved && (
            <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-500">
              <CheckCircle2 className="w-4 h-4" /> Settings saved.
            </span>
          )}
        </div>
      </form>
    </AdminLayout>
  );
}
