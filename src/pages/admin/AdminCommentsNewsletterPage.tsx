import { useCallback, useEffect, useState } from 'react';
import { Check, X, Trash2, Download, MailOpen, RefreshCw } from 'lucide-react';
import { apiFetch, ApiError, formatDate } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import { AdminLayout } from '@/components/AdminLayout';
import type { CommentStatus } from '@/types';

interface AdminCommentRow {
  id: string;
  authorName: string;
  authorEmail: string;
  content: string;
  status: CommentStatus;
  createdAt: string;
  article: { id: string; title: string };
}

export function AdminCommentsPage() {
  const [comments, setComments] = useState<AdminCommentRow[]>([]);
  const [statusFilter, setStatusFilter] = useState('');

  const load = useCallback(() => {
    const qs = statusFilter ? `?status=${statusFilter}` : '';
    apiFetch<{ comments: AdminCommentRow[] }>(`/api/admin/comments${qs}`)
      .then((res) => setComments(res.comments))
      .catch(() => {});
  }, [statusFilter]);

  useEffect(() => {
    load();
  }, [load]);

  const updateStatus = async (id: string, status: CommentStatus) => {
    await apiFetch(`/api/admin/comments/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    load();
  };

  const remove = async (id: string) => {
    await apiFetch(`/api/admin/comments/${id}`, { method: 'DELETE' });
    load();
  };

  return (
    <AdminLayout title="Comments Moderation">
      <div className="space-y-4">
        <div className="flex gap-2">
          {['', 'PENDING', 'APPROVED', 'REJECTED', 'SPAM'].map((st) => (
            <button
              key={st || 'ALL'}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                statusFilter === st
                  ? 'bg-[#FFB52E] text-[#0B0B0B]'
                  : 'bg-white dark:bg-[#1C1C1C] border border-neutral-200 dark:border-white/10'
              }`}
            >
              {st || 'All'}
            </button>
          ))}
        </div>

        <div className="space-y-3">
          {comments.length === 0 ? (
            <p className="text-xs text-neutral-500 p-8 text-center rounded-xl bg-white dark:bg-[#151515]">
              No comments in this queue.
            </p>
          ) : (
            comments.map((c) => (
              <div
                key={c.id}
                className="p-4 rounded-xl bg-white dark:bg-[#151515] border border-neutral-200 dark:border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-bold">{c.authorName}</span>
                    <span className="text-neutral-500">({c.authorEmail})</span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#FFB52E]/15 text-[#FFB52E]">
                      {c.status}
                    </span>
                    <span className="text-neutral-500">{formatDate(c.createdAt)}</span>
                  </div>
                  <p className="text-sm mt-1.5">{c.content}</p>
                  <p className="text-[11px] text-neutral-500 mt-1">On: {c.article.title}</p>
                </div>

                <div className="flex items-center gap-1.5 flex-shrink-0">
                  <button
                    type="button"
                    onClick={() => updateStatus(c.id, 'APPROVED')}
                    className="p-2 rounded-lg bg-emerald-500/15 text-emerald-500 cursor-pointer"
                    title="Approve"
                  >
                    <Check className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => updateStatus(c.id, 'REJECTED')}
                    className="p-2 rounded-lg bg-amber-500/15 text-amber-500 cursor-pointer"
                    title="Reject"
                  >
                    <X className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => remove(c.id)}
                    className="p-2 rounded-lg bg-rose-500/15 text-rose-500 cursor-pointer"
                    title="Delete"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </AdminLayout>
  );
}

interface SubscriberRow {
  id: string;
  email: string;
  status: string;
  source: string;
  subscribedAt: string;
}

interface ContactRow {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  isRead: boolean;
  createdAt: string;
}

export function AdminNewsletterPage() {
  const { user } = useAuth();
  const [subscribers, setSubscribers] = useState<SubscriberRow[]>([]);
  const [contacts, setContacts] = useState<ContactRow[]>([]);
  const [error, setError] = useState('');

  const load = () => {
    setError('');
    apiFetch<{ subscribers: SubscriberRow[] }>('/api/admin/newsletter')
      .then((r) => setSubscribers(r.subscribers))
      .catch((err) => setError(err instanceof ApiError ? err.message : 'Failed to load subscribers'));
    apiFetch<{ messages: ContactRow[] }>('/api/admin/contacts')
      .then((r) => setContacts(r.messages))
      .catch((err) => setError(err instanceof ApiError ? err.message : 'Failed to load inquiries'));
  };

  useEffect(() => {
    load();
  }, []);

  const toggleRead = async (msg: ContactRow) => {
    try {
      await apiFetch(`/api/admin/contacts/${msg.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ isRead: !msg.isRead }),
      });
      load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to update inquiry');
    }
  };

  const deleteContact = async (id: string) => {
    try {
      await apiFetch(`/api/admin/contacts/${id}`, { method: 'DELETE' });
      load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to delete inquiry');
    }
  };

  const toggleSubscriberStatus = async (sub: SubscriberRow) => {
    try {
      const next = sub.status === 'ACTIVE' ? 'UNSUBSCRIBED' : 'ACTIVE';
      await apiFetch(`/api/admin/newsletter/${sub.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: next }),
      });
      load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to update subscriber');
    }
  };

  const deleteSubscriber = async (id: string) => {
    try {
      await apiFetch(`/api/admin/newsletter/${id}`, { method: 'DELETE' });
      load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to delete subscriber');
    }
  };

  return (
    <AdminLayout title="Newsletter Subscribers & Contact Inbox">
      {error && (
        <div className="mb-4 p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs font-semibold text-rose-500">
          {error}
        </div>
      )}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-6 rounded-2xl bg-white dark:bg-[#151515] border border-neutral-200 dark:border-white/10 p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-extrabold">
              Newsletter Subscribers ({subscribers.length})
            </h2>
            <a
              href="/api/admin/newsletter/export"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#FFB52E] text-[#0B0B0B] text-xs font-extrabold"
            >
              <Download className="w-3.5 h-3.5" /> Export CSV
            </a>
          </div>
          <div className="space-y-2 max-h-[500px] overflow-y-auto">
            {subscribers.length === 0 ? (
              <p className="text-xs text-neutral-500">No subscribers yet.</p>
            ) : (
              subscribers.map((s) => (
                <div
                  key={s.id}
                  className="flex items-center justify-between p-2.5 rounded-xl bg-neutral-50 dark:bg-[#1C1C1C] text-xs"
                >
                  <div>
                    <p className="font-bold">{s.email}</p>
                    <p className="text-[11px] text-neutral-500">
                      {s.source} &bull; {formatDate(s.subscribedAt)}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => toggleSubscriberStatus(s)}
                      title="Toggle Active / Unsubscribed"
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold cursor-pointer ${
                        s.status === 'ACTIVE'
                          ? 'bg-emerald-500/15 text-emerald-500'
                          : 'bg-neutral-500/20 text-neutral-400'
                      }`}
                    >
                      <RefreshCw className="w-2.5 h-2.5" />
                      {s.status}
                    </button>
                    {user?.role === 'ADMIN' && (
                      <button
                        type="button"
                        onClick={() => deleteSubscriber(s.id)}
                        title="Delete Subscriber"
                        className="p-1 rounded text-rose-500 hover:bg-rose-500/15 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </section>

        <section className="lg:col-span-6 rounded-2xl bg-white dark:bg-[#151515] border border-neutral-200 dark:border-white/10 p-5">
          <h2 className="text-sm font-extrabold mb-4">Contact Messages ({contacts.length})</h2>
          <div className="space-y-3 max-h-[500px] overflow-y-auto">
            {contacts.length === 0 ? (
              <p className="text-xs text-neutral-500">No contact inquiries yet.</p>
            ) : (
              contacts.map((m) => (
                <div
                  key={m.id}
                  className={`p-3.5 rounded-xl border ${
                    m.isRead
                      ? 'bg-neutral-50 dark:bg-[#1C1C1C] border-neutral-200 dark:border-white/10'
                      : 'bg-[#FFB52E]/10 border-[#FFB52E]/40'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-xs font-extrabold">{m.subject}</p>
                      <p className="text-[11px] text-neutral-500">
                        {m.name} &lt;{m.email}&gt; &bull; {formatDate(m.createdAt)}
                      </p>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => toggleRead(m)}
                        className="p-1.5 rounded-lg bg-white/10 text-xs cursor-pointer"
                        title={m.isRead ? 'Mark Unread' : 'Mark Read'}
                      >
                        <MailOpen className="w-3.5 h-3.5" />
                      </button>
                      {user?.role === 'ADMIN' && (
                        <button
                          type="button"
                          onClick={() => deleteContact(m.id)}
                          className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-500/15 cursor-pointer"
                          title="Delete Inquiry"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                  <p className="text-xs mt-2 leading-relaxed">{m.message}</p>
                </div>
              ))
            )}
          </div>
        </section>
      </div>
    </AdminLayout>
  );
}
