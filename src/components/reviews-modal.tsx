'use client';

import { useState, useEffect, useCallback } from 'react';
import { X, Star, MessageSquare, Trash2, ThumbsUp } from 'lucide-react';
import { getRatingDisplay } from '@/lib/rating-system';
import { useToast } from '@/context/toast-context';
import { useClickOutside } from '@/hooks/useClickOutside';

interface UserReviewRating {
  userId: string;
  user: {
    id: string;
    name: string | null;
  };
  review: {
    id: string;
    text: string;
    createdAt: string;
    likes: {
      count: number;
      users: Array<{
        id: string;
        name: string;
      }>;
    };
  } | null;
  rating: {
    id: string;
    score: number;
    createdAt?: string | null;
  } | null;
}

interface ReviewsModalProps {
  movieId: string;
  movieTitle: string;
  currentUserId?: string;
  onClose: () => void;
  onReviewDeleted?: (userId: string) => void;
}

interface MovieInfo {
  id: string;
  title: string;
  addedBy: {
    id: string;
    name: string;
  } | null;
  createdAt: string;
}

interface ApiResponse {
  movie: MovieInfo;
  userEntries: UserReviewRating[];
}

export default function ReviewsModal({
  movieId,
  movieTitle,
  currentUserId,
  onClose,
  onReviewDeleted,
}: ReviewsModalProps) {
  const [userEntries, setUserEntries] = useState<UserReviewRating[]>([]);
  const [movieInfo, setMovieInfo] = useState<MovieInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [deletingReview, setDeletingReview] = useState<string | null>(null);
  const [likingReview, setLikingReview] = useState<string | null>(null);
  const { showToast } = useToast();

  const modalContentRef = useClickOutside<HTMLDivElement>({
    onClickOutside: onClose,
    enabled: true,
  });

  const fetchReviewsAndRatings = useCallback(async () => {
    try {
      const cacheBuster = `&t=${Date.now()}`;
      const response = await fetch(
        `/api/movies/reviews-and-ratings?movieId=${movieId}${cacheBuster}`,
        { cache: 'no-store' }
      );
      if (!response.ok) {
        throw new Error('Failed to fetch reviews and ratings');
      }
      const data: ApiResponse = await response.json();
      setUserEntries(data.userEntries);
      setMovieInfo(data.movie);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  }, [movieId]);

  useEffect(() => {
    fetchReviewsAndRatings();
  }, [fetchReviewsAndRatings]);

  const handleDeleteReview = async (reviewId: string) => {
    if (!currentUserId) return;

    setDeletingReview(reviewId);
    const previousEntries = [...userEntries];
    setUserEntries((currentEntries) =>
      currentEntries
        .map((entry) => (entry.review?.id === reviewId ? { ...entry, review: null } : entry))
        .filter((entry) => entry.review !== null || entry.rating !== null)
    );

    try {
      const response = await fetch('/api/reviews', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reviewId, userId: currentUserId }),
      });

      if (response.ok) {
        onReviewDeleted?.(currentUserId);
        await fetchReviewsAndRatings();
      } else {
        setUserEntries(previousEntries);
      }
    } catch (error) {
      setUserEntries(previousEntries);
      console.error('Failed to delete review:', error);
    } finally {
      setDeletingReview(null);
    }
  };

  const handleLikeReview = async (reviewId: string) => {
    if (!currentUserId) {
      showToast('Please sign in to like reviews', 'error');
      return;
    }

    setLikingReview(reviewId);
    const currentEntry = userEntries.find((entry) => entry.review?.id === reviewId);
    const isLiked = currentEntry?.review?.likes.users.some((user) => user.id === currentUserId);

    const previousEntries = [...userEntries];
    setUserEntries((currentEntries) =>
      currentEntries.map((entry) => {
        if (entry.review?.id === reviewId) {
          const currentLikeUsers = entry.review.likes.users;
          const updatedUsers = isLiked
            ? currentLikeUsers.filter((user) => user.id !== currentUserId)
            : [...currentLikeUsers, { id: currentUserId, name: 'You' }];

          return {
            ...entry,
            review: {
              ...entry.review,
              likes: {
                count: updatedUsers.length,
                users: updatedUsers,
              },
            },
          };
        }
        return entry;
      })
    );

    try {
      const response = await fetch('/api/reviews/likes', {
        method: isLiked ? 'DELETE' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reviewId, userId: currentUserId }),
      });

      if (response.ok) {
        showToast(isLiked ? 'Review unliked' : 'Review liked!', isLiked ? 'info' : 'success');
        await fetchReviewsAndRatings();
      } else {
        setUserEntries(previousEntries);
        const error = await response.json();
        showToast(error.error || 'Failed to update like', 'error');
      }
    } catch (error) {
      setUserEntries(previousEntries);
      console.error('Failed to handle like:', error);
      showToast('Failed to like review', 'error');
    } finally {
      setLikingReview(null);
    }
  };

  const renderUserEntry = (entry: UserReviewRating) => {
    const userName = entry.user?.name || 'Anonymous';
    const hasReview = entry.review !== null;
    const hasRating = entry.rating !== null;
    const isCurrentUser = currentUserId === entry.userId;

    return (
      <li
        key={entry.userId}
        className="rounded-2xl p-4 bg-white/[0.03] border border-white/[0.07] space-y-3"
      >
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-full bg-amber-500/15 border border-amber-400/30 flex items-center justify-center text-xs font-bold text-amber-300 shrink-0">
              {userName.charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0">
              <h4 className="font-semibold text-sm text-zinc-100 truncate">{userName}</h4>
              {hasRating && (
                <p className="text-[11px] text-zinc-500">
                  Rated{' '}
                  {entry.rating?.createdAt
                    ? new Date(entry.rating.createdAt).toLocaleDateString()
                    : '—'}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {hasRating && (
              <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-500/15 border border-amber-400/30 text-amber-300 text-xs font-mono-num font-bold">
                <Star size={12} className="fill-amber-400 text-amber-400" />
                <span>{getRatingDisplay(entry.rating!.score)}</span>
              </div>
            )}
            {hasReview && isCurrentUser && (
              <button
                onClick={() => handleDeleteReview(entry.review!.id)}
                disabled={deletingReview === entry.review!.id}
                className="p-1.5 rounded-lg text-rose-400/80 hover:text-rose-300 hover:bg-rose-500/15 disabled:opacity-50 transition-colors cursor-pointer"
                title="Delete your review"
              >
                {deletingReview === entry.review!.id ? (
                  <div className="animate-spin rounded-full h-3.5 w-3.5 border-2 border-rose-400 border-t-transparent" />
                ) : (
                  <Trash2 size={14} />
                )}
              </button>
            )}
          </div>
        </div>

        {hasReview && (
          <div className="rounded-xl bg-black/35 border border-white/[0.06] border-l-2 border-l-amber-400/70 p-3.5 space-y-2.5">
            <p className="text-sm text-zinc-200 leading-relaxed italic">
              &quot;{entry.review!.text}&quot;
            </p>
            <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/[0.06]">
              <span className="text-[11px] text-zinc-500">
                {new Date(entry.review!.createdAt).toLocaleDateString()}
              </span>
              <div className="flex items-center gap-2.5">
                {entry.review!.likes.count > 0 && (
                  <span className="text-[11px] text-zinc-500 truncate max-w-[180px]">
                    {entry.review!.likes.users.map((user) => user.name).join(', ')}
                  </span>
                )}
                <button
                  onClick={() => handleLikeReview(entry.review!.id)}
                  disabled={likingReview === entry.review!.id}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border transition-colors cursor-pointer ${
                    currentUserId &&
                    entry.review!.likes.users.some((user) => user.id === currentUserId)
                      ? 'bg-sky-500/20 text-sky-300 border-sky-400/35'
                      : 'bg-white/[0.04] text-zinc-400 border-white/[0.08] hover:text-zinc-100 hover:bg-white/[0.09]'
                  } ${!currentUserId ? 'opacity-50 cursor-not-allowed' : ''}`}
                  title={currentUserId ? 'Like this review' : 'Sign in to like reviews'}
                >
                  {likingReview === entry.review!.id ? (
                    <div className="animate-spin rounded-full h-3 w-3 border-2 border-current border-t-transparent" />
                  ) : (
                    <ThumbsUp
                      size={12}
                      className={
                        currentUserId &&
                        entry.review!.likes.users.some((user) => user.id === currentUserId)
                          ? 'fill-current'
                          : ''
                      }
                    />
                  )}
                  <span className="font-mono-num">{entry.review!.likes.count}</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </li>
    );
  };

  return (
    <div
      className="fixed inset-0 bg-black/75 backdrop-blur-md flex items-center justify-center z-50 p-4 modal-backdrop"
      data-modal-backdrop="true"
    >
      <div
        ref={modalContentRef}
        className="bg-[#13131c] border border-white/[0.1] rounded-2xl shadow-2xl w-full max-w-2xl max-h-[85vh] flex flex-col animate-fade-in-up overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex justify-between items-start gap-4 p-5 border-b border-white/[0.08] bg-white/[0.02]">
          <div>
            <p className="text-[10px] uppercase tracking-[0.2em] text-amber-400 font-semibold">
              Circle Consensus
            </p>
            <h2 className="font-display text-2xl text-zinc-50 mt-0.5">{movieTitle}</h2>
            {movieInfo?.addedBy && (
              <p className="text-xs text-zinc-500 mt-1">
                Added by <span className="text-zinc-300">{movieInfo.addedBy.name}</span> on{' '}
                {new Date(movieInfo.createdAt).toLocaleDateString()}
              </p>
            )}
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-full text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.08] transition-colors cursor-pointer"
            title="Close modal"
          >
            <X size={20} />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 overflow-y-auto flex-1">
          {loading ? (
            <div className="flex items-center justify-center py-12 gap-3 text-zinc-400 text-sm">
              <div className="animate-spin rounded-full h-6 w-6 border-2 border-amber-400/20 border-t-amber-400" />
              <span>Loading ratings & reviews...</span>
            </div>
          ) : userEntries.length === 0 ? (
            <div className="text-center py-12">
              <MessageSquare size={36} className="mx-auto mb-3 text-zinc-700" />
              <p className="text-zinc-300 font-medium">No reviews or ratings yet</p>
              <p className="text-xs text-zinc-500 mt-1">Be the first in your circle to grade it!</p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center justify-between text-xs text-zinc-500">
                <div className="flex items-center gap-4">
                  <span className="inline-flex items-center gap-1.5">
                    <Star size={12} className="text-amber-400" /> Grade
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <MessageSquare size={12} className="text-sky-400" /> Review
                  </span>
                </div>
                <span className="font-mono-num">
                  {userEntries.length} {userEntries.length === 1 ? 'member' : 'members'}
                </span>
              </div>
              <ul className="space-y-3">{userEntries.map(renderUserEntry)}</ul>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
