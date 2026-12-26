'use client';

import { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { signIn } from 'next-auth/react';
import Link from 'next/link';
import { KeyRound, ArrowLeft, CheckCircle2, AlertTriangle } from 'lucide-react';

function ResetPasswordContent() {
  const searchParams = useSearchParams();
  const token = searchParams.get('token') || '';

  const [checking, setChecking] = useState(true);
  const [tokenValid, setTokenValid] = useState(false);
  const [tokenError, setTokenError] = useState<string | null>(null);
  const [accountName, setAccountName] = useState<string | null>(null);

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [completed, setCompleted] = useState(false);

  useEffect(() => {
    let active = true;
    const validate = async () => {
      if (!token) {
        setTokenValid(false);
        setTokenError('This password reset link is missing a token.');
        setChecking(false);
        return;
      }

      try {
        const res = await fetch(
          `/api/auth/reset-password?token=${encodeURIComponent(token)}`,
          { cache: 'no-store' }
        );
        const data = await res.json();
        if (!active) return;

        if (res.ok && data.valid) {
          setTokenValid(true);
          setAccountName(data.userName || null);
        } else {
          setTokenValid(false);
          setTokenError(data.error || 'This password reset link is invalid or has expired.');
        }
      } catch {
        if (!active) return;
        setTokenValid(false);
        setTokenError('Unable to verify reset link. Please try again.');
      } finally {
        if (active) setChecking(false);
      }
    };

    validate();
    return () => {
      active = false;
    };
  }, [token]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    if (newPassword.length < 6) {
      setSubmitError('Password must be at least 6 characters long.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setSubmitError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, newPassword }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to reset password.');
      }

      setCompleted(true);

      // Automatically sign the user in with their new password if possible
      const loginIdentifier = data.email || data.userName;
      if (loginIdentifier) {
        const signInResult = await signIn('credentials', {
          redirect: false,
          name: loginIdentifier,
          password: newPassword,
        });
        if (signInResult?.ok) {
          setTimeout(() => {
            window.location.href = '/';
          }, 1200);
        }
      }
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Failed to reset password.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="min-h-screen bg-cinema-atmosphere flex flex-col items-center justify-center p-4 sm:p-8">
      <div className="w-full max-w-md space-y-6">
        <Link
          href="/login"
          className="inline-flex items-center gap-1.5 text-xs text-zinc-400 hover:text-zinc-100 transition-colors"
        >
          <ArrowLeft size={14} /> Back to Sign In
        </Link>

        <div className="glass-panel rounded-3xl p-7 sm:p-8 shadow-2xl shadow-black/60 space-y-6">
          {checking ? (
            <div className="py-10 text-center space-y-3">
              <div className="animate-spin rounded-full h-9 w-9 border-2 border-amber-400/20 border-t-amber-400 mx-auto" />
              <p className="text-xs text-zinc-400">Verifying reset link...</p>
            </div>
          ) : completed ? (
            <div className="text-center space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-emerald-500/15 border border-emerald-400/30 flex items-center justify-center mx-auto">
                <CheckCircle2 size={24} className="text-emerald-400" />
              </div>
              <h1 className="font-display text-3xl text-zinc-50">Password Updated</h1>
              <p className="text-sm text-zinc-400">
                Your password has been reset. Signing you in now...
              </p>
              <Link
                href="/login"
                className="inline-block w-full py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 font-semibold text-sm transition-colors"
              >
                Continue to Sign In
              </Link>
            </div>
          ) : !tokenValid ? (
            <div className="text-center space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-rose-500/15 border border-rose-400/30 flex items-center justify-center mx-auto">
                <AlertTriangle size={22} className="text-rose-400" />
              </div>
              <h1 className="font-display text-3xl text-zinc-50">Link Expired</h1>
              <p className="text-sm text-zinc-400 leading-relaxed">{tokenError}</p>
              <Link
                href="/forgot-password"
                className="inline-block w-full py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 font-semibold text-sm transition-colors"
              >
                Request a New Reset Link
              </Link>
            </div>
          ) : (
            <>
              <div className="text-center space-y-2">
                <div className="w-12 h-12 rounded-2xl bg-amber-500/15 border border-amber-400/30 flex items-center justify-center mx-auto">
                  <KeyRound size={22} className="text-amber-400" />
                </div>
                <h1 className="font-display text-3xl text-zinc-50 pt-1">Choose New Password</h1>
                {accountName && (
                  <p className="text-xs text-zinc-400">
                    Resetting password for <span className="text-zinc-200 font-semibold">{accountName}</span>
                  </p>
                )}
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label
                    htmlFor="newPassword"
                    className="block text-xs font-medium text-zinc-400 mb-1.5"
                  >
                    New Password
                  </label>
                  <input
                    id="newPassword"
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    required
                    minLength={6}
                    autoComplete="new-password"
                    placeholder="At least 6 characters"
                    className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-black/45 border border-white/[0.1] placeholder:text-zinc-600 focus:outline-none focus:border-amber-400/60 focus:ring-2 focus:ring-amber-400/15"
                  />
                </div>

                <div>
                  <label
                    htmlFor="confirmPassword"
                    className="block text-xs font-medium text-zinc-400 mb-1.5"
                  >
                    Confirm New Password
                  </label>
                  <input
                    id="confirmPassword"
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    required
                    minLength={6}
                    autoComplete="new-password"
                    placeholder="Re-enter your new password"
                    className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-black/45 border border-white/[0.1] placeholder:text-zinc-600 focus:outline-none focus:border-amber-400/60 focus:ring-2 focus:ring-amber-400/15"
                  />
                </div>

                {submitError && (
                  <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs">
                    {submitError}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full px-6 py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 font-semibold text-sm transition-all shadow-lg shadow-amber-500/20 disabled:opacity-50 cursor-pointer"
                >
                  {submitting ? 'Updating Password...' : 'Save New Password'}
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </main>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen bg-cinema-atmosphere flex items-center justify-center">
          <div className="animate-spin rounded-full h-9 w-9 border-2 border-amber-400/20 border-t-amber-400" />
        </main>
      }
    >
      <ResetPasswordContent />
    </Suspense>
  );
}
