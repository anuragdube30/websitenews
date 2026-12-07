import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  FileText,
  CheckCircle2,
  FileEdit,
  Clock,
  FolderTree,
  Users,
  Plus,
  MessageSquare,
  Mail,
  Activity,
} from 'lucide-react';
import { apiFetch, formatDate } from '@/lib/api';
import { AdminLayout } from '@/components/AdminLayout';

interface DashboardResponse {
  stats: {
    totalArticles: number;
    publishedArticles: number;
    draftArticles: number;
    scheduledArticles: number;
    archivedArticles: number;
    totalCategories: number;
    totalSubscribers: number;
    pendingComments: number;
    unreadContacts: number;
  };
  recentArticles: Array<{
    id: string;
    title: string;
    slug: string;
    status: string;
    viewsCount: number;
    updatedAt: string;
    category: { name: string; slug: string };
    author: { name: string };
  }>;
  recentActivity: Array<{
    id: string;
    action: string;
    summary: string;
    createdAt: string;
    user?: { name: string; role: string } | null;
  }>;
}

export function AdminDashboardPage() {
  const [data, setData] = useState<DashboardResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    apiFetch<DashboardResponse>('/api/admin/dashboard')
      .then((res) => {
        setData(res);
        setError('');
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : 'Failed to load dashboard metrics.');
      })
      .finally(() => setLoading(false));
  }, []);

  const statCards = data
    ? [
        { label: 'Total Articles', value: data.stats.totalArticles, icon: FileText, color: 'text-[#FFB52E]' },
        { label: 'Published', value: data.stats.publishedArticles, icon: CheckCircle2, color: 'text-emerald-500' },
        { label: 'Drafts', value: data.stats.draftArticles, icon: FileEdit, color: 'text-amber-500' },
        { label: 'Scheduled', value: data.stats.scheduledArticles, icon: Clock, color: 'text-sky-500' },
        { label: 'Categories', value: data.stats.totalCategories, icon: FolderTree, color: 'text-indigo-400' },
        { label: 'Subscribers', value: data.stats.totalSubscribers, icon: Users, color: 'text-pink-500' },
      ]
    : [];

  return (
    <AdminLayout title="Editorial Dashboard">
      <div className="space-y-6">
        {/* Quick Publishing Bar */}
        <div className="rounded-2xl bg-white dark:bg-[#151515] border border-neutral-200 dark:border-[#FFB52E]/30 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-extrabold">Quick Publishing Actions</h2>
            <p className="text-xs text-neutral-500 dark:text-[#B8B8B8]">
              Create breaking news, TV serial features, BTS photo stories, or schedule upcoming episodes.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              to="/admin/articles?new=1"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#FFB52E] text-[#0B0B0B] text-xs font-extrabold hover:bg-[#e59f1f]"
            >
              <Plus className="w-4 h-4" /> New Article
            </Link>
            <Link
              to="/admin/media"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-[#1C1C1C] border border-neutral-200 dark:border-white/15 text-xs font-bold"
            >
              Upload Media
            </Link>
            <Link
              to="/admin/comments"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-[#1C1C1C] border border-neutral-200 dark:border-white/15 text-xs font-bold"
            >
              <MessageSquare className="w-3.5 h-3.5 text-[#FFB52E]" />
              Pending Comments ({data?.stats.pendingComments ?? 0})
            </Link>
            <Link
              to="/admin/newsletter"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-[#1C1C1C] border border-neutral-200 dark:border-white/15 text-xs font-bold"
            >
              <Mail className="w-3.5 h-3.5 text-[#FFB52E]" />
              Inbox ({data?.stats.unreadContacts ?? 0})
            </Link>
          </div>
        </div>

        {/* Stat Cards */}
        {error && (
          <div className="rounded-xl p-4 bg-rose-500/10 border border-rose-500/30 text-xs font-semibold text-rose-500">
            {error}
          </div>
        )}
        {loading ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 animate-pulse">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className="h-24 rounded-xl bg-neutral-200 dark:bg-[#1C1C1C]" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
            {statCards.map((card) => {
              const Icon = card.icon;
              return (
                <div
                  key={card.label}
                  className="rounded-xl bg-white dark:bg-[#1C1C1C] border border-neutral-200 dark:border-white/10 p-4"
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-semibold text-neutral-500 dark:text-[#B8B8B8]">
                      {card.label}
                    </span>
                    <Icon className={`w-4 h-4 ${card.color}`} />
                  </div>
                  <p className="text-2xl font-extrabold">{card.value}</p>
                </div>
              );
            })}
          </div>
        )}

        {/* Recent Articles & Activity */}
        {data && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <section className="lg:col-span-7 rounded-2xl bg-white dark:bg-[#151515] border border-neutral-200 dark:border-white/10 p-5">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-sm font-extrabold uppercase tracking-wider">Recent Articles</h2>
                <Link to="/admin/articles" className="text-xs font-bold text-[#FFB52E] hover:underline">
                  Manage All &rarr;
                </Link>
              </div>
              <div className="space-y-2.5">
                {data.recentArticles.map((art) => (
                  <Link
                    key={art.id}
                    to={`/admin/articles?edit=${art.id}`}
                    className="flex items-center justify-between gap-3 p-3 rounded-xl bg-neutral-50 dark:bg-[#1C1C1C] border border-neutral-200 dark:border-white/10 hover:border-[#FFB52E]"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-bold truncate">{art.title}</p>
                      <p className="text-xs text-neutral-500 dark:text-[#B8B8B8] mt-0.5">
                        {art.category.name} &bull; {art.author.name} &bull; {formatDate(art.updatedAt)}
                      </p>
                    </div>
                    <span
                      className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold uppercase flex-shrink-0 ${
                        art.status === 'PUBLISHED'
                          ? 'bg-emerald-500/15 text-emerald-500'
                          : art.status === 'SCHEDULED'
                            ? 'bg-sky-500/15 text-sky-400'
                            : art.status === 'ARCHIVED'
                              ? 'bg-neutral-500/20 text-neutral-400'
                              : 'bg-amber-500/15 text-amber-500'
                      }`}
                    >
                      {art.status}
                    </span>
                  </Link>
                ))}
              </div>
            </section>

            <section className="lg:col-span-5 rounded-2xl bg-white dark:bg-[#151515] border border-neutral-200 dark:border-white/10 p-5">
              <h2 className="text-sm font-extrabold uppercase tracking-wider flex items-center gap-2 mb-4">
                <Activity className="w-4 h-4 text-[#FFB52E]" /> Recent Activity
              </h2>
              <div className="space-y-3">
                {data.recentActivity.length === 0 ? (
                  <p className="text-xs text-neutral-500">No activity recorded yet.</p>
                ) : (
                  data.recentActivity.map((log) => (
                    <div
                      key={log.id}
                      className="text-xs pb-2.5 border-b border-neutral-100 dark:border-white/5 last:border-0"
                    >
                      <p className="font-medium text-neutral-800 dark:text-neutral-200">
                        {log.summary}
                      </p>
                      <p className="text-[11px] text-neutral-500 mt-0.5">
                        {log.action} &bull; {formatDate(log.createdAt)}
                      </p>
                    </div>
                  ))
                )}
              </div>
            </section>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
