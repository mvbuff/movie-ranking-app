'use client';

import { useState, useEffect } from 'react';
import Image from 'next/image';
import {
  Activity,
  Film,
  Star,
  MessageSquare,
  Heart,
  Users,
  UserPlus,
  Clock,
  X,
  Trash2,
} from 'lucide-react';
import { useClickOutside } from '@/hooks/useClickOutside';
import { useUser } from '@/context/user-context';
import { useToast } from '@/context/toast-context';

interface ActivityItem {
  id: string;
  type: string;
  description: string;
  createdAt: string;
  user: {
    id: string;
    name: string | null;
    image: string | null;
  };
  metadata?: Record<string, unknown>;
  movie?: {
    id: string;
    title: string;
    year: number;
    posterUrl: string | null;
    tmdbId: string | null;
    category: string;
  };
}

interface ActivityFeedPopupProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function ActivityFeedPopup({ isOpen, onClose }: ActivityFeedPopupProps) {
  const [activities, setActivities] = useState<ActivityItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [deletingActivity, setDeletingActivity] = useState<string | null>(null);

  const { isAdmin } = useUser();
  const { showToast } = useToast();

  const modalContentRef = useClickOutside<HTMLDivElement>({
    onClickOutside: onClose,
    enabled: isOpen,
  });

  useEffect(() => {
    if (isOpen) {
      fetchActivities();
    }
  }, [isOpen]);

  const fetchActivities = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch('/api/activities?limit=25');
      if (!response.ok) {
        throw new Error('Failed to fetch activities');
      }
      const data = await response.json();
      setActivities(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setLoading(false);
    }
  };

  const getActivityIcon = (type: string) => {
    switch (type) {
      case 'MOVIE_ADDED':
        return <Film className="text-sky-400" size={14} />;
      case 'MOVIE_RATED':
        return <Star className="text-amber-400" size={14} />;
      case 'REVIEW_ADDED':
        return <MessageSquare className="text-emerald-400" size={14} />;
      case 'REVIEW_LIKED':
        return <Heart className="text-rose-400" size={14} />;
      case 'FORUM_THREAD_CREATED':
        return <Users className="text-purple-400" size={14} />;
      case 'FORUM_POST_ADDED':
        return <MessageSquare className="text-purple-300" size={14} />;
      case 'USER_REGISTERED':
        return <UserPlus className="text-emerald-400" size={14} />;
      default:
        return <Activity className="text-zinc-400" size={14} />;
    }
  };

  const formatTimeAgo = (dateString: string) => {
    const now = new Date();
    const date = new Date(dateString);
    const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);

    if (diffInSeconds < 60) return 'now';
    if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}m`;
    if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)}h`;
    if (diffInSeconds < 2592000) return `${Math.floor(diffInSeconds / 86400)}d`;

    return date.toLocaleDateString();
  };

  const handleDeleteActivity = async (activityId: string) => {
    if (!isAdmin) {
      showToast('Admin access required', 'error');
      return;
    }

    setDeletingActivity(activityId);
    const previousActivities = [...activities];
    setActivities(activities.filter((a) => a.id !== activityId));

    try {
      const response = await fetch('/api/activities', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ activityId }),
      });

      if (response.ok) {
        showToast('Activity deleted successfully', 'success');
      } else {
        setActivities(previousActivities);
        const result = await response.json();
        showToast(`Failed to delete activity: ${result.error}`, 'error');
      }
    } catch (error) {
      setActivities(previousActivities);
      console.error('Failed to delete activity:', error);
      showToast('Failed to delete activity', 'error');
    } finally {
      setDeletingActivity(null);
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 bg-black/75 backdrop-blur-md flex items-center justify-center z-50 p-4 modal-backdrop"
      data-modal-backdrop="true"
    >
      <div
        ref={modalContentRef}
        className="bg-[#13131c] border border-white/[0.1] rounded-2xl shadow-2xl w-full max-w-md max-h-[85vh] flex flex-col animate-fade-in-up overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-4 sm:p-5 border-b border-white/[0.08] bg-white/[0.02] shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-amber-500/15 border border-amber-400/25 flex items-center justify-center">
              <Activity className="text-amber-400" size={16} />
            </div>
            <div>
              <h2 className="text-base font-bold text-zinc-100">Recent Updates</h2>
              <p className="text-[11px] text-zinc-500">Live pulse from your circle</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-full text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.08] transition-colors cursor-pointer"
            title="Close"
          >
            <X size={18} />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-4 min-h-0">
          {loading ? (
            <div className="space-y-3">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="animate-pulse flex items-start gap-3 p-2">
                  <div className="w-8 h-8 bg-white/[0.07] rounded-full shrink-0" />
                  <div className="flex-1 space-y-2">
                    <div className="h-3 bg-white/[0.07] rounded w-3/4" />
                    <div className="h-2.5 bg-white/[0.05] rounded w-1/2" />
                  </div>
                </div>
              ))}
            </div>
          ) : error ? (
            <div className="text-center py-10">
              <Activity className="mx-auto mb-3 text-zinc-600" size={32} />
              <p className="text-rose-400 text-sm mb-2">Error loading activities</p>
              <p className="text-xs text-zinc-500">{error}</p>
              <button
                onClick={fetchActivities}
                className="mt-4 px-4 py-1.5 bg-amber-500 text-zinc-950 font-semibold text-xs rounded-lg hover:bg-amber-400 transition-colors cursor-pointer"
              >
                Retry
              </button>
            </div>
          ) : activities.length === 0 ? (
            <div className="text-center py-10">
              <Activity className="mx-auto mb-3 text-zinc-700" size={32} />
              <p className="text-zinc-400 text-sm">No recent activities</p>
              <p className="text-xs text-zinc-500 mt-1">Updates will appear as friends rate & review</p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {activities.map((activity) => (
                <div
                  key={activity.id}
                  className="flex items-start gap-3 p-3 rounded-xl bg-white/[0.025] hover:bg-white/[0.05] border border-white/[0.05] transition-colors group"
                >
                  <div className="w-8 h-8 rounded-full bg-white/[0.08] border border-white/[0.1] flex items-center justify-center shrink-0 overflow-hidden">
                    {activity.user.image ? (
                      <Image
                        src={activity.user.image}
                        alt={activity.user.name || 'User'}
                        width={32}
                        height={32}
                        className="rounded-full"
                      />
                    ) : (
                      <span className="text-xs font-bold text-amber-300">
                        {(activity.user.name || 'U').charAt(0).toUpperCase()}
                      </span>
                    )}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-start gap-2">
                      <div className="mt-0.5 shrink-0">{getActivityIcon(activity.type)}</div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">
                          <span className="font-semibold text-zinc-100">
                            {activity.user.name || 'Someone'}
                          </span>{' '}
                          {activity.description}
                        </p>

                        {activity.movie && (
                          <div className="mt-2 flex items-center gap-2.5 p-2 rounded-lg bg-black/35 border border-white/[0.06]">
                            {activity.movie.posterUrl && (
                              <div className="w-7 h-10 relative shrink-0 rounded overflow-hidden">
                                <Image
                                  src={activity.movie.posterUrl}
                                  alt={activity.movie.title}
                                  fill
                                  className="object-cover"
                                />
                              </div>
                            )}
                            <div className="flex-1 min-w-0">
                              <p className="text-xs font-semibold text-zinc-200 truncate">
                                {activity.movie.title}
                              </p>
                              <p className="text-[11px] text-zinc-500 font-mono-num">
                                {activity.movie.year} • {activity.movie.category}
                              </p>
                            </div>
                          </div>
                        )}

                        <div className="flex items-center justify-between mt-2">
                          <div className="flex items-center gap-1 text-[11px] text-zinc-500 font-mono-num">
                            <Clock size={10} />
                            <span>{formatTimeAgo(activity.createdAt)}</span>
                          </div>

                          {isAdmin && (
                            <button
                              onClick={() => handleDeleteActivity(activity.id)}
                              disabled={deletingActivity === activity.id}
                              className="opacity-60 group-hover:opacity-100 p-1 text-rose-400 hover:text-rose-300 transition-all disabled:opacity-50 cursor-pointer"
                              title="Delete activity (Admin only)"
                            >
                              {deletingActivity === activity.id ? (
                                <div className="animate-spin rounded-full h-3 w-3 border-2 border-rose-400 border-t-transparent" />
                              ) : (
                                <Trash2 size={12} />
                              )}
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-4 py-3 border-t border-white/[0.07] bg-white/[0.02] text-center shrink-0">
          <p className="text-[11px] text-zinc-500">Tap outside to close</p>
        </div>
      </div>
    </div>
  );
}
