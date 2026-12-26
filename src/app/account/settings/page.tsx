'use client';

import { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import Link from 'next/link';
import AppNavbar from '@/components/app-navbar';
import { useToast } from '@/context/toast-context';
import { Mail, KeyRound, CheckCircle2, ShieldCheck } from 'lucide-react';

export default function AccountSettingsPage() {
  const { update: updateSession } = useSession();
  const { showToast } = useToast();

  const [userName, setUserName] = useState('');
  const [email, setEmail] = useState('');
  const [savedEmail, setSavedEmail] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const res = await fetch('/api/account/email', { cache: 'no-store' });
        if (res.ok) {
          const data = await res.json();
          setUserName(data.name || '');
          setEmail(data.email || '');
          setSavedEmail(data.email || null);
        }
      } catch (err) {
        console.error('Failed to load account settings:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchProfile();
  }, []);

  const handleSaveEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);

    try {
      const res = await fetch('/api/account/email', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim() }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to update email.');
      }

      setSavedEmail(data.user.email);
      setEmail(data.user.email);
      await updateSession({ email: data.user.email });
      showToast('Email saved! You can now sign in or reset your password with it.', 'success');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update email.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-cinema-atmosphere">
      <AppNavbar />

      <main className="max-w-xl mx-auto px-4 sm:px-6 pt-10 pb-16 space-y-6">
        <div>
          <p className="text-[11px] uppercase tracking-[0.22em] text-amber-400 font-semibold mb-1.5">
            Account Security
          </p>
          <h1 className="font-display text-4xl text-zinc-50">
            Account <span className="italic text-amber-300">Settings</span>
          </h1>
          <p className="text-sm text-zinc-400 mt-1">
            Keep an email address on file so you can sign in by email or recover your password.
          </p>
        </div>

        {loading ? (
          <div className="glass-panel rounded-3xl p-10 text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-2 border-amber-400/20 border-t-amber-400 mx-auto" />
          </div>
        ) : (
          <div className="space-y-4">
            {/* Email Card */}
            <div className="glass-panel rounded-3xl p-6 space-y-5">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-amber-500/15 border border-amber-400/30 flex items-center justify-center">
                    <Mail size={19} className="text-amber-400" />
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-zinc-100">Email Address</h2>
                    <p className="text-xs text-zinc-400">Account: {userName}</p>
                  </div>
                </div>
                {savedEmail && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-emerald-500/15 text-emerald-300 border border-emerald-400/30">
                    <CheckCircle2 size={12} /> On File
                  </span>
                )}
              </div>

              <form onSubmit={handleSaveEmail} className="space-y-4">
                <div>
                  <label htmlFor="email" className="block text-xs font-medium text-zinc-400 mb-1.5">
                    Recovery & Login Email
                  </label>
                  <input
                    id="email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    placeholder="you@example.com"
                    className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-black/45 border border-white/[0.1] placeholder:text-zinc-600 focus:outline-none focus:border-amber-400/60 focus:ring-2 focus:ring-amber-400/15"
                  />
                </div>

                {error && (
                  <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs">
                    {error}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={saving || email.trim().toLowerCase() === (savedEmail || '').toLowerCase()}
                  className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 font-semibold text-sm transition-colors disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
                >
                  {saving ? 'Saving...' : savedEmail ? 'Update Email' : 'Save Email'}
                </button>
              </form>
            </div>

            {/* Password Link Card */}
            <div className="glass-panel rounded-3xl p-6 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-white/[0.05] border border-white/[0.1] flex items-center justify-center">
                  <ShieldCheck size={19} className="text-zinc-300" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-zinc-100">Password</h2>
                  <p className="text-xs text-zinc-400">Update your password anytime</p>
                </div>
              </div>
              <Link
                href="/account/change-password"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-white/[0.07] hover:bg-white/[0.12] text-zinc-100 border border-white/[0.1] transition-colors shrink-0"
              >
                <KeyRound size={14} /> Change
              </Link>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
