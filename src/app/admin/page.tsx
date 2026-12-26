'use client';

import { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import AppNavbar from '@/components/app-navbar';
import UserSwitcher from '@/components/user-switcher';
import type { User, UserStatus } from '@prisma/client';
import { Shield, Users, BarChart3, Image as ImageIcon, RefreshCw } from 'lucide-react';

interface UserAnalytics {
  totalPageSessions: number;
  totalTimeSpent: number;
  avgTimePerSession: number;
  recentLogins: number;
  avgSessionDuration: number;
  lastLoginSessions: Array<{
    id: string;
    loginAt: string;
    logoutAt: string | null;
    duration: number | null;
    ipAddress: string | null;
    userAgent: string | null;
  }>;
  recentPageSessions: Array<{
    id: string;
    page: string;
    startTime: string;
    endTime: string | null;
    duration: number | null;
  }>;
}

interface UserWithAnalytics extends User {
  analytics: UserAnalytics;
}

type SortOption =
  | 'name'
  | 'lastLogin'
  | 'totalTime'
  | 'avgSession'
  | 'recentLogins'
  | 'avgLoginDuration';

export default function AdminPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [users, setUsers] = useState<User[]>([]);
  const [analyticsData, setAnalyticsData] = useState<UserWithAnalytics[]>([]);
  const [sortedAnalyticsData, setSortedAnalyticsData] = useState<UserWithAnalytics[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'users' | 'analytics' | 'restaurants'>('users');
  const [sortBy, setSortBy] = useState<SortOption>('lastLogin');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [refreshTimestamp, setRefreshTimestamp] = useState<number>(Date.now());

  const [restaurantImageStatus, setRestaurantImageStatus] = useState<{
    total: number;
    withImages: number;
    withoutImages: number;
    restaurantsNeedingImages: {
      id: string;
      name: string;
      address: string | null;
      location?: string | null;
      createdAt?: string;
    }[];
  } | null>(null);
  const [backfillLoading, setBackfillLoading] = useState(false);
  const [backfillResults, setBackfillResults] = useState<{
    processed: number;
    updated: number;
    failed: number;
    skipped?: number;
    success?: number;
    wouldProcess?: number;
    message?: string;
    errors?: string[];
    restaurants?: {
      id: string;
      name: string;
      location?: string | null;
    }[];
    results?: {
      restaurant: { id: string; name: string };
      status: 'success' | 'error' | 'skipped';
      photosAdded?: number;
      matchedWith?: string;
      reason?: string;
      error?: string;
    }[];
  } | null>(null);

  const triggerDataRefresh = () => setRefreshTimestamp(Date.now());

  const fetchUsers = async () => {
    setLoading(true);
    const response = await fetch('/api/admin/users');
    if (response.ok) setUsers(await response.json());
    setLoading(false);
  };

  const fetchAnalytics = async () => {
    setLoading(true);
    try {
      const response = await fetch('/api/admin/analytics');
      if (response.ok) setAnalyticsData(await response.json());
    } catch (error) {
      console.error('Analytics fetch error:', error);
    }
    setLoading(false);
  };

  const fetchRestaurantImageStatus = async () => {
    setLoading(true);
    try {
      const response = await fetch('/api/admin/backfill-restaurant-images');
      if (response.ok) setRestaurantImageStatus(await response.json());
    } catch (error) {
      console.error('Restaurant image status fetch error:', error);
    }
    setLoading(false);
  };

  const sortAnalyticsData = (
    data: UserWithAnalytics[],
    sortField: SortOption,
    order: 'asc' | 'desc'
  ) => {
    return [...data].sort((a, b) => {
      let aValue: string | number;
      let bValue: string | number;

      switch (sortField) {
        case 'name':
          aValue = a.name.toLowerCase();
          bValue = b.name.toLowerCase();
          break;
        case 'lastLogin':
          aValue =
            a.analytics.lastLoginSessions.length > 0
              ? new Date(a.analytics.lastLoginSessions[0].loginAt).getTime()
              : 0;
          bValue =
            b.analytics.lastLoginSessions.length > 0
              ? new Date(b.analytics.lastLoginSessions[0].loginAt).getTime()
              : 0;
          break;
        case 'totalTime':
          aValue = a.analytics.totalTimeSpent;
          bValue = b.analytics.totalTimeSpent;
          break;
        case 'avgSession':
          aValue = a.analytics.avgTimePerSession;
          bValue = b.analytics.avgTimePerSession;
          break;
        case 'recentLogins':
          aValue = a.analytics.recentLogins;
          bValue = b.analytics.recentLogins;
          break;
        case 'avgLoginDuration':
          aValue = a.analytics.avgSessionDuration;
          bValue = b.analytics.avgSessionDuration;
          break;
        default:
          return 0;
      }

      if (aValue < bValue) return order === 'asc' ? -1 : 1;
      if (aValue > bValue) return order === 'asc' ? 1 : -1;
      return 0;
    });
  };

  useEffect(() => {
    if (analyticsData.length > 0) {
      setSortedAnalyticsData(sortAnalyticsData(analyticsData, sortBy, sortOrder));
    }
  }, [analyticsData, sortBy, sortOrder]);

  const handleSortChange = (newSortBy: SortOption) => {
    if (sortBy === newSortBy) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(newSortBy);
      setSortOrder(newSortBy === 'name' ? 'asc' : 'desc');
    }
  };

  useEffect(() => {
    if (status === 'authenticated') {
      if (session.user.role !== 'ADMIN') {
        router.push('/');
      } else {
        if (activeTab === 'users') fetchUsers();
        else if (activeTab === 'analytics') fetchAnalytics();
        else if (activeTab === 'restaurants') fetchRestaurantImageStatus();
      }
    } else if (status === 'unauthenticated') {
      router.push('/login');
    }
  }, [session, status, router, activeTab]);

  const handleUpdateStatus = async (userId: string, newStatus: UserStatus) => {
    await fetch('/api/admin/users', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId, status: newStatus }),
    });
    fetchUsers();
  };

  const handleDeleteUser = async (userId: string) => {
    if (window.confirm('Are you sure you want to delete this user? This cannot be undone.')) {
      await fetch(`/api/admin/users?userId=${userId}`, { method: 'DELETE' });
      fetchUsers();
    }
  };

  const handleResetPassword = async (userId: string) => {
    const response = await fetch('/api/account/password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userIdForAdminReset: userId }),
    });
    const data = await response.json();
    if (response.ok) {
      alert(`Password reset successfully. Temporary password is: ${data.temporaryPassword}`);
    } else {
      alert(`Failed to reset password: ${data.error}`);
    }
  };

  const handleEditEmail = async (user: User) => {
    const nextEmail = window.prompt(
      `Enter email address for ${user.name} (leave empty to clear):`,
      user.email || ''
    );
    if (nextEmail === null) return;

    const response = await fetch('/api/admin/users', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId: user.id, email: nextEmail.trim() }),
    });
    const data = await response.json();
    if (response.ok) {
      fetchUsers();
    } else {
      alert(data.error || 'Failed to update email');
    }
  };

  const handleBackfillImages = async (dryRun = false) => {
    if (
      !dryRun &&
      !window.confirm(
        'Are you sure you want to backfill restaurant images? This will search Google Places for each restaurant without images.'
      )
    ) {
      return;
    }

    setBackfillLoading(true);
    setBackfillResults(null);
    try {
      const response = await fetch('/api/admin/backfill-restaurant-images', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ dryRun }),
      });
      if (response.ok) {
        const data = await response.json();
        setBackfillResults(data);
        if (!dryRun) setTimeout(fetchRestaurantImageStatus, 1000);
      } else {
        const error = await response.json();
        alert(`Failed to ${dryRun ? 'preview' : 'run'} backfill: ${error.error}`);
      }
    } catch {
      alert('Failed to run backfill process');
    }
    setBackfillLoading(false);
  };

  const formatDuration = (seconds: number | null) => {
    if (!seconds) return 'N/A';
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    if (hours > 0) return `${hours}h ${minutes}m`;
    if (minutes > 0) return `${minutes}m ${secs}s`;
    return `${secs}s`;
  };

  const getLastLoginText = (user: UserWithAnalytics) => {
    if (user.analytics.lastLoginSessions.length === 0) return 'Never';
    const lastLogin = new Date(user.analytics.lastLoginSessions[0].loginAt);
    const diffInHours = Math.floor((Date.now() - lastLogin.getTime()) / (1000 * 60 * 60));
    if (diffInHours < 1) return 'Just now';
    if (diffInHours < 24) return `${diffInHours}h ago`;
    return `${Math.floor(diffInHours / 24)}d ago`;
  };

  return (
    <div className="min-h-screen bg-cinema-atmosphere">
      <AppNavbar />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-7 pb-16 space-y-6">
        <div>
          <p className="text-[11px] uppercase tracking-[0.22em] text-amber-400 font-semibold mb-1 inline-flex items-center gap-1.5">
            <Shield size={12} /> Administration
          </p>
          <h1 className="font-display text-4xl text-zinc-50">Admin Console</h1>
          <p className="text-sm text-zinc-400 mt-1">
            Manage members, inspect engagement analytics, and maintain restaurant imagery.
          </p>
        </div>

        {/* User Switcher */}
        <div className="glass-panel rounded-2xl p-5 max-w-lg">
          <UserSwitcher refreshTimestamp={refreshTimestamp} onUserChange={triggerDataRefresh} />
        </div>

        {/* Tabs */}
        <div className="flex items-center gap-2 border-b border-white/[0.08] pb-3 overflow-x-auto">
          {[
            { id: 'users' as const, label: 'User Management', icon: Users },
            { id: 'analytics' as const, label: 'User Analytics', icon: BarChart3 },
            { id: 'restaurants' as const, label: 'Restaurant Images', icon: ImageIcon },
          ].map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setActiveTab(id)}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold border transition-all cursor-pointer shrink-0 ${
                activeTab === id
                  ? 'bg-amber-500/15 text-amber-300 border-amber-400/35'
                  : 'bg-white/[0.03] text-zinc-400 border-white/[0.07] hover:text-zinc-100'
              }`}
            >
              <Icon size={15} />
              <span>{label}</span>
            </button>
          ))}
        </div>

        {loading || status === 'loading' ? (
          <div className="py-16 text-center">
            <div className="animate-spin rounded-full h-9 w-9 border-2 border-amber-400/20 border-t-amber-400 mx-auto" />
          </div>
        ) : activeTab === 'users' ? (
          <div className="glass-panel rounded-2xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-white/[0.07]">
                <thead className="bg-white/[0.02] text-xs uppercase tracking-wider text-zinc-400">
                  <tr>
                    <th className="px-5 py-3.5 text-left font-semibold">Name</th>
                    <th className="px-5 py-3.5 text-left font-semibold">Email</th>
                    <th className="px-5 py-3.5 text-left font-semibold">Status</th>
                    <th className="px-5 py-3.5 text-left font-semibold">Registered</th>
                    <th className="px-5 py-3.5 text-right font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.05] text-sm">
                  {users.map((user) => (
                    <tr key={user.id} className="hover:bg-white/[0.03]">
                      <td className="px-5 py-3.5 font-medium text-zinc-100">{user.name}</td>
                      <td className="px-5 py-3.5 text-xs text-zinc-400">
                        {user.email ? (
                          <span className="text-zinc-300">{user.email}</span>
                        ) : (
                          <span className="text-zinc-600 italic">Not set</span>
                        )}
                      </td>
                      <td className="px-5 py-3.5">
                        <span
                          className={`px-2.5 py-0.5 text-xs font-semibold rounded-full border ${
                            user.status === 'ACTIVE'
                              ? 'bg-emerald-500/15 text-emerald-300 border-emerald-400/30'
                              : 'bg-amber-500/15 text-amber-300 border-amber-400/30'
                          }`}
                        >
                          {user.status}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-zinc-400 font-mono-num text-xs">
                        {new Date(user.createdAt).toLocaleDateString()}
                      </td>
                      <td className="px-5 py-3.5 text-right space-x-3 text-xs font-semibold">
                        {user.status === 'PENDING' && (
                          <button
                            onClick={() => handleUpdateStatus(user.id, 'ACTIVE')}
                            className="text-emerald-400 hover:text-emerald-300 cursor-pointer"
                          >
                            Approve
                          </button>
                        )}
                        <button
                          onClick={() => handleEditEmail(user)}
                          className="text-sky-300 hover:text-sky-200 cursor-pointer"
                        >
                          {user.email ? 'Edit Email' : 'Add Email'}
                        </button>
                        <button
                          onClick={() => handleResetPassword(user.id)}
                          className="text-amber-300 hover:text-amber-200 cursor-pointer"
                        >
                          Reset Password
                        </button>
                        <button
                          onClick={() => handleDeleteUser(user.id)}
                          className="text-rose-400 hover:text-rose-300 cursor-pointer"
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : activeTab === 'analytics' ? (
          <div className="space-y-4">
            <div className="glass-panel rounded-2xl p-4 flex flex-wrap items-center gap-2">
              <span className="text-xs text-zinc-500 mr-1">Sort by:</span>
              {(
                [
                  ['lastLogin', 'Last Login'],
                  ['totalTime', 'Total Time'],
                  ['avgSession', 'Avg Session'],
                  ['recentLogins', 'Logins (30d)'],
                  ['avgLoginDuration', 'Avg Login'],
                  ['name', 'Name'],
                ] as [SortOption, string][]
              ).map(([key, label]) => (
                <button
                  key={key}
                  onClick={() => handleSortChange(key)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium border cursor-pointer transition-colors ${
                    sortBy === key
                      ? 'bg-amber-500/15 text-amber-300 border-amber-400/35'
                      : 'bg-white/[0.04] text-zinc-400 border-white/[0.07] hover:text-zinc-100'
                  }`}
                >
                  {label} {sortBy === key ? (sortOrder === 'asc' ? '↑' : '↓') : ''}
                </button>
              ))}
            </div>

            {sortedAnalyticsData.map((user) => (
              <div key={user.id} className="glass-panel rounded-2xl p-5 space-y-4">
                <div className="flex justify-between items-start">
                  <div>
                    <h3 className="text-base font-bold text-zinc-100">{user.name}</h3>
                    <p className="text-xs text-zinc-500">{user.email || 'No email'}</p>
                  </div>
                  <span className="text-xs font-mono-num text-zinc-400">
                    Last seen: {getLastLoginText(user)}
                  </span>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
                  {[
                    { label: 'Sessions', value: user.analytics.totalPageSessions, color: 'text-sky-300' },
                    {
                      label: 'Total Time',
                      value: formatDuration(user.analytics.totalTimeSpent),
                      color: 'text-emerald-300',
                    },
                    {
                      label: 'Avg Session',
                      value: formatDuration(user.analytics.avgTimePerSession),
                      color: 'text-purple-300',
                    },
                    { label: 'Logins (30d)', value: user.analytics.recentLogins, color: 'text-amber-300' },
                    {
                      label: 'Avg Login',
                      value: formatDuration(user.analytics.avgSessionDuration),
                      color: 'text-zinc-100',
                    },
                  ].map((s) => (
                    <div
                      key={s.label}
                      className="p-3 rounded-xl bg-black/30 border border-white/[0.06]"
                    >
                      <p className="text-[11px] text-zinc-500">{s.label}</p>
                      <p className={`text-base font-mono-num font-bold mt-0.5 ${s.color}`}>
                        {s.value}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="space-y-5">
            <div className="glass-panel rounded-2xl p-6 space-y-5">
              <h2 className="text-lg font-bold text-zinc-100">Restaurant Photo Coverage</h2>
              {restaurantImageStatus && (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="p-4 rounded-xl bg-black/30 border border-white/[0.07]">
                      <p className="text-xs text-zinc-500">Total Restaurants</p>
                      <p className="text-2xl font-mono-num font-bold text-zinc-100 mt-1">
                        {restaurantImageStatus.total}
                      </p>
                    </div>
                    <div className="p-4 rounded-xl bg-emerald-500/[0.06] border border-emerald-400/20">
                      <p className="text-xs text-emerald-400">With Photos</p>
                      <p className="text-2xl font-mono-num font-bold text-emerald-300 mt-1">
                        {restaurantImageStatus.withImages}
                      </p>
                    </div>
                    <div className="p-4 rounded-xl bg-rose-500/[0.06] border border-rose-400/20">
                      <p className="text-xs text-rose-400">Missing Photos</p>
                      <p className="text-2xl font-mono-num font-bold text-rose-300 mt-1">
                        {restaurantImageStatus.withoutImages}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2.5">
                    <button
                      onClick={() => handleBackfillImages(true)}
                      disabled={backfillLoading || restaurantImageStatus.withoutImages === 0}
                      className="px-4 py-2 rounded-xl text-xs font-semibold bg-sky-500 hover:bg-sky-400 text-zinc-950 disabled:opacity-45 cursor-pointer"
                    >
                      Preview Backfill (Dry Run)
                    </button>
                    <button
                      onClick={() => handleBackfillImages(false)}
                      disabled={backfillLoading || restaurantImageStatus.withoutImages === 0}
                      className="px-4 py-2 rounded-xl text-xs font-semibold bg-emerald-500 hover:bg-emerald-400 text-zinc-950 disabled:opacity-45 cursor-pointer"
                    >
                      Run Backfill
                    </button>
                    <button
                      onClick={fetchRestaurantImageStatus}
                      disabled={backfillLoading}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-medium bg-white/[0.06] hover:bg-white/[0.12] text-zinc-200 cursor-pointer"
                    >
                      <RefreshCw size={13} /> Refresh
                    </button>
                  </div>

                  {restaurantImageStatus.restaurantsNeedingImages.length > 0 && (
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                      {restaurantImageStatus.restaurantsNeedingImages.map((r) => (
                        <div
                          key={r.id}
                          className="p-3 rounded-xl bg-black/30 border border-white/[0.06]"
                        >
                          <h4 className="font-semibold text-sm text-zinc-100">{r.name}</h4>
                          <p className="text-xs text-zinc-500 mt-0.5">
                            {r.location || r.address || 'No location'}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>

            {backfillResults && (
              <div className="glass-panel rounded-2xl p-6 space-y-3">
                <h3 className="font-semibold text-zinc-100">
                  {backfillResults.wouldProcess ? 'Backfill Preview' : 'Backfill Results'}
                </h3>
                <p className="text-sm text-zinc-400">{backfillResults.message}</p>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
