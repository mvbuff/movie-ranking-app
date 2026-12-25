'use client';

import { useState, useEffect } from 'react';
import Image from 'next/image';
import {
  Activity,
  Film,
  Star,
  MessageSquare,
  Heart,
  Plus,
  Minus,
  Users,
  UserPlus,
  Clock,
} from 'lucide-react';
import TmdbLink from './tmdb-link';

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
  review?: {
    id: string;
    text: string;
    movie: {
      id: string;
      title: string;
    };
  };
  thread?: {
    id: string;
    title: string;
    category: {
      name: string;
    };
  };
}

interface ActivityFeedProps {
  limit?: number;
}

export default function ActivityFeed({ limit }: ActivityFeedProps) {
  const [activities, setActivities] = useState<ActivityItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchActivities = async () => {
      try {
        const url = `/api/activities${limit ? `?limit=${limit}` : ''}`;
        const response = await fetch(url);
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

    fetchActivities();
  }, [limit]);

  const getActivityIcon = (type: string) => {
    switch (type) {
      case 'MOVIE_ADDED':
        return <Film className="text-sky-400" size={15} />;
      case 'MOVIE_RATED':
        return <Star className="text-amber-400" size={15} />;
      case 'REVIEW_ADDED':
        return <MessageSquare className="text-emerald-400" size={15} />;
      case 'REVIEW_LIKED':
        return <Heart className="text-rose-400" size={15} />;
      case 'WATCHLIST_ADDED':
        return <Plus className="text-amber-400" size={15} />;
      case 'WATCHLIST_REMOVED':
        return <Minus className="text-zinc-400" size={15} />;
      case 'FORUM_THREAD_CREATED':
        return <Users className="text-purple-400" size={15} />;
      case 'FORUM_POST_ADDED':
        return <MessageSquare className="text-purple-300" size={15} />;
      case 'USER_REGISTERED':
        return <UserPlus className="text-emerald-400" size={15} />;
      default:
        return <Activity className="text-zinc-400" size={15} />;
    }
  };

  const formatTimeAgo = (dateString: string) => {
    const now = new Date();
    const date = new Date(dateString);
    const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);

    if (diffInSeconds < 60) return 'Just now';
    if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}m ago`;
    if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)}h ago`;
    if (diffInSeconds < 2592000) return `${Math.floor(diffInSeconds / 86400)}d ago`;

    return date.toLocaleDateString();
  };

  if (loading) {
    return (
      <div className="glass-panel rounded-2xl p-6">
        <div className="flex items-center gap-2 mb-4">
          <Activity className="text-amber-400" size={18} />
          <h2 className="text-base font-semibold text-zinc-100">Recent Updates</h2>
        </div>
        <div className="space-y-3">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="animate-pulse flex items-start gap-3">
              <div className="w-8 h-8 bg-white/[0.06] rounded-full" />
              <div className="flex-1 space-y-2">
                <div className="h-3.5 bg-white/[0.06] rounded w-3/4" />
                <div className="h-2.5 bg-white/[0.04] rounded w-1/2" />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="glass-panel rounded-2xl p-6">
        <p className="text-rose-400 text-sm">Error loading activities: {error}</p>
      </div>
    );
  }

  if (activities.length === 0) {
    return (
      <div className="glass-panel rounded-2xl p-8 text-center">
        <Activity className="mx-auto mb-3 text-zinc-600" size={32} />
        <p className="text-zinc-400 text-sm">No recent activities yet</p>
      </div>
    );
  }

  return (
    <div className="glass-panel rounded-2xl p-5">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Activity className="text-amber-400" size={18} />
          <h2 className="text-base font-semibold text-zinc-100">Recent Updates</h2>
        </div>
        <span className="text-xs font-mono-num text-zinc-500">{activities.length} items</span>
      </div>

      <div className="space-y-2.5">
        {activities.map((activity) => (
          <div
            key={activity.id}
            className="p-3 rounded-xl bg-white/[0.025] border border-white/[0.06] hover:bg-white/[0.05] transition-colors"
          >
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-full bg-white/[0.07] flex items-center justify-center shrink-0 overflow-hidden">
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
                  <div className="mt-0.5">{getActivityIcon(activity.type)}</div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-zinc-300">
                      <span className="font-semibold text-zinc-100">
                        {activity.user.name || 'Someone'}
                      </span>{' '}
                      {activity.description}
                    </p>

                    {activity.movie && (
                      <div className="mt-2 flex items-center gap-2">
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
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-medium text-zinc-200 truncate">
                            {activity.movie.title} ({activity.movie.year})
                          </p>
                          <span className="text-[11px] text-zinc-500 capitalize">
                            {activity.movie.category.toLowerCase()}
                          </span>
                        </div>
                        {activity.movie.tmdbId && <TmdbLink tmdbId={activity.movie.tmdbId} />}
                      </div>
                    )}

                    {activity.thread && (
                      <div className="mt-1.5">
                        <p className="text-xs font-medium text-zinc-200 truncate">
                          {activity.thread.title}
                        </p>
                        <span className="text-[11px] text-zinc-500">
                          in {activity.thread.category.name}
                        </span>
                      </div>
                    )}

                    <div className="flex items-center gap-1 mt-1.5 text-[11px] text-zinc-500 font-mono-num">
                      <Clock size={10} />
                      <span>{formatTimeAgo(activity.createdAt)}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
