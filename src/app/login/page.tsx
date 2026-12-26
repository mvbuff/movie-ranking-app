'use client';

import { useState } from 'react';
import { signIn } from 'next-auth/react';
import Link from 'next/link';
import { Clapperboard, ArrowLeft, LogIn } from 'lucide-react';

export default function LoginPage() {
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    const result = await signIn('credentials', {
      redirect: false,
      name: identifier.trim(),
      password,
    });

    if (result?.error) {
      setError(
        result.error === 'CredentialsSignin'
          ? 'Invalid email/username or password.'
          : result.error
      );
      setSubmitting(false);
    } else if (result?.ok) {
      window.location.href = '/';
    } else {
      setSubmitting(false);
    }
  };

  return (
    <main className="min-h-screen bg-cinema-atmosphere flex flex-col items-center justify-center p-4 sm:p-8">
      <div className="w-full max-w-md space-y-6">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs text-zinc-400 hover:text-zinc-100 transition-colors"
        >
          <ArrowLeft size={14} /> Back to PeerRank
        </Link>

        <div className="glass-panel rounded-3xl p-7 sm:p-8 shadow-2xl shadow-black/60 space-y-6">
          <div className="text-center space-y-2">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-amber-400 via-amber-500 to-orange-600 flex items-center justify-center shadow-lg shadow-amber-500/25 mx-auto">
              <Clapperboard size={22} className="text-zinc-950 stroke-[2.25]" />
            </div>
            <h1 className="font-display text-3xl text-zinc-50 pt-1">
              Welcome back to <span className="italic text-amber-300">PeerRank</span>
            </h1>
            <p className="text-xs text-zinc-400">
              Sign in with your email or username to rate movies and dining spots.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="identifier" className="block text-xs font-medium text-zinc-400 mb-1.5">
                Email or Username
              </label>
              <input
                id="identifier"
                type="text"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                required
                autoComplete="username"
                placeholder="you@example.com or username"
                className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-black/45 border border-white/[0.1] placeholder:text-zinc-600 focus:outline-none focus:border-amber-400/60 focus:ring-2 focus:ring-amber-400/15"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="password" className="block text-xs font-medium text-zinc-400">
                  Password
                </label>
                <Link
                  href="/forgot-password"
                  className="text-xs font-medium text-amber-300 hover:text-amber-200 transition-colors"
                >
                  Forgot password?
                </Link>
              </div>
              <input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                autoComplete="current-password"
                placeholder="Enter your password"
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
              disabled={submitting}
              className="w-full inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 font-semibold text-sm transition-all shadow-lg shadow-amber-500/20 disabled:opacity-50 cursor-pointer"
            >
              <LogIn size={16} />
              <span>{submitting ? 'Signing in...' : 'Sign In'}</span>
            </button>
          </form>

          <p className="text-center text-xs text-zinc-400 pt-2 border-t border-white/[0.07]">
            Don&apos;t have an account?{' '}
            <Link href="/register" className="font-semibold text-amber-300 hover:text-amber-200">
              Request access
            </Link>
          </p>
        </div>
      </div>
    </main>
  );
}
