'use client';

import { useState, useEffect, useCallback } from 'react';
import { X, MessageSquare, Trash2, ThumbsUp, Leaf, Utensils } from 'lucide-react';
import { getRatingDisplay } from '@/lib/rating-system';
import { useToast } from '@/context/toast-context';
import { useClickOutside } from '@/hooks/useClickOutside';
import DeliveryMarkupBanner from '@/components/delivery-markup-banner';

interface UserRestaurantReviewRating {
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
  vegRating: {
    id: string;
    score: number;
    availability: 'AVAILABLE' | 'NOT_AVAILABLE';
  } | null;
  nonVegRating: {
    id: string;
    score: number;
    availability: 'AVAILABLE' | 'NOT_AVAILABLE';
  } | null;
}

interface RestaurantReviewsModalProps {
  restaurantId: string;
  restaurantName: string;
  currentUserId?: string;
  onClose: () => void;
  onReviewDeleted?: (userId: string) => void;
}

interface RestaurantInfo {
  id: string;
  name: string;
  location: string | null;
  cuisine: string | null;
  addedBy: {
    id: string;
    name: string;
  } | null;
  createdAt: string;
}

interface ApiResponse {
  restaurant: RestaurantInfo;
  userEntries: UserRestaurantReviewRating[];
}

export default function RestaurantReviewsModal({
  restaurantId,
  restaurantName,
  currentUserId,
  onClose,
  onReviewDeleted,
}: RestaurantReviewsModalProps) {
  const [userEntries, setUserEntries] = useState<UserRestaurantReviewRating[]>([]);
  const [restaurantInfo, setRestaurantInfo] = useState<RestaurantInfo | null>(null);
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
        `/api/restaurants/reviews-and-ratings?restaurantId=${restaurantId}${cacheBuster}`,
        { cache: 'no-store' }
      );
      if (!response.ok) {
        throw new Error('Failed to fetch restaurant reviews and ratings');
      }
      const data: ApiResponse = await response.json();
      setUserEntries(data.userEntries);
      setRestaurantInfo(data.restaurant);
    } catch (error) {
      console.error(error);
      showToast('Failed to load reviews and ratings', 'error');
    } finally {
      setLoading(false);
    }
  }, [restaurantId, showToast]);

  useEffect(() => {
    fetchReviewsAndRatings();
  }, [fetchReviewsAndRatings]);

  const handleDeleteReview = async (reviewId: string) => {
    if (!currentUserId) return;

    setDeletingReview(reviewId);
    try {
      const response = await fetch('/api/restaurant-reviews', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reviewId, userId: currentUserId }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to delete review');
      }

      setUserEntries((prevEntries) =>
        prevEntries.filter((entry) => entry.review?.id !== reviewId)
      );

      onReviewDeleted?.(currentUserId);
      showToast('Review deleted successfully', 'success');
    } catch (error) {
      console.error('Error deleting review:', error);
      showToast(error instanceof Error ? error.message : 'Failed to delete review', 'error');
    } finally {
      setDeletingReview(null);
    }
  };

  const handleLikeReview = async (reviewId: string) => {
    if (!currentUserId) return;

    setLikingReview(reviewId);
    try {
      const response = await fetch('/api/restaurant-reviews/likes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reviewId, userId: currentUserId }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to like review');
      }

      const result = await response.json();

      setUserEntries((prevEntries) =>
        prevEntries.map((entry) => {
          if (entry.review?.id === reviewId) {
            const currentUserLiked = entry.review.likes.users.some(
              (user) => user.id === currentUserId
            );

            if (result.action === 'liked' && !currentUserLiked) {
              return {
                ...entry,
                review: {
                  ...entry.review,
                  likes: {
                    count: entry.review.likes.count + 1,
                    users: [...entry.review.likes.users, { id: currentUserId, name: 'You' }],
                  },
                },
              };
            } else if (result.action === 'unliked' && currentUserLiked) {
              return {
                ...entry,
                review: {
                  ...entry.review,
                  likes: {
                    count: entry.review.likes.count - 1,
                    users: entry.review.likes.users.filter((user) => user.id !== currentUserId),
                  },
                },
              };
            }
          }
          return entry;
        })
      );

      showToast(result.action === 'liked' ? 'Review liked!' : 'Review unliked', 'success');
    } catch (error) {
      console.error('Error liking review:', error);
      showToast(error instanceof Error ? error.message : 'Failed to like review', 'error');
    } finally {
      setLikingReview(null);
    }
  };

  const renderUserEntry = (entry: UserRestaurantReviewRating, index: number) => {
    const userName = entry.user?.name || 'Anonymous';
    const hasReview = entry.review !== null;
    const hasVegRating = entry.vegRating !== null;
    const hasNonVegRating = entry.nonVegRating !== null;
    const isCurrentUser = currentUserId === entry.userId;

    return (
      <li
        key={`${entry.userId}-${entry.review?.id || 'rating-only'}-${index}`}
        className="rounded-2xl p-4 bg-white/[0.03] border border-white/[0.07] space-y-3"
      >
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2.5 flex-wrap">
            <div className="w-8 h-8 rounded-full bg-emerald-500/15 border border-emerald-400/30 flex items-center justify-center text-xs font-bold text-emerald-300">
              {userName.charAt(0).toUpperCase()}
            </div>
            <h4 className="font-semibold text-sm text-zinc-100">{userName}</h4>

            {hasVegRating && (
              <div className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-400/30 text-emerald-300 text-xs font-mono-num font-bold">
                <Leaf size={11} />
                <span>
                  {entry.vegRating!.availability === 'NOT_AVAILABLE'
                    ? 'N/A'
                    : getRatingDisplay(entry.vegRating!.score)}
                </span>
              </div>
            )}

            {hasNonVegRating && (
              <div className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-rose-500/15 border border-rose-400/30 text-rose-300 text-xs font-mono-num font-bold">
                <Utensils size={11} />
                <span>
                  {entry.nonVegRating!.availability === 'NOT_AVAILABLE'
                    ? 'N/A'
                    : getRatingDisplay(entry.nonVegRating!.score)}
                </span>
              </div>
            )}
          </div>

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

        {hasReview && (
          <div className="rounded-xl bg-black/35 border border-white/[0.06] border-l-2 border-l-emerald-400/70 p-3.5 space-y-2.5">
            <p className="text-sm text-zinc-200 leading-relaxed">{entry.review!.text}</p>

            <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/[0.06] text-xs text-zinc-500">
              <span>
                {new Date(entry.review!.createdAt).toLocaleDateString('en-US', {
                  year: 'numeric',
                  month: 'short',
                  day: 'numeric',
                })}
              </span>

              <div className="flex items-center gap-2.5">
                {entry.review!.likes.count > 0 && (
                  <span className="text-[11px] text-zinc-500 truncate max-w-[180px]">
                    {entry.review!.likes.users
                      .map((user) => (user.id === currentUserId ? 'You' : user.name))
                      .join(', ')}
                  </span>
                )}
                {currentUserId && (
                  <button
                    onClick={() => handleLikeReview(entry.review!.id)}
                    disabled={likingReview === entry.review!.id}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs border transition-colors cursor-pointer disabled:opacity-50 ${
                      entry.review!.likes.users.some((user) => user.id === currentUserId)
                        ? 'bg-sky-500/20 text-sky-300 border-sky-400/35'
                        : 'bg-white/[0.04] text-zinc-400 border-white/[0.08] hover:text-zinc-100'
                    }`}
                  >
                    {likingReview === entry.review!.id ? (
                      <div className="animate-spin rounded-full h-3 w-3 border-2 border-current border-t-transparent" />
                    ) : (
                      <ThumbsUp size={11} />
                    )}
                    <span className="font-mono-num">{entry.review!.likes.count}</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </li>
    );
  };

  return (
    <div
      className="fixed inset-0 bg-black/75 backdrop-blur-md flex items-center justify-center z-50 p-4"
      data-modal-backdrop="true"
    >
      <div
        ref={modalContentRef}
        className="bg-[#13131c] border border-white/[0.1] rounded-2xl shadow-2xl w-full max-w-2xl max-h-[85vh] flex flex-col animate-fade-in-up overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex justify-between items-start gap-4 p-5 border-b border-white/[0.08] bg-white/[0.02]">
          <div>
            <p className="text-[10px] uppercase tracking-[0.2em] text-emerald-400 font-semibold">
              Table Notes
            </p>
            <h2 className="font-display text-2xl text-zinc-50 mt-0.5">{restaurantName}</h2>
            <p className="text-xs text-zinc-400 mt-0.5">
              {[restaurantInfo?.cuisine, restaurantInfo?.location].filter(Boolean).join(' • ')}
            </p>
            {restaurantInfo?.addedBy && (
              <p className="text-[11px] text-zinc-500 mt-1">
                Added by <span className="text-zinc-300">{restaurantInfo.addedBy.name}</span> on{' '}
                {new Date(restaurantInfo.createdAt).toLocaleDateString()}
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

        <DeliveryMarkupBanner restaurantId={restaurantId} />

        <div className="p-5 overflow-y-auto flex-1">
          {loading ? (
            <div className="flex items-center justify-center py-12 gap-3 text-zinc-400 text-sm">
              <div className="animate-spin rounded-full h-6 w-6 border-2 border-emerald-400/20 border-t-emerald-400" />
              <span>Loading reviews and ratings...</span>
            </div>
          ) : userEntries.length === 0 ? (
            <div className="text-center py-12">
              <MessageSquare size={36} className="mx-auto mb-3 text-zinc-700" />
              <p className="text-zinc-300 font-medium">No reviews or ratings yet</p>
              <p className="text-xs text-zinc-500 mt-1">Be the first to share your verdict!</p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center justify-between text-xs text-zinc-500 flex-wrap gap-2">
                <div className="flex items-center gap-4">
                  <span className="inline-flex items-center gap-1.5">
                    <Leaf size={12} className="text-emerald-400" /> Veg
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Utensils size={12} className="text-rose-400" /> Non-Veg
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <MessageSquare size={12} className="text-sky-400" /> Review
                  </span>
                </div>
                <span className="font-mono-num">
                  {userEntries.length} {userEntries.length === 1 ? 'member' : 'members'}
                </span>
              </div>
              <ul className="space-y-3">
                {userEntries.map((entry, index) => renderUserEntry(entry, index))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
