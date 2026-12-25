'use client';

import { useState, useEffect } from 'react';
import { useUser } from '@/context/user-context';
import { useToast } from '@/context/toast-context';
import { useClickOutside } from '@/hooks/useClickOutside';
import CustomRatingInput from './custom-rating';
import { getRatingDisplay } from '@/lib/rating-system';
import { Leaf, Utensils, X } from 'lucide-react';

type RatingType = 'VEG' | 'NON_VEG';

interface RestaurantRating {
  id: string;
  score: number | null;
  ratingType: RatingType;
  availability: 'AVAILABLE' | 'NOT_AVAILABLE';
  userId: string;
  restaurantId: string;
}

interface RestaurantRatingModalProps {
  restaurantId: string;
  restaurantName: string;
  onClose: () => void;
  onRatingUpdate?: (
    restaurantId: string,
    vegScore: number | null,
    nonVegScore: number | null,
    vegAvailability?: 'AVAILABLE' | 'NOT_AVAILABLE' | null,
    nonVegAvailability?: 'AVAILABLE' | 'NOT_AVAILABLE' | null
  ) => void;
  initialVegRating?: number | null;
  initialNonVegRating?: number | null;
  initialVegAvailability?: 'AVAILABLE' | 'NOT_AVAILABLE' | null;
  initialNonVegAvailability?: 'AVAILABLE' | 'NOT_AVAILABLE' | null;
  hideNonVeg?: boolean;
}

export default function RestaurantRatingModal({
  restaurantId,
  restaurantName,
  onClose,
  onRatingUpdate,
  initialVegRating,
  initialNonVegRating,
  initialVegAvailability,
  initialNonVegAvailability,
  hideNonVeg = false,
}: RestaurantRatingModalProps) {
  const { currentUser } = useUser();
  const { showToast } = useToast();
  const [ratings, setRatings] = useState<{
    VEG: RestaurantRating | null;
    NON_VEG: RestaurantRating | null;
  }>({
    VEG: null,
    NON_VEG: null,
  });
  const [availability, setAvailability] = useState<{
    VEG: 'AVAILABLE' | 'NOT_AVAILABLE';
    NON_VEG: 'AVAILABLE' | 'NOT_AVAILABLE';
  }>({
    VEG: 'AVAILABLE',
    NON_VEG: 'AVAILABLE',
  });

  const modalContentRef = useClickOutside<HTMLDivElement>({
    onClickOutside: onClose,
    enabled: true,
  });

  useEffect(() => {
    if (initialVegRating !== undefined && initialVegAvailability) {
      setRatings((prev) => ({
        ...prev,
        VEG: initialVegRating
          ? {
              id: 'temp-veg',
              score: initialVegRating,
              ratingType: 'VEG',
              availability: initialVegAvailability,
              userId: currentUser?.id || '',
              restaurantId,
            }
          : null,
      }));
      setAvailability((prev) => ({
        ...prev,
        VEG: initialVegAvailability,
      }));
    }

    if (initialNonVegRating !== undefined && initialNonVegAvailability) {
      setRatings((prev) => ({
        ...prev,
        NON_VEG: initialNonVegRating
          ? {
              id: 'temp-nonveg',
              score: initialNonVegRating,
              ratingType: 'NON_VEG',
              availability: initialNonVegAvailability,
              userId: currentUser?.id || '',
              restaurantId,
            }
          : null,
      }));
      setAvailability((prev) => ({
        ...prev,
        NON_VEG: initialNonVegAvailability,
      }));
    }
  }, [
    initialVegRating,
    initialNonVegRating,
    initialVegAvailability,
    initialNonVegAvailability,
    currentUser?.id,
    restaurantId,
  ]);

  const handleRatingSubmit = async (ratingType: RatingType, score: number) => {
    if (!currentUser) {
      showToast('Please sign in to rate', 'error');
      return;
    }

    try {
      const method = score === 0 ? 'DELETE' : 'POST';
      const body =
        score === 0
          ? JSON.stringify({
              userId: currentUser.id,
              restaurantId,
              ratingType,
            })
          : JSON.stringify({
              userId: currentUser.id,
              restaurantId,
              score,
              ratingType,
              availability: availability[ratingType],
            });

      const response = await fetch('/api/restaurant-ratings', {
        method,
        headers: { 'Content-Type': 'application/json' },
        body,
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to submit rating');
      }

      const newRating =
        score === 0
          ? null
          : {
              id: `temp-${ratingType.toLowerCase()}`,
              score,
              ratingType,
              availability: availability[ratingType],
              userId: currentUser.id,
              restaurantId,
            };

      setRatings((prev) => ({
        ...prev,
        [ratingType]: newRating,
      }));

      if (onRatingUpdate) {
        const vegScore = ratingType === 'VEG' ? score : ratings.VEG?.score || null;
        const nonVegScore = ratingType === 'NON_VEG' ? score : ratings.NON_VEG?.score || null;
        const vegAvailability =
          ratingType === 'VEG' ? availability.VEG : ratings.VEG ? 'AVAILABLE' : null;
        const nonVegAvailability =
          ratingType === 'NON_VEG' ? availability.NON_VEG : ratings.NON_VEG ? 'AVAILABLE' : null;
        onRatingUpdate(restaurantId, vegScore, nonVegScore, vegAvailability, nonVegAvailability);
      }

      showToast(score === 0 ? 'Rating removed!' : 'Rating submitted!', 'success');
    } catch (error) {
      console.error('Failed to submit rating:', error);
      showToast('Failed to submit rating', 'error');
    }
  };

  const handleAvailabilityChange = (
    ratingType: RatingType,
    newAvailability: 'AVAILABLE' | 'NOT_AVAILABLE'
  ) => {
    setAvailability((prev) => ({
      ...prev,
      [ratingType]: newAvailability,
    }));

    if (newAvailability === 'NOT_AVAILABLE' && ratings[ratingType]) {
      handleRatingSubmit(ratingType, 0);
    }
  };

  return (
    <div
      className="fixed inset-0 bg-black/75 backdrop-blur-md flex items-center justify-center z-50 p-4 modal-backdrop"
      data-modal-backdrop="true"
    >
      <div
        ref={modalContentRef}
        className="bg-[#13131c] border border-white/[0.1] rounded-2xl shadow-2xl w-full max-w-lg max-h-[88vh] flex flex-col animate-fade-in-up overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex justify-between items-center p-5 border-b border-white/[0.08] bg-white/[0.02]">
          <div>
            <p className="text-[10px] uppercase tracking-[0.2em] text-emerald-400 font-semibold">
              Taste Grade
            </p>
            <h2 className="font-display text-2xl text-zinc-50 mt-0.5">{restaurantName}</h2>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-full text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.08] transition-colors cursor-pointer"
            title="Close"
          >
            <X size={20} />
          </button>
        </div>

        <div className="p-5 space-y-4 overflow-y-auto flex-1">
          {/* Veg Section */}
          <div className="rounded-2xl p-4 bg-emerald-500/[0.06] border border-emerald-400/20 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Leaf className="text-emerald-400" size={18} />
                <h4 className="font-semibold text-sm text-emerald-200">Vegetarian</h4>
              </div>

              <div className="flex items-center gap-1 p-0.5 rounded-lg bg-black/40 border border-white/[0.07] text-xs">
                <button
                  type="button"
                  onClick={() => handleAvailabilityChange('VEG', 'AVAILABLE')}
                  className={`px-2.5 py-1 rounded-md font-medium transition-colors cursor-pointer ${
                    availability.VEG === 'AVAILABLE'
                      ? 'bg-emerald-500 text-zinc-950'
                      : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  Available
                </button>
                <button
                  type="button"
                  onClick={() => handleAvailabilityChange('VEG', 'NOT_AVAILABLE')}
                  className={`px-2.5 py-1 rounded-md font-medium transition-colors cursor-pointer ${
                    availability.VEG === 'NOT_AVAILABLE'
                      ? 'bg-zinc-700 text-zinc-100'
                      : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  N/A
                </button>
              </div>
            </div>

            {availability.VEG === 'AVAILABLE' ? (
              <CustomRatingInput
                initialScore={ratings.VEG?.score || 0}
                onRatingSubmit={(score) => handleRatingSubmit('VEG', score)}
                disabled={!currentUser}
              />
            ) : (
              <p className="text-xs text-zinc-400 italic">
                Marked as no vegetarian options available
              </p>
            )}
          </div>

          {/* Non-Veg Section */}
          {!hideNonVeg && (
            <div className="rounded-2xl p-4 bg-rose-500/[0.06] border border-rose-400/20 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Utensils className="text-rose-400" size={18} />
                  <h4 className="font-semibold text-sm text-rose-200">Non-Vegetarian</h4>
                </div>

                <div className="flex items-center gap-1 p-0.5 rounded-lg bg-black/40 border border-white/[0.07] text-xs">
                  <button
                    type="button"
                    onClick={() => handleAvailabilityChange('NON_VEG', 'AVAILABLE')}
                    className={`px-2.5 py-1 rounded-md font-medium transition-colors cursor-pointer ${
                      availability.NON_VEG === 'AVAILABLE'
                        ? 'bg-rose-500 text-white'
                        : 'text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    Available
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAvailabilityChange('NON_VEG', 'NOT_AVAILABLE')}
                    className={`px-2.5 py-1 rounded-md font-medium transition-colors cursor-pointer ${
                      availability.NON_VEG === 'NOT_AVAILABLE'
                        ? 'bg-zinc-700 text-zinc-100'
                        : 'text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    N/A
                  </button>
                </div>
              </div>

              {availability.NON_VEG === 'AVAILABLE' ? (
                <CustomRatingInput
                  initialScore={ratings.NON_VEG?.score || 0}
                  onRatingSubmit={(score) => handleRatingSubmit('NON_VEG', score)}
                  disabled={!currentUser}
                />
              ) : (
                <p className="text-xs text-zinc-400 italic">
                  Marked as no non-vegetarian options available
                </p>
              )}
            </div>
          )}

          {/* Summary Strip */}
          {(ratings.VEG || ratings.NON_VEG) && (
            <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-white/[0.07] text-xs">
              <span className="text-zinc-500">Saved:</span>
              {ratings.VEG && availability.VEG === 'AVAILABLE' && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-400/30 font-mono-num font-bold">
                  <Leaf size={12} /> Veg {getRatingDisplay(ratings.VEG.score!)}
                </span>
              )}
              {ratings.NON_VEG && availability.NON_VEG === 'AVAILABLE' && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-rose-500/15 text-rose-300 border border-rose-400/30 font-mono-num font-bold">
                  <Utensils size={12} /> Non-Veg {getRatingDisplay(ratings.NON_VEG.score!)}
                </span>
              )}
            </div>
          )}
        </div>

        <div className="p-4 border-t border-white/[0.08] bg-white/[0.02]">
          <button
            onClick={onClose}
            className="w-full px-4 py-2.5 rounded-xl text-sm font-semibold bg-white/[0.08] hover:bg-white/[0.14] text-zinc-100 transition-colors cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
