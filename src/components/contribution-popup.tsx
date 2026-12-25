'use client';

import { useState, useEffect, Fragment } from 'react';
import { X, Trophy, ChevronUp, ChevronDown, Users } from 'lucide-react';
import { useClickOutside } from '@/hooks/useClickOutside';

interface ContributionStats {
  id: string;
  name: string;
  joinedDate: string;
  statistics: {
    additions: number;
    ratings: number;
    reviews: number;
    likes: number;
    forumActivity: number;
  };
  breakdown: {
    movies: {
      additions: number;
      ratings: number;
      reviews: number;
    };
    restaurants: {
      additions: number;
      ratings: number;
      reviews: number;
    };
    forum: {
      threads: number;
      posts: number;
    };
    likes: {
      reviewLikes: number;
      restaurantReviewLikes: number;
    };
  };
}

interface DatabaseStats {
  movies: number;
  series: number;
  documentaries: number;
  restaurants: number;
  total: number;
}

interface ContributionPopupProps {
  isOpen: boolean;
  onClose: () => void;
}

type SortField = 'name' | 'additions' | 'ratings' | 'reviews' | 'likes';
type SortOrder = 'asc' | 'desc';

export default function ContributionPopup({ isOpen, onClose }: ContributionPopupProps) {
  const [contributors, setContributors] = useState<ContributionStats[]>([]);
  const [databaseStats, setDatabaseStats] = useState<DatabaseStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [sortField, setSortField] = useState<SortField>('additions');
  const [sortOrder, setSortOrder] = useState<SortOrder>('desc');
  const [expandedUser, setExpandedUser] = useState<string | null>(null);

  const modalContentRef = useClickOutside<HTMLDivElement>({
    onClickOutside: onClose,
    enabled: isOpen,
  });

  useEffect(() => {
    if (isOpen) {
      fetchContributors();
    }
  }, [isOpen]);

  const fetchContributors = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch('/api/contributions');
      if (!response.ok) {
        throw new Error('Failed to fetch contribution statistics');
      }
      const data = await response.json();
      setDatabaseStats(data.databaseStats);
      setContributors(data.contributors);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setLoading(false);
    }
  };

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortOrder('desc');
    }
  };

  const activeContributors = contributors.filter((contributor) => {
    const stats = contributor.statistics;
    return stats.additions > 0 || stats.ratings > 0 || stats.reviews > 0 || stats.likes > 0;
  });

  const sortedContributors = [...activeContributors].sort((a, b) => {
    let aValue: number | string;
    let bValue: number | string;

    switch (sortField) {
      case 'name':
        aValue = a.name.toLowerCase();
        bValue = b.name.toLowerCase();
        break;
      default:
        aValue = a.statistics[sortField];
        bValue = b.statistics[sortField];
        break;
    }

    if (aValue < bValue) return sortOrder === 'asc' ? -1 : 1;
    if (aValue > bValue) return sortOrder === 'asc' ? 1 : -1;
    return 0;
  });

  const getSortIcon = (field: SortField) => {
    if (sortField !== field) return null;
    return sortOrder === 'asc' ? <ChevronUp size={13} /> : <ChevronDown size={13} />;
  };

  const toggleUserExpansion = (userId: string) => {
    setExpandedUser(expandedUser === userId ? null : userId);
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 bg-black/75 backdrop-blur-md flex items-center justify-center z-50 p-4 modal-backdrop"
      data-modal-backdrop="true"
    >
      <div
        ref={modalContentRef}
        className="bg-[#13131c] border border-white/[0.1] rounded-2xl shadow-2xl w-full max-w-5xl max-h-[90vh] flex flex-col animate-fade-in-up overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-white/[0.08] bg-white/[0.02] shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-amber-500/15 border border-amber-400/25 flex items-center justify-center">
              <Trophy className="text-amber-400" size={18} />
            </div>
            <div>
              <h2 className="font-display text-2xl text-zinc-50 leading-none">
                Contributor Leaderboard
              </h2>
              <p className="text-xs text-zinc-500 mt-1">
                Library overview & member stats across Cinema, Dining, and Forum
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-full text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.08] transition-colors cursor-pointer"
            title="Close"
          >
            <X size={20} />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {loading && (
            <div className="flex items-center justify-center h-40">
              <div className="animate-spin rounded-full h-8 w-8 border-2 border-amber-400/20 border-t-amber-400" />
            </div>
          )}

          {error && (
            <div className="flex items-center justify-center h-32 text-center">
              <div>
                <Users className="mx-auto text-zinc-600 mb-2" size={24} />
                <p className="text-rose-400 text-sm">{error}</p>
              </div>
            </div>
          )}

          {/* Database Overview */}
          {!loading && !error && databaseStats && (
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              {[
                { label: 'Movies', value: databaseStats.movies, color: 'text-amber-300' },
                { label: 'Series', value: databaseStats.series, color: 'text-purple-300' },
                { label: 'Docs', value: databaseStats.documentaries, color: 'text-sky-300' },
                { label: 'Restaurants', value: databaseStats.restaurants, color: 'text-emerald-300' },
                { label: 'Total Catalog', value: databaseStats.total, color: 'text-zinc-50' },
              ].map((stat, idx) => (
                <div
                  key={stat.label}
                  className={`p-3.5 rounded-xl bg-white/[0.03] border border-white/[0.07] text-center ${
                    idx === 4 ? 'col-span-2 sm:col-span-1 bg-amber-500/[0.06] border-amber-400/20' : ''
                  }`}
                >
                  <div className={`text-2xl font-mono-num font-bold ${stat.color}`}>
                    {stat.value}
                  </div>
                  <div className="text-[11px] uppercase tracking-wider text-zinc-500 mt-0.5">
                    {stat.label}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Contributors Table */}
          {!loading && !error && (
            <div className="rounded-xl border border-white/[0.08] overflow-hidden bg-black/25">
              <div className="overflow-x-auto">
                <table className="w-full border-collapse min-w-[520px]">
                  <thead className="bg-white/[0.03] border-b border-white/[0.07] text-xs uppercase tracking-wider text-zinc-400">
                    <tr>
                      <th
                        className="text-left p-3.5 font-semibold cursor-pointer hover:text-zinc-100 transition-colors"
                        onClick={() => handleSort('name')}
                      >
                        <div className="flex items-center gap-1">
                          <span>Member</span>
                          {getSortIcon('name')}
                        </div>
                      </th>
                      <th
                        className="text-center p-3.5 font-semibold cursor-pointer hover:text-zinc-100 transition-colors"
                        onClick={() => handleSort('additions')}
                      >
                        <div className="flex items-center justify-center gap-1">
                          <span>Added</span>
                          {getSortIcon('additions')}
                        </div>
                      </th>
                      <th
                        className="text-center p-3.5 font-semibold cursor-pointer hover:text-zinc-100 transition-colors"
                        onClick={() => handleSort('ratings')}
                      >
                        <div className="flex items-center justify-center gap-1">
                          <span>Ratings</span>
                          {getSortIcon('ratings')}
                        </div>
                      </th>
                      <th
                        className="text-center p-3.5 font-semibold cursor-pointer hover:text-zinc-100 transition-colors"
                        onClick={() => handleSort('reviews')}
                      >
                        <div className="flex items-center justify-center gap-1">
                          <span>Reviews</span>
                          {getSortIcon('reviews')}
                        </div>
                      </th>
                      <th
                        className="text-center p-3.5 font-semibold cursor-pointer hover:text-zinc-100 transition-colors"
                        onClick={() => handleSort('likes')}
                      >
                        <div className="flex items-center justify-center gap-1">
                          <span>Likes</span>
                          {getSortIcon('likes')}
                        </div>
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.05]">
                    {sortedContributors.map((contributor, index) => (
                      <Fragment key={contributor.id}>
                        <tr
                          className="hover:bg-white/[0.04] transition-colors cursor-pointer"
                          onClick={() => toggleUserExpansion(contributor.id)}
                        >
                          <td className="p-3.5">
                            <div className="flex items-center gap-2.5">
                              <span className="text-xs font-mono-num text-zinc-500 w-5">
                                #{index + 1}
                              </span>
                              {expandedUser === contributor.id ? (
                                <ChevronUp size={14} className="text-amber-400 shrink-0" />
                              ) : (
                                <ChevronDown size={14} className="text-zinc-500 shrink-0" />
                              )}
                              <span className="font-semibold text-zinc-100 text-sm truncate">
                                {contributor.name}
                              </span>
                            </div>
                          </td>
                          <td className="p-3.5 text-center font-mono-num text-sm text-zinc-300">
                            {contributor.statistics.additions}
                          </td>
                          <td className="p-3.5 text-center font-mono-num text-sm text-amber-300 font-semibold">
                            {contributor.statistics.ratings}
                          </td>
                          <td className="p-3.5 text-center font-mono-num text-sm text-zinc-300">
                            {contributor.statistics.reviews}
                          </td>
                          <td className="p-3.5 text-center font-mono-num text-sm text-rose-300">
                            {contributor.statistics.likes}
                          </td>
                        </tr>

                        {expandedUser === contributor.id && (
                          <tr className="bg-white/[0.02]">
                            <td colSpan={5} className="p-4">
                              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                                <div className="p-3 rounded-xl bg-black/40 border border-white/[0.06] space-y-1">
                                  <h4 className="font-semibold text-amber-300 mb-1.5">Cinema</h4>
                                  <div className="flex justify-between text-zinc-400">
                                    <span>Added</span>
                                    <span className="font-mono-num text-zinc-200">
                                      {contributor.breakdown.movies.additions}
                                    </span>
                                  </div>
                                  <div className="flex justify-between text-zinc-400">
                                    <span>Rated</span>
                                    <span className="font-mono-num text-zinc-200">
                                      {contributor.breakdown.movies.ratings}
                                    </span>
                                  </div>
                                  <div className="flex justify-between text-zinc-400">
                                    <span>Reviewed</span>
                                    <span className="font-mono-num text-zinc-200">
                                      {contributor.breakdown.movies.reviews}
                                    </span>
                                  </div>
                                </div>

                                <div className="p-3 rounded-xl bg-black/40 border border-white/[0.06] space-y-1">
                                  <h4 className="font-semibold text-emerald-300 mb-1.5">Dining</h4>
                                  <div className="flex justify-between text-zinc-400">
                                    <span>Added</span>
                                    <span className="font-mono-num text-zinc-200">
                                      {contributor.breakdown.restaurants.additions}
                                    </span>
                                  </div>
                                  <div className="flex justify-between text-zinc-400">
                                    <span>Rated</span>
                                    <span className="font-mono-num text-zinc-200">
                                      {contributor.breakdown.restaurants.ratings}
                                    </span>
                                  </div>
                                  <div className="flex justify-between text-zinc-400">
                                    <span>Reviewed</span>
                                    <span className="font-mono-num text-zinc-200">
                                      {contributor.breakdown.restaurants.reviews}
                                    </span>
                                  </div>
                                </div>

                                <div className="p-3 rounded-xl bg-black/40 border border-white/[0.06] space-y-1">
                                  <h4 className="font-semibold text-purple-300 mb-1.5">Community</h4>
                                  <div className="flex justify-between text-zinc-400">
                                    <span>Forum Threads</span>
                                    <span className="font-mono-num text-zinc-200">
                                      {contributor.breakdown.forum.threads}
                                    </span>
                                  </div>
                                  <div className="flex justify-between text-zinc-400">
                                    <span>Forum Posts</span>
                                    <span className="font-mono-num text-zinc-200">
                                      {contributor.breakdown.forum.posts}
                                    </span>
                                  </div>
                                  <div className="flex justify-between text-zinc-400">
                                    <span>Review Likes</span>
                                    <span className="font-mono-num text-zinc-200">
                                      {contributor.breakdown.likes.reviewLikes +
                                        contributor.breakdown.likes.restaurantReviewLikes}
                                    </span>
                                  </div>
                                </div>
                              </div>
                            </td>
                          </tr>
                        )}
                      </Fragment>
                    ))}
                  </tbody>
                </table>

                {sortedContributors.length === 0 && (
                  <div className="text-center py-10">
                    <Users className="mx-auto text-zinc-600 mb-2" size={24} />
                    <p className="text-zinc-500 text-sm">No contribution data available</p>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        {!loading && !error && sortedContributors.length > 0 && (
          <div className="border-t border-white/[0.07] bg-white/[0.02] px-5 py-3 text-center shrink-0">
            <p className="text-xs text-zinc-500">
              Showing {sortedContributors.length} active contributor
              {sortedContributors.length !== 1 ? 's' : ''} • Click any row to expand breakdown
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
