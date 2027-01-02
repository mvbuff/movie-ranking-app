'use client';

import { useState, useEffect, useCallback } from 'react';
import { useUser } from '@/context/user-context';
import { useDebounce } from '@/hooks/useDebounce';
import {
  MapPin,
  Star,
  MessageSquare,
  Leaf,
  Utensils,
  Trash2,
  User,
  Info,
  Share2,
  Image as ImageIcon,
  Bookmark,
  ExternalLink,
} from 'lucide-react';
import Image from 'next/image';
import { getRatingDisplay } from '@/lib/rating-system';
import { useToast } from '@/context/toast-context';
import RestaurantRatingModal from './restaurant-rating-modal';
import AddRestaurantReviewModal from './add-restaurant-review-modal';
import RestaurantReviewsModal from './restaurant-reviews-modal';
import RestaurantImageManager from './restaurant-image-manager';
import { Scorecard } from './score-components';
import { DietaryFilter, RestaurantSortKey } from './restaurant-filter-controls';
import { getDisplayAddress } from '@/lib/address-utils';

interface Restaurant {
  id: string;
  name: string;
  address: string | null;
  googleMapsUrl: string | null;
  cuisine: string | null;
  location: string | null;
  description: string | null;
  imageUrl: string | null;
  metadata: {
    photos?: string[];
    vicinity?: string;
    formatted_address?: string;
    vegOnly?: boolean;
  } | null;
  createdAt: string;
  addedBy: { id: string; name: string } | null;
  ratingsCount: number;
  reviewsCount: number;
}

interface RestaurantRating {
  id: string;
  score: number | null;
  ratingType: 'VEG' | 'NON_VEG';
  availability: 'AVAILABLE' | 'NOT_AVAILABLE';
  restaurantId: string;
  userId: string;
}

interface RestaurantWithRatings extends Restaurant {
  userVegRating: number | null;
  userNonVegRating: number | null;
  userVegAvailability: 'AVAILABLE' | 'NOT_AVAILABLE' | null;
  userNonVegAvailability: 'AVAILABLE' | 'NOT_AVAILABLE' | null;
  avgVegRating: number | null;
  avgNonVegRating: number | null;
  aggregateVegScore: number | null;
  aggregateNonVegScore: number | null;
  globalVegAvailability?: 'AVAILABLE' | 'NOT_AVAILABLE';
  globalNonVegAvailability?: 'AVAILABLE' | 'NOT_AVAILABLE';
  isInEatlist?: boolean;
}

interface RestaurantListProps {
  searchTerm?: string;
  cuisineFilter?: string;
  locationFilter?: string;
  dietaryFilter?: DietaryFilter;
  sortBy?: RestaurantSortKey;
  vegScoreThreshold?: number;
  nonVegScoreThreshold?: number;
  ignoreNonVegForVeg?: boolean;
  ignoreVegForNonVeg?: boolean;
  readOnlyMode?: boolean;
  refreshTimestamp?: number | null;
  calculationTimestamp?: number | null;
}

export default function RestaurantList({
  searchTerm = '',
  cuisineFilter = '',
  locationFilter = '',
  dietaryFilter = 'ALL',
  sortBy = 'addedDate',
  vegScoreThreshold = 3,
  nonVegScoreThreshold = 3,
  ignoreNonVegForVeg = false,
  ignoreVegForNonVeg = false,
  readOnlyMode = false,
  refreshTimestamp,
  calculationTimestamp,
}: RestaurantListProps) {
  const { currentUser, isAdmin } = useUser();
  const { showToast } = useToast();
  const [restaurants, setRestaurants] = useState<RestaurantWithRatings[]>([]);
  const [loading, setLoading] = useState(true);
  const [ratingModal, setRatingModal] = useState<{
    restaurantId: string;
    restaurantName: string;
  } | null>(null);
  const [deletingRestaurant, setDeletingRestaurant] = useState<string | null>(null);
  const [addReviewModal, setAddReviewModal] = useState<{
    restaurantId: string;
    restaurantName: string;
  } | null>(null);
  const [activeReviews, setActiveReviews] = useState<{
    restaurantId: string;
    restaurantName: string;
  } | null>(null);
  const [imageManager, setImageManager] = useState<{
    restaurantId: string;
    restaurantName: string;
  } | null>(null);
  const [togglingEatlist, setTogglingEatlist] = useState<string | null>(null);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const [debouncedSearchTerm] = useDebounce(searchTerm, 300);
  const [debouncedCuisineFilter] = useDebounce(cuisineFilter, 300);
  const [debouncedLocationFilter] = useDebounce(locationFilter, 300);
  const [debouncedVegScoreThreshold] = useDebounce(vegScoreThreshold, 500);
  const [debouncedNonVegScoreThreshold] = useDebounce(nonVegScoreThreshold, 500);

  const handleRatingUpdate = useCallback(
    (
      restaurantId: string,
      vegScore: number | null,
      nonVegScore: number | null,
      vegAvailability?: 'AVAILABLE' | 'NOT_AVAILABLE' | null,
      nonVegAvailability?: 'AVAILABLE' | 'NOT_AVAILABLE' | null
    ) => {
      setRestaurants((prev) =>
        prev.map((restaurant) =>
          restaurant.id === restaurantId
            ? {
                ...restaurant,
                userVegRating: vegScore,
                userNonVegRating: nonVegScore,
                userVegAvailability:
                  vegAvailability !== undefined ? vegAvailability : restaurant.userVegAvailability,
                userNonVegAvailability:
                  nonVegAvailability !== undefined
                    ? nonVegAvailability
                    : restaurant.userNonVegAvailability,
              }
            : restaurant
        )
      );
    },
    []
  );

  const fetchRestaurantData = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      const cacheBuster = calculationTimestamp
        ? calculationTimestamp.toString()
        : Date.now().toString();
      params.append('t', cacheBuster);

      if (debouncedSearchTerm) params.append('search', debouncedSearchTerm);
      if (debouncedCuisineFilter) params.append('cuisine', debouncedCuisineFilter);
      if (debouncedLocationFilter) params.append('location', debouncedLocationFilter);
      if (dietaryFilter && dietaryFilter !== 'ALL') params.append('dietaryFilter', dietaryFilter);
      if (sortBy) params.append('sortBy', sortBy);
      if (debouncedVegScoreThreshold !== 3)
        params.append('vegScoreThreshold', debouncedVegScoreThreshold.toString());
      if (debouncedNonVegScoreThreshold !== 3)
        params.append('nonVegScoreThreshold', debouncedNonVegScoreThreshold.toString());
      if (currentUser) params.append('userId', currentUser.id);

      if (readOnlyMode || !currentUser) {
        const restaurantsResponse = await fetch(`/api/restaurants?${params.toString()}`, {
          cache: 'no-store',
        });
        if (!restaurantsResponse.ok) throw new Error('Failed to fetch restaurants');
        const restaurantsData: Restaurant[] = await restaurantsResponse.json();

        setRestaurants(
          restaurantsData.map((restaurant) => ({
            ...restaurant,
            userVegRating: null,
            userNonVegRating: null,
            userVegAvailability: null,
            userNonVegAvailability: null,
            avgVegRating: null,
            avgNonVegRating: null,
            aggregateVegScore: null,
            aggregateNonVegScore: null,
          }))
        );
      } else {
        const [restaurantsRes, ratingsRes, aggregateScoresRes, eatlistRes] = await Promise.all([
          fetch(`/api/restaurants?${params.toString()}`, { cache: 'no-store' }),
          fetch(`/api/restaurant-ratings?userId=${currentUser.id}&t=${Date.now()}`, {
            cache: 'no-store',
          }),
          fetch(`/api/restaurant-aggregate-scores?userId=${currentUser.id}&t=${Date.now()}`, {
            cache: 'no-store',
          }),
          fetch(`/api/restaurant-eatlist?userId=${currentUser.id}&t=${Date.now()}`, {
            cache: 'no-store',
          }),
        ]);

        if (!restaurantsRes.ok || !ratingsRes.ok || !aggregateScoresRes.ok || !eatlistRes.ok) {
          throw new Error('Failed to fetch restaurant data');
        }

        const restaurantsData: Restaurant[] = await restaurantsRes.json();
        const userRatingsData: RestaurantRating[] = await ratingsRes.json();
        const aggregateScoresData: {
          restaurantId: string;
          vegScore: number | null;
          nonVegScore: number | null;
        }[] = await aggregateScoresRes.json();
        const eatlistItems: { restaurantId: string }[] = await eatlistRes.json();
        const eatlistSet = new Set(eatlistItems.map((e) => e.restaurantId));

        const vegRatingsMap = new Map(
          userRatingsData.filter((r) => r.ratingType === 'VEG').map((r) => [r.restaurantId, r])
        );
        const nonVegRatingsMap = new Map(
          userRatingsData
            .filter((r) => r.ratingType === 'NON_VEG')
            .map((r) => [r.restaurantId, r])
        );
        const aggregateScoresMap = new Map(aggregateScoresData.map((s) => [s.restaurantId, s]));

        setRestaurants(
          restaurantsData.map((restaurant) => {
            const userVegRating = vegRatingsMap.get(restaurant.id);
            const userNonVegRating = nonVegRatingsMap.get(restaurant.id);
            const aggregateScores = aggregateScoresMap.get(restaurant.id);

            return {
              ...restaurant,
              userVegRating: userVegRating?.score || null,
              userNonVegRating: userNonVegRating?.score || null,
              userVegAvailability: userVegRating?.availability || null,
              userNonVegAvailability: userNonVegRating?.availability || null,
              avgVegRating: null,
              avgNonVegRating: null,
              aggregateVegScore: aggregateScores?.vegScore || null,
              aggregateNonVegScore: aggregateScores?.nonVegScore || null,
              isInEatlist: eatlistSet.has(restaurant.id),
            };
          })
        );
      }
    } catch (error) {
      console.error('Failed to fetch restaurant data:', error);
      showToast('Failed to load restaurants', 'error');
    } finally {
      setLoading(false);
    }
  }, [
    currentUser,
    showToast,
    readOnlyMode,
    calculationTimestamp,
    debouncedSearchTerm,
    debouncedCuisineFilter,
    debouncedLocationFilter,
    dietaryFilter,
    sortBy,
    debouncedVegScoreThreshold,
    debouncedNonVegScoreThreshold,
  ]);

  useEffect(() => {
    setFailedImages({});
    fetchRestaurantData();
  }, [fetchRestaurantData, refreshTimestamp]);

  const handleDeleteRestaurant = async (restaurantId: string, restaurantName: string) => {
    if (!isAdmin) {
      showToast('Admin access required to delete restaurants', 'error');
      return;
    }

    if (
      !confirm(`Are you sure you want to delete "${restaurantName}"? This action cannot be undone.`)
    ) {
      return;
    }

    setDeletingRestaurant(restaurantId);
    try {
      const response = await fetch('/api/restaurants', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ restaurantId }),
      });

      if (response.ok) {
        showToast(`Successfully deleted "${restaurantName}"`, 'success');
        fetchRestaurantData();
      } else {
        const errorData = await response.json();
        showToast(errorData.error || 'Failed to delete restaurant', 'error');
      }
    } catch (error) {
      console.error('Error deleting restaurant:', error);
      showToast('Failed to delete restaurant', 'error');
    } finally {
      setDeletingRestaurant(null);
    }
  };

  const shareRestaurant = async (restaurant: RestaurantWithRatings) => {
    const vegNA =
      restaurant.globalVegAvailability === 'NOT_AVAILABLE' ||
      restaurant.userVegAvailability === 'NOT_AVAILABLE';
    const nonVegNA =
      restaurant.globalNonVegAvailability === 'NOT_AVAILABLE' ||
      restaurant.userNonVegAvailability === 'NOT_AVAILABLE';

    const vegRating = vegNA
      ? 'NA'
      : restaurant.userVegRating
      ? getRatingDisplay(restaurant.userVegRating)
      : 'NR';
    const nonVegRating = nonVegNA
      ? 'NA'
      : restaurant.userNonVegRating
      ? getRatingDisplay(restaurant.userNonVegRating)
      : 'NR';

    const location = restaurant.location || 'Location not specified';
    let message = `RReco: ${restaurant.name} (${location}) \n\nVeg: ${vegRating} || Non-Veg: ${nonVegRating}`;

    if (!readOnlyMode && currentUser) {
      try {
        const reviewResponse = await fetch(
          `/api/restaurant-reviews?restaurantId=${restaurant.id}&userId=${currentUser.id}`
        );
        if (reviewResponse.ok) {
          const reviews = await reviewResponse.json();
          if (reviews.length > 0) {
            message += `\n\n${reviews[0].text.trim()}`;
          }
        }
      } catch (error) {
        console.error('Failed to fetch user review:', error);
      }
    }

    const mapsUrl =
      restaurant.googleMapsUrl?.trim() ||
      `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
        [restaurant.name, restaurant.address || restaurant.location].filter(Boolean).join(', ')
      )}`;

    message += `\n\n${mapsUrl}`;
    message += `\n\n--shared via https://peer-movie-rating-app.vercel.app/food`;

    try {
      await navigator.clipboard.writeText(message);
      showToast('Copied restaurant details to clipboard!', 'success');
    } catch {
      try {
        const textArea = document.createElement('textarea');
        textArea.value = message;
        textArea.style.position = 'fixed';
        textArea.style.opacity = '0';
        document.body.appendChild(textArea);
        textArea.focus();
        textArea.select();
        const ok = document.execCommand('copy');
        document.body.removeChild(textArea);
        if (ok) {
          showToast('Copied restaurant details to clipboard!', 'success');
        } else {
          showToast('Failed to copy to clipboard. Please try again.', 'error');
        }
      } catch {
        showToast('Failed to copy to clipboard. Please try again.', 'error');
      }
    }
  };

  const filteredRestaurants = restaurants.filter((restaurant) => {
    if (dietaryFilter === 'EATLIST') return !!restaurant.isInEatlist;
    if (dietaryFilter === 'VEG_ONLY') return restaurant.metadata?.vegOnly === true;
    if (dietaryFilter === 'NON_VEG_ONLY') {
      const hasNonVegRating =
        restaurant.userNonVegAvailability === 'AVAILABLE' &&
        (restaurant.userNonVegRating === null ||
          restaurant.userNonVegRating >= debouncedNonVegScoreThreshold);
      const hasNonVegAggregateScore =
        restaurant.aggregateNonVegScore !== null &&
        restaurant.aggregateNonVegScore >= debouncedNonVegScoreThreshold;
      const hasNoRatings =
        restaurant.userVegAvailability === null &&
        restaurant.userNonVegAvailability === null &&
        restaurant.aggregateVegScore === null &&
        restaurant.aggregateNonVegScore === null;

      return hasNonVegRating || hasNonVegAggregateScore || hasNoRatings;
    }
    return true;
  });

  const sortedRestaurants = [...filteredRestaurants].sort((a, b) => {
    switch (sortBy) {
      case 'aggregateScore': {
        let aMaxScore, bMaxScore;
        if (dietaryFilter === 'VEG_ONLY' && ignoreNonVegForVeg) {
          aMaxScore = a.aggregateVegScore || 0;
          bMaxScore = b.aggregateVegScore || 0;
        } else if (dietaryFilter === 'NON_VEG_ONLY' && ignoreVegForNonVeg) {
          aMaxScore = a.aggregateNonVegScore || 0;
          bMaxScore = b.aggregateNonVegScore || 0;
        } else {
          aMaxScore = Math.max(a.aggregateVegScore || 0, a.aggregateNonVegScore || 0);
          bMaxScore = Math.max(b.aggregateVegScore || 0, b.aggregateNonVegScore || 0);
        }
        return bMaxScore - aMaxScore;
      }
      case 'vegRating':
        return (
          (b.userVegRating || b.aggregateVegScore || 0) -
          (a.userVegRating || a.aggregateVegScore || 0)
        );
      case 'nonVegRating':
        return (
          (b.userNonVegRating || b.aggregateNonVegScore || 0) -
          (a.userNonVegRating || a.aggregateNonVegScore || 0)
        );
      case 'name':
        return a.name.localeCompare(b.name);
      case 'addedDate':
      default:
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    }
  });

  if (loading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5 mt-6">
        {[...Array(8)].map((_, i) => (
          <div
            key={i}
            className="rounded-2xl overflow-hidden bg-white/[0.03] border border-white/[0.06] animate-pulse"
          >
            <div className="aspect-[16/10] bg-white/[0.05]" />
            <div className="p-4 space-y-3">
              <div className="h-4 bg-white/[0.07] rounded w-3/4" />
              <div className="h-3 bg-white/[0.05] rounded w-1/2" />
              <div className="h-10 bg-white/[0.04] rounded-xl" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (sortedRestaurants.length === 0) {
    const isFiltered =
      debouncedSearchTerm ||
      debouncedCuisineFilter ||
      debouncedLocationFilter ||
      dietaryFilter !== 'ALL';
    return (
      <div className="glass-panel rounded-2xl p-12 text-center border-dashed border-white/[0.12] mt-6">
        <Utensils size={34} className="mx-auto text-zinc-600 mb-3" />
        <p className="text-zinc-200 font-semibold">
          {isFiltered ? 'No restaurants match your filters.' : 'No restaurants added yet.'}
        </p>
        <p className="text-sm text-zinc-500 mt-1">
          {isFiltered
            ? 'Try clearing filters to explore more dining spots.'
            : 'Add your first favorite restaurant using the button above.'}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-5 mt-6">
      <div className="flex items-baseline justify-between">
        <div className="flex items-baseline gap-3">
          <h2 className="font-display text-2xl sm:text-3xl text-zinc-50 tracking-tight">
            {dietaryFilter === 'EATLIST'
              ? 'Your Eat List'
              : dietaryFilter === 'VEG_ONLY'
              ? 'Pure Veg Spots'
              : dietaryFilter === 'NON_VEG_ONLY'
              ? 'Non-Veg Favorites'
              : 'Dining Leaderboard'}
          </h2>
          <span className="text-xs font-mono-num text-zinc-500 bg-white/[0.04] border border-white/[0.07] px-2.5 py-0.5 rounded-full">
            {sortedRestaurants.length} {sortedRestaurants.length === 1 ? 'spot' : 'spots'}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
        {sortedRestaurants.map((restaurant) => {
          const proxyPhotoUrl = `/api/restaurants/${restaurant.id}/photo${
            refreshTimestamp ? `?v=${refreshTimestamp}` : ''
          }`;
          const address = getDisplayAddress(restaurant);

          return (
            <article
              key={restaurant.id}
              data-restaurant-id={restaurant.id}
              data-veg-only={restaurant.metadata?.vegOnly ? 'true' : 'false'}
              className="glass-card rounded-2xl overflow-hidden group flex flex-col hover:border-emerald-400/35 hover:shadow-[0_14px_40px_-14px_rgba(16,185,129,0.22)] hover:-translate-y-0.5 transition-all duration-300"
            >
              {/* Photo Header */}
              <div className="relative aspect-[16/10] w-full bg-zinc-900 overflow-hidden">
                {!failedImages[restaurant.id] ? (
                  <Image
                    src={proxyPhotoUrl}
                    alt={restaurant.name}
                    fill
                    className="object-cover group-hover:scale-[1.04] transition-transform duration-500 ease-out"
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                    key={`${restaurant.id}-${refreshTimestamp || 'default'}`}
                    unoptimized
                    onError={() =>
                      setFailedImages((prev) => ({ ...prev, [restaurant.id]: true }))
                    }
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-emerald-950/60 via-zinc-900 to-zinc-950">
                    <Utensils size={26} className="text-emerald-500/50 mb-1.5" />
                    <span className="text-xs text-zinc-500 font-medium">
                      {restaurant.cuisine || 'Restaurant'}
                    </span>
                  </div>
                )}

                <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#111119] via-[#111119]/50 to-transparent pointer-events-none" />

                {/* Top-Left Overlay Controls */}
                <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5 z-10">
                  {!readOnlyMode && currentUser && (
                    <button
                      onClick={async () => {
                        setTogglingEatlist(restaurant.id);
                        try {
                          const method = restaurant.isInEatlist ? 'DELETE' : 'POST';
                          const res = await fetch('/api/restaurant-eatlist', {
                            method,
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({
                              userId: currentUser.id,
                              restaurantId: restaurant.id,
                            }),
                          });
                          if (res.ok) {
                            setRestaurants((prev) =>
                              prev.map((r) =>
                                r.id === restaurant.id ? { ...r, isInEatlist: !r.isInEatlist } : r
                              )
                            );
                          } else {
                            const err = await res.json();
                            showToast(err.error || 'Failed to toggle eatlist', 'error');
                          }
                        } catch {
                          showToast('Failed to toggle eatlist', 'error');
                        } finally {
                          setTogglingEatlist(null);
                        }
                      }}
                      disabled={togglingEatlist === restaurant.id}
                      className={`p-2 rounded-full backdrop-blur-md border transition-all cursor-pointer ${
                        restaurant.isInEatlist
                          ? 'bg-emerald-400 text-zinc-950 border-emerald-300 shadow-lg'
                          : 'bg-black/55 text-zinc-200 border-white/15 hover:bg-black/80'
                      }`}
                      title={restaurant.isInEatlist ? 'Remove from Eat List' : 'Save to Eat List'}
                    >
                      <Bookmark
                        size={14}
                        className={restaurant.isInEatlist ? 'fill-current' : ''}
                      />
                    </button>
                  )}

                  {isAdmin && !readOnlyMode && (
                    <>
                      <button
                        onClick={async () => {
                          const target = !restaurant.metadata?.vegOnly;
                          try {
                            const res = await fetch('/api/restaurants/veg-only', {
                              method: 'POST',
                              headers: { 'Content-Type': 'application/json' },
                              body: JSON.stringify({ restaurantId: restaurant.id, vegOnly: target }),
                            });
                            if (res.ok) {
                              setRestaurants((prev) =>
                                prev.map((r) =>
                                  r.id === restaurant.id
                                    ? { ...r, metadata: { ...(r.metadata || {}), vegOnly: target } }
                                    : r
                                )
                              );
                              showToast(
                                target ? 'Marked as pure veg' : 'Pure veg tag removed',
                                'success'
                              );
                            }
                          } catch {
                            showToast('Failed to update veg-only', 'error');
                          }
                        }}
                        className={`p-2 rounded-full backdrop-blur-md border transition-all cursor-pointer ${
                          restaurant.metadata?.vegOnly
                            ? 'bg-emerald-500 text-zinc-950 border-emerald-300'
                            : 'bg-black/55 text-zinc-300 border-white/15 opacity-0 group-hover:opacity-100'
                        }`}
                        title={
                          restaurant.metadata?.vegOnly
                            ? 'Pure veg enabled (click to disable)'
                            : 'Mark as pure veg (Admin)'
                        }
                      >
                        <Leaf size={14} />
                      </button>

                      <button
                        onClick={() => handleDeleteRestaurant(restaurant.id, restaurant.name)}
                        disabled={deletingRestaurant === restaurant.id}
                        className="p-2 rounded-full backdrop-blur-md bg-rose-600/85 hover:bg-rose-500 text-white border border-rose-400/30 opacity-90 sm:opacity-0 sm:group-hover:opacity-100 transition-all cursor-pointer"
                        title="Delete restaurant (Admin)"
                      >
                        {deletingRestaurant === restaurant.id ? (
                          <div className="animate-spin rounded-full h-3.5 w-3.5 border-2 border-white border-t-transparent" />
                        ) : (
                          <Trash2 size={14} />
                        )}
                      </button>
                    </>
                  )}
                </div>

                {/* Top-Right Pure Veg Badge */}
                {restaurant.metadata?.vegOnly && (
                  <div className="absolute top-2.5 right-2.5 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500/90 text-zinc-950 text-[10px] font-bold uppercase tracking-wider shadow">
                    <Leaf size={10} /> Pure Veg
                  </div>
                )}

                {/* Bottom Overlay: Cuisine + Counts */}
                <div className="absolute bottom-2.5 inset-x-3 flex items-center justify-between gap-2 z-10">
                  {restaurant.cuisine ? (
                    <span className="px-2 py-0.5 rounded-md bg-black/65 backdrop-blur-md border border-white/10 text-[10px] uppercase tracking-wider font-semibold text-zinc-200 truncate max-w-[140px]">
                      {restaurant.cuisine}
                    </span>
                  ) : (
                    <span />
                  )}

                  <button
                    onClick={() =>
                      setActiveReviews({
                        restaurantId: restaurant.id,
                        restaurantName: restaurant.name,
                      })
                    }
                    className="flex items-center gap-2 px-2 py-0.5 rounded-md bg-black/65 hover:bg-black/85 backdrop-blur-md border border-white/10 text-[11px] font-mono-num text-zinc-300 cursor-pointer"
                  >
                    <span className="inline-flex items-center gap-0.5">
                      <Star size={10} className="text-amber-400" />
                      {restaurant.ratingsCount}
                    </span>
                    <span className="inline-flex items-center gap-0.5">
                      <MessageSquare size={10} className="text-sky-400" />
                      {restaurant.reviewsCount}
                    </span>
                  </button>
                </div>
              </div>

              {/* Card Body */}
              <div className="p-4 flex flex-col flex-1 gap-3">
                <div>
                  {restaurant.googleMapsUrl ? (
                    <a
                      href={restaurant.googleMapsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-semibold text-base text-zinc-100 hover:text-emerald-300 transition-colors leading-snug inline-flex items-center gap-1.5 group/link"
                      title={`Open ${restaurant.name} in Google Maps`}
                    >
                      <span className="line-clamp-1">{restaurant.name}</span>
                      <ExternalLink
                        size={12}
                        className="text-zinc-500 group-hover/link:text-emerald-300 shrink-0"
                      />
                    </a>
                  ) : (
                    <h3 className="font-semibold text-base text-zinc-100 leading-snug line-clamp-1">
                      {restaurant.name}
                    </h3>
                  )}

                  <div className="flex items-center justify-between gap-2 mt-1.5 text-xs text-zinc-400">
                    {address ? (
                      <div className="flex items-center gap-1 min-w-0">
                        <MapPin size={11} className="text-zinc-500 shrink-0" />
                        <span className="truncate">{address}</span>
                      </div>
                    ) : (
                      <span />
                    )}

                    <span className="inline-flex items-center gap-1 text-[11px] text-zinc-500 shrink-0">
                      <User size={10} />
                      {restaurant.addedBy ? restaurant.addedBy.name : 'System'}
                    </span>
                  </div>
                </div>

                {/* User's Own Grade Pills (if rated) */}
                {(restaurant.userVegRating ||
                  restaurant.userNonVegRating ||
                  restaurant.globalVegAvailability === 'NOT_AVAILABLE' ||
                  restaurant.globalNonVegAvailability === 'NOT_AVAILABLE') && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    {(restaurant.globalVegAvailability === 'NOT_AVAILABLE' ||
                      restaurant.userVegRating ||
                      restaurant.userVegAvailability === 'NOT_AVAILABLE') && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-mono-num font-semibold bg-emerald-500/10 border border-emerald-400/25 text-emerald-300">
                        <Leaf size={10} />
                        You:{' '}
                        {restaurant.globalVegAvailability === 'NOT_AVAILABLE' ||
                        restaurant.userVegAvailability === 'NOT_AVAILABLE'
                          ? 'N/A'
                          : restaurant.userVegRating
                          ? getRatingDisplay(restaurant.userVegRating)
                          : 'NR'}
                      </span>
                    )}
                    {!restaurant.metadata?.vegOnly &&
                      (restaurant.globalNonVegAvailability === 'NOT_AVAILABLE' ||
                        restaurant.userNonVegRating ||
                        restaurant.userNonVegAvailability === 'NOT_AVAILABLE') && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-mono-num font-semibold bg-rose-500/10 border border-rose-400/25 text-rose-300">
                          <Utensils size={10} />
                          You:{' '}
                          {restaurant.globalNonVegAvailability === 'NOT_AVAILABLE' ||
                          restaurant.userNonVegAvailability === 'NOT_AVAILABLE'
                            ? 'N/A'
                            : restaurant.userNonVegRating
                            ? getRatingDisplay(restaurant.userNonVegRating)
                            : 'NR'}
                        </span>
                      )}
                  </div>
                )}

                {/* Friend Scores */}
                <div
                  className={`grid ${
                    restaurant.metadata?.vegOnly ? 'grid-cols-1' : 'grid-cols-2'
                  } gap-2`}
                >
                  <Scorecard
                    score={
                      restaurant.globalVegAvailability === 'NOT_AVAILABLE'
                        ? null
                        : restaurant.aggregateVegScore
                    }
                    label="Veg"
                    compact={true}
                  />
                  {!restaurant.metadata?.vegOnly && (
                    <Scorecard
                      score={
                        restaurant.globalNonVegAvailability === 'NOT_AVAILABLE'
                          ? null
                          : restaurant.aggregateNonVegScore
                      }
                      label="Non-Veg"
                      compact={true}
                    />
                  )}
                </div>

                {/* Action Row */}
                <div className="flex items-center gap-1.5 pt-2 mt-auto border-t border-white/[0.06]">
                  {!readOnlyMode && currentUser && (
                    <button
                      onClick={() =>
                        setRatingModal({
                          restaurantId: restaurant.id,
                          restaurantName: restaurant.name,
                        })
                      }
                      className="flex-1 py-1.5 px-3 rounded-xl text-xs font-semibold bg-emerald-500/15 hover:bg-emerald-500 text-emerald-300 hover:text-zinc-950 border border-emerald-400/30 transition-all cursor-pointer"
                    >
                      Grade
                    </button>
                  )}

                  <button
                    onClick={() =>
                      setActiveReviews({
                        restaurantId: restaurant.id,
                        restaurantName: restaurant.name,
                      })
                    }
                    className="p-2 rounded-xl bg-white/[0.04] hover:bg-white/[0.1] text-zinc-400 hover:text-zinc-100 border border-white/[0.06] transition-colors cursor-pointer"
                    title="View ratings & reviews"
                  >
                    <Info size={14} />
                  </button>

                  {!readOnlyMode && (
                    <button
                      onClick={() =>
                        setAddReviewModal({
                          restaurantId: restaurant.id,
                          restaurantName: restaurant.name,
                        })
                      }
                      className="p-2 rounded-xl bg-white/[0.04] hover:bg-sky-500/20 text-zinc-400 hover:text-sky-300 border border-white/[0.06] transition-colors cursor-pointer"
                      title="Write a review"
                    >
                      <MessageSquare size={14} />
                    </button>
                  )}

                  <button
                    onClick={() => shareRestaurant(restaurant)}
                    className="p-2 rounded-xl bg-white/[0.04] hover:bg-emerald-500/20 text-zinc-400 hover:text-emerald-300 border border-white/[0.06] transition-colors cursor-pointer"
                    title="Copy details"
                  >
                    <Share2 size={14} />
                  </button>

                  {isAdmin && (
                    <button
                      onClick={() =>
                        setImageManager({
                          restaurantId: restaurant.id,
                          restaurantName: restaurant.name,
                        })
                      }
                      className="p-2 rounded-xl bg-white/[0.04] hover:bg-purple-500/20 text-zinc-400 hover:text-purple-300 border border-white/[0.06] transition-colors cursor-pointer"
                      title="Manage photos (Admin)"
                    >
                      <ImageIcon size={14} />
                    </button>
                  )}
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {addReviewModal && currentUser && (
        <AddRestaurantReviewModal
          restaurantId={addReviewModal.restaurantId}
          restaurantName={addReviewModal.restaurantName}
          userId={currentUser.id}
          onClose={() => setAddReviewModal(null)}
          onReviewAdded={() => fetchRestaurantData()}
        />
      )}

      {activeReviews && (
        <RestaurantReviewsModal
          restaurantId={activeReviews.restaurantId}
          restaurantName={activeReviews.restaurantName}
          currentUserId={readOnlyMode ? undefined : currentUser?.id}
          onClose={() => setActiveReviews(null)}
          onReviewDeleted={() => {
            setRestaurants((prev) =>
              prev.map((r) =>
                r.id === activeReviews.restaurantId
                  ? { ...r, reviewsCount: Math.max(0, r.reviewsCount - 1) }
                  : r
              )
            );
            setTimeout(() => fetchRestaurantData(), 500);
          }}
        />
      )}

      {ratingModal && (
        <RestaurantRatingModal
          restaurantId={ratingModal.restaurantId}
          restaurantName={ratingModal.restaurantName}
          onClose={() => setRatingModal(null)}
          onRatingUpdate={handleRatingUpdate}
          initialVegRating={
            restaurants.find((r) => r.id === ratingModal.restaurantId)?.userVegRating
          }
          initialNonVegRating={
            restaurants.find((r) => r.id === ratingModal.restaurantId)?.userNonVegRating
          }
          initialVegAvailability={
            restaurants.find((r) => r.id === ratingModal.restaurantId)?.userVegAvailability
          }
          initialNonVegAvailability={
            restaurants.find((r) => r.id === ratingModal.restaurantId)?.userNonVegAvailability
          }
          hideNonVeg={
            restaurants.find((r) => r.id === ratingModal.restaurantId)?.metadata?.vegOnly === true
          }
        />
      )}

      {imageManager && (
        <RestaurantImageManager
          restaurantId={imageManager.restaurantId}
          restaurantName={imageManager.restaurantName}
          onClose={() => setImageManager(null)}
          onImagesUpdated={() => fetchRestaurantData()}
        />
      )}
    </div>
  );
}
