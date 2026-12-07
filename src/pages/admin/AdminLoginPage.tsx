import React, { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { Lock, ShieldAlert, KeyRound, Loader2 } from 'lucide-react';
import { apiFetch, ApiError } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import { BrandLogo } from '@/components/BrandLogo';
import { SEOHead } from '@/components/SEOHead';

interface AuthStatus {
  needsInitialSetup: boolean;
  setupTokenConfigured: boolean;
}

export function AdminLoginPage() {
  const { user, loading, login, setupFirstAdmin } = useAuth();
  const navigate = useNavigate();

  const [status, setStatus] = useState<AuthStatus | null>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  // First-time setup fields (only shown when zero admins exist in DB)
  const [setupToken, setSetupToken] = useState('');
  const [setupName, setSetupName] = useState('');
  const [setupEmail, setSetupEmail] = useState('');
  const [setupPassword, setSetupPassword] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    apiFetch<AuthStatus>('/api/auth/status')
      .then(setStatus)
      .catch(() => setStatus(null));
  }, []);

  if (!loading && user) {
    return <Navigate to="/admin" replace />;
  }

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      await login(email, password);
      navigate('/admin');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Sign in failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleInitialSetup = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      await setupFirstAdmin({
        setupToken,
        name: setupName,
        email: setupEmail,
        password: setupPassword,
      });
      navigate('/admin');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Setup failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-[#0B0B0B] text-white px-4 py-10">
      <SEOHead title="Editorial Admin Sign In" noIndex />

      <div className="w-full max-w-md rounded-2xl bg-[#151515] border border-[#FFB52E]/35 p-6 sm:p-8 shadow-2xl">
        <div className="flex flex-col items-center text-center mb-6">
          <BrandLogo />
          <div className="mt-4 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FFB52E]/15 text-[#FFB52E] text-xs font-bold">
            <Lock className="w-3.5 h-3.5" />
            {status?.needsInitialSetup ? 'First-Time Admin Setup' : 'Editorial Portal Sign In'}
          </div>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-xl bg-rose-500/15 border border-rose-500/35 text-rose-300 text-xs flex items-start gap-2">
            <ShieldAlert className="w-4 h-4 flex-shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {status?.needsInitialSetup ? (
          <form onSubmit={handleInitialSetup} className="space-y-3.5">
            <p className="text-xs text-[#B8B8B8] leading-relaxed">
              No administrator account exists yet. Enter the{' '}
              <code className="text-[#FFB52E]">ADMIN_SETUP_TOKEN</code> configured in your server
              environment (or run <code className="text-[#FFB52E]">npm run setup:admin</code>) to
              provision the first administrator.
            </p>
            <input
              type="password"
              required
              value={setupToken}
              onChange={(e) => setSetupToken(e.target.value)}
              placeholder="Server ADMIN_SETUP_TOKEN"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#0B0B0B] border border-white/15 text-sm focus:outline-none focus:border-[#FFB52E]"
            />
            <input
              type="text"
              required
              value={setupName}
              onChange={(e) => setSetupName(e.target.value)}
              placeholder="Administrator Name"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#0B0B0B] border border-white/15 text-sm focus:outline-none focus:border-[#FFB52E]"
            />
            <input
              type="email"
              required
              value={setupEmail}
              onChange={(e) => setSetupEmail(e.target.value)}
              placeholder="Administrator Email"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#0B0B0B] border border-white/15 text-sm focus:outline-none focus:border-[#FFB52E]"
            />
            <input
              type="password"
              required
              minLength={10}
              value={setupPassword}
              onChange={(e) => setSetupPassword(e.target.value)}
              placeholder="Strong Password (min 10 chars, A-z + 0-9)"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#0B0B0B] border border-white/15 text-sm focus:outline-none focus:border-[#FFB52E]"
            />
            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 rounded-xl bg-[#FFB52E] hover:bg-[#e59f1f] text-[#0B0B0B] font-extrabold text-sm inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <KeyRound className="w-4 h-4" />}
              Create Administrator Account
            </button>
          </form>
        ) : (
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label htmlFor="admin-email" className="block text-xs font-semibold text-[#B8B8B8] mb-1.5">
                Email Address
              </label>
              <input
                id="admin-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="editor@example.com"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#0B0B0B] border border-white/15 text-sm focus:outline-none focus:border-[#FFB52E]"
              />
            </div>

            <div>
              <label htmlFor="admin-password" className="block text-xs font-semibold text-[#B8B8B8] mb-1.5">
                Password
              </label>
              <input
                id="admin-password"
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#0B0B0B] border border-white/15 text-sm focus:outline-none focus:border-[#FFB52E]"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 rounded-xl bg-[#FFB52E] hover:bg-[#e59f1f] text-[#0B0B0B] font-extrabold text-sm inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
              Sign In to Dashboard
            </button>
          </form>
        )}

        <div className="mt-6 pt-4 border-t border-white/10 text-center">
          <Link to="/" className="text-xs text-[#B8B8B8] hover:text-[#FFB52E]">
            &larr; Return to Public Website
          </Link>
        </div>
      </div>
    </div>
  );
}
