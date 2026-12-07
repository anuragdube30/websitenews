import React, { useState } from 'react';
import { Mail, CheckCircle2, AlertCircle, Loader2 } from 'lucide-react';
import { apiFetch, ApiError } from '@/lib/api';

export function NewsletterWidget({ source = 'homepage' }: { source?: string }) {
  const [email, setEmail] = useState('');
  const [mode, setMode] = useState<'subscribe' | 'unsubscribe'>('subscribe');
  const [status, setStatus] = useState<'idle' | 'submitting' | 'success' | 'error'>('idle');
  const [feedback, setFeedback] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = email.trim();
    if (!trimmed) {
      setStatus('error');
      setFeedback('Please enter your email address.');
      return;
    }

    setStatus('submitting');
    setFeedback('');

    try {
      const endpoint =
        mode === 'subscribe'
          ? '/api/public/newsletter/subscribe'
          : '/api/public/newsletter/unsubscribe';
      const payload = mode === 'subscribe' ? { email: trimmed, source } : { email: trimmed };

      const res = await apiFetch<{ message: string }>(endpoint, {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      setStatus('success');
      setFeedback(res.message);
      setEmail('');
    } catch (err) {
      setStatus('error');
      setFeedback(
        err instanceof ApiError ? err.message : 'Request failed. Please try again.',
      );
    }
  };

  return (
    <section
      aria-labelledby="newsletter-heading"
      className="rounded-xl bg-white dark:bg-[#1C1C1C] border border-neutral-200 dark:border-[#FFB52E]/30 p-5 shadow-sm"
    >
      <div className="flex items-center justify-between gap-2 mb-1.5">
        <div className="flex items-center gap-2.5">
          <span className="p-2 rounded-lg bg-[#FFB52E]/15 text-[#D98200] dark:text-[#FFB52E]">
            <Mail className="w-5 h-5" />
          </span>
          <h2 id="newsletter-heading" className="text-lg font-bold text-neutral-900 dark:text-white">
            Newsletter
          </h2>
        </div>
        <button
          type="button"
          onClick={() => {
            setMode((m) => (m === 'subscribe' ? 'unsubscribe' : 'subscribe'));
            setStatus('idle');
            setFeedback('');
          }}
          className="text-[11px] font-semibold text-neutral-500 dark:text-[#B8B8B8] hover:text-[#FFB52E] underline cursor-pointer"
        >
          {mode === 'subscribe' ? 'Unsubscribe' : 'Subscribe instead'}
        </button>
      </div>
      <p className="text-xs text-neutral-600 dark:text-[#B8B8B8] mb-4">
        {mode === 'subscribe'
          ? 'Get the latest TV serial news, upcoming episode previews & BTS stories directly in your inbox!'
          : 'Enter your email address below to unsubscribe from TELLY SHINE ENTERTAINMENT updates.'}
      </p>

      <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-2">
        <label htmlFor="newsletter-email" className="sr-only">
          Email address
        </label>
        <input
          id="newsletter-email"
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Enter your email address"
          className="flex-1 min-w-0 px-3.5 py-2.5 rounded-lg text-sm bg-neutral-100 dark:bg-[#151515] border border-neutral-300 dark:border-white/15 text-neutral-900 dark:text-white placeholder:text-neutral-500 focus:outline-none focus:border-[#FFB52E]"
        />
        <button
          type="submit"
          disabled={status === 'submitting'}
          className="px-4 py-2.5 rounded-lg text-sm font-bold bg-[#FFB52E] hover:bg-[#e59f1f] text-[#0B0B0B] transition-colors disabled:opacity-60 inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
        >
          {status === 'submitting' ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Saving...
            </>
          ) : mode === 'subscribe' ? (
            'Subscribe'
          ) : (
            'Unsubscribe'
          )}
        </button>
      </form>

      {feedback && (
        <div
          role="status"
          className={`mt-3 flex items-start gap-2 text-xs font-medium rounded-lg p-2.5 ${
            status === 'success'
              ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30'
              : 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border border-rose-500/30'
          }`}
        >
          {status === 'success' ? (
            <CheckCircle2 className="w-4 h-4 flex-shrink-0 mt-0.5" />
          ) : (
            <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
          )}
          <span>{feedback}</span>
        </div>
      )}
    </section>
  );
}
