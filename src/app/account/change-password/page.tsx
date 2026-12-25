'use client';

import { useState } from 'react';
import { useSession, signIn } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { KeyRound, ArrowLeft } from 'lucide-react';

export default function ChangePasswordPage() {
  const { data: session } = useSession();
  const router = useRouter();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const isForcedReset = session?.user?.passwordResetRequired;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!newPassword) {
      setError('New password cannot be empty.');
      return;
    }
    if (!isForcedReset && !currentPassword) {
      setError('Current password is required.');
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch('/api/account/password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ currentPassword, newPassword }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to change password.');
      }

      const signInResult = await signIn('credentials', {
        redirect: false,
        name: data.userName,
        password: newPassword,
      });

      if (signInResult?.ok) {
        router.push('/');
      } else {
        router.push('/login');
      }
    } catch (err) {
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError('An unknown error occurred.');
      }
      setSubmitting(false);
    }
  };

  return (
    <main className="min-h-screen bg-cinema-atmosphere flex flex-col items-center justify-center p-4 sm:p-8">
      <div className="w-full max-w-md space-y-6">
        {!isForcedReset && (
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs text-zinc-400 hover:text-zinc-100 transition-colors"
          >
            <ArrowLeft size={14} /> Back to PeerRank
          </Link>
        )}

        <div className="glass-panel rounded-3xl p-7 sm:p-8 shadow-2xl shadow-black/60 space-y-6">
          <div className="text-center space-y-2">
            <div className="w-12 h-12 rounded-2xl bg-amber-500/15 border border-amber-400/30 flex items-center justify-center mx-auto">
              <KeyRound size={22} className="text-amber-400" />
            </div>
            <h1 className="font-display text-3xl text-zinc-50 pt-1">
              {isForcedReset ? 'Set New Password' : 'Change Password'}
            </h1>
          </div>

          {isForcedReset && (
            <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-400/30 text-amber-200 text-xs text-center">
              For your security, please set a new password before continuing.
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {!isForcedReset && (
              <div>
                <label
                  htmlFor="currentPassword"
                  className="block text-xs font-medium text-zinc-400 mb-1.5"
                >
                  Current Password
                </label>
                <input
                  id="currentPassword"
                  type="password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  required
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-black/45 border border-white/[0.1] focus:outline-none focus:border-amber-400/60"
                />
              </div>
            )}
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
                className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-black/45 border border-white/[0.1] focus:outline-none focus:border-amber-400/60"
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
              className="w-full px-6 py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 font-semibold text-sm transition-colors disabled:opacity-50 cursor-pointer"
            >
              {submitting
                ? 'Updating...'
                : isForcedReset
                ? 'Set New Password'
                : 'Update Password'}
            </button>
          </form>
        </div>
      </div>
    </main>
  );
}
