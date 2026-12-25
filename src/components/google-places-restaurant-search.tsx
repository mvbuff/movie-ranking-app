'use client';

import { useState } from 'react';
import { useUser } from '@/context/user-context';
import { useToast } from '@/context/toast-context';
import {
  Search,
  MapPin,
  Star,
  DollarSign,
  Clock,
  Plus,
  ExternalLink,
  Utensils,
  X,
  Crosshair,
} from 'lucide-react';
import { trimCountryFromAddress } from '@/lib/address-utils';
import Image from 'next/image';

interface GooglePlacesRestaurant {
  googlePlaceId: string;
  name: string;
  address: string;
  cuisine: string;
  rating?: number;
  priceLevel?: number;
  coordinates: {
    lat: number;
    lng: number;
  };
  isOpen?: boolean;
  website?: string;
  phone?: string;
  description: string;
  photos: string[];
  businessStatus?: string;
  userRatingsTotal?: number;
  googleMapsUrl: string;
}

interface GooglePlacesSearchProps {
  onRestaurantAdded: () => void;
}

export default function GooglePlacesRestaurantSearch({
  onRestaurantAdded,
}: GooglePlacesSearchProps) {
  const { currentUser } = useUser();
  const { showToast } = useToast();
  const [isSearching, setIsSearching] = useState(false);
  const [searchResults, setSearchResults] = useState<GooglePlacesRestaurant[]>([]);
  const [addingRestaurant, setAddingRestaurant] = useState<string | null>(null);
  const [vegOnlySelection, setVegOnlySelection] = useState<Record<string, boolean>>({});
  const [searchParams, setSearchParams] = useState({
    query: '',
    location: '',
    radius: '5000',
    minPrice: '',
    maxPrice: '',
    openNow: false,
    vegOnly: false,
  });

  const extractLocationFromAddress = (address: string): string => {
    if (!address) return '';
    const parts = address.split(',').map((part) => part.trim());
    if (parts.length >= 3) {
      const filteredParts = parts.filter(
        (part) =>
          !part.match(/^\d{5}(-\d{4})?$/) &&
          !part.match(/^[A-Z]{2}$/) &&
          part.toLowerCase() !== 'usa' &&
          part.toLowerCase() !== 'united states'
      );
      if (filteredParts.length >= 2) {
        return filteredParts.slice(-2).join(', ');
      } else if (filteredParts.length === 1) {
        return filteredParts[0];
      }
    }
    return parts[0] || '';
  };

  const getCurrentLocation = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const { latitude, longitude } = position.coords;
          setSearchParams((prev) => ({
            ...prev,
            location: `${latitude},${longitude}`,
          }));
          showToast('Location updated!', 'success');
        },
        (error) => {
          console.error('Error getting location:', error);
          showToast('Could not get your location. Please enter manually.', 'error');
        }
      );
    } else {
      showToast('Geolocation is not supported by this browser.', 'error');
    }
  };

  const searchRestaurants = async () => {
    if (!searchParams.query && !searchParams.location) {
      showToast('Please enter a search query or location', 'error');
      return;
    }

    setIsSearching(true);
    try {
      const urlParams = new URLSearchParams();
      if (searchParams.query) urlParams.append('query', searchParams.query);
      if (searchParams.location) urlParams.append('location', searchParams.location);
      if (searchParams.radius) urlParams.append('radius', searchParams.radius);
      if (searchParams.minPrice) urlParams.append('minprice', searchParams.minPrice);
      if (searchParams.maxPrice) urlParams.append('maxprice', searchParams.maxPrice);
      if (searchParams.openNow) urlParams.append('open_now', 'true');

      const response = await fetch(`/api/restaurants/search-google-places?${urlParams.toString()}`);
      if (!response.ok) {
        throw new Error('Failed to search restaurants');
      }

      const data = await response.json();
      setSearchResults(data.results || []);

      if (data.results.length === 0) {
        showToast('No restaurants found. Try a different search.', 'info');
      } else {
        showToast(`Found ${data.results.length} restaurants!`, 'success');
      }
    } catch (error) {
      console.error('Search error:', error);
      showToast('Failed to search restaurants. Please try again.', 'error');
    } finally {
      setIsSearching(false);
    }
  };

  const addRestaurant = async (restaurant: GooglePlacesRestaurant) => {
    if (!currentUser) {
      showToast('You must be logged in to add restaurants', 'error');
      return;
    }

    setAddingRestaurant(restaurant.googlePlaceId);
    try {
      const response = await fetch('/api/restaurants', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: restaurant.name,
          address: restaurant.address,
          location: extractLocationFromAddress(restaurant.address),
          cuisine: restaurant.cuisine,
          description: restaurant.description,
          googleMapsUrl: restaurant.googleMapsUrl,
          googlePlaceId: restaurant.googlePlaceId,
          userId: currentUser.id,
          metadata: {
            rating: restaurant.rating,
            priceLevel: restaurant.priceLevel,
            coordinates: restaurant.coordinates,
            website: restaurant.website,
            phone: restaurant.phone,
            photos: restaurant.photos.slice(0, 3),
            businessStatus: restaurant.businessStatus,
            userRatingsTotal: restaurant.userRatingsTotal,
            vicinity: restaurant.address,
            formatted_address: restaurant.address,
            vegOnly: vegOnlySelection[restaurant.googlePlaceId] ?? searchParams.vegOnly,
          },
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to add restaurant');
      }

      showToast('Restaurant added successfully!', 'success');
      onRestaurantAdded();
      setSearchResults((prev) =>
        prev.filter((r) => r.googlePlaceId !== restaurant.googlePlaceId)
      );
      setVegOnlySelection((prev) => {
        const clone = { ...prev };
        delete clone[restaurant.googlePlaceId];
        return clone;
      });
    } catch (error) {
      console.error('Add restaurant error:', error);
      showToast(error instanceof Error ? error.message : 'Failed to add restaurant', 'error');
    } finally {
      setAddingRestaurant(null);
    }
  };

  const getPriceLevelDisplay = (level?: number) => {
    if (level === undefined || level === null) return 'N/A';
    return '$'.repeat(Math.max(1, level));
  };

  return (
    <div className="space-y-5">
      {/* Main Search Inputs */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-medium text-zinc-400 mb-1.5">
            Restaurant or Cuisine
          </label>
          <div className="relative">
            <Search
              size={15}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500 pointer-events-none"
            />
            <input
              type="text"
              placeholder="e.g., Biryani, Pizza, Sushi, Thai..."
              value={searchParams.query}
              onChange={(e) => setSearchParams((prev) => ({ ...prev, query: e.target.value }))}
              onKeyDown={(e) => e.key === 'Enter' && searchRestaurants()}
              className="w-full pl-10 pr-8 py-2.5 text-sm rounded-xl bg-black/45 border border-white/[0.1] placeholder:text-zinc-500 focus:outline-none focus:border-emerald-400/60"
            />
            {searchParams.query && (
              <button
                type="button"
                onClick={() => setSearchParams((prev) => ({ ...prev, query: '' }))}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-200 cursor-pointer"
              >
                <X size={15} />
              </button>
            )}
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-zinc-400 mb-1.5">Location</label>
          <div className="flex gap-2">
            <div className="relative flex-1">
              <MapPin
                size={15}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500 pointer-events-none"
              />
              <input
                type="text"
                placeholder="City, neighborhood, or address"
                value={searchParams.location}
                onChange={(e) =>
                  setSearchParams((prev) => ({ ...prev, location: e.target.value }))
                }
                onKeyDown={(e) => e.key === 'Enter' && searchRestaurants()}
                className="w-full pl-10 pr-8 py-2.5 text-sm rounded-xl bg-black/45 border border-white/[0.1] placeholder:text-zinc-500 focus:outline-none focus:border-emerald-400/60"
              />
              {searchParams.location && (
                <button
                  type="button"
                  onClick={() => setSearchParams((prev) => ({ ...prev, location: '' }))}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-200 cursor-pointer"
                >
                  <X size={15} />
                </button>
              )}
            </div>
            <button
              type="button"
              onClick={getCurrentLocation}
              className="px-3.5 py-2.5 rounded-xl bg-white/[0.06] hover:bg-emerald-500/20 text-zinc-300 hover:text-emerald-300 border border-white/[0.1] transition-colors cursor-pointer"
              title="Use current location"
            >
              <Crosshair className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Filters Row */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3 items-end">
        <div>
          <label className="block text-xs text-zinc-500 mb-1">Radius</label>
          <select
            value={searchParams.radius}
            onChange={(e) => setSearchParams((prev) => ({ ...prev, radius: e.target.value }))}
            className="w-full px-3 py-2 text-xs rounded-xl bg-black/45 border border-white/[0.09] text-zinc-200 cursor-pointer"
          >
            <option value="1000">1 km</option>
            <option value="5000">5 km</option>
            <option value="10000">10 km</option>
            <option value="25000">25 km</option>
            <option value="50000">50 km</option>
          </select>
        </div>

        <div>
          <label className="block text-xs text-zinc-500 mb-1">Min Price</label>
          <select
            value={searchParams.minPrice}
            onChange={(e) => setSearchParams((prev) => ({ ...prev, minPrice: e.target.value }))}
            className="w-full px-3 py-2 text-xs rounded-xl bg-black/45 border border-white/[0.09] text-zinc-200 cursor-pointer"
          >
            <option value="">Any</option>
            <option value="1">$ Budget</option>
            <option value="2">$$ Moderate</option>
            <option value="3">$$$ Upscale</option>
            <option value="4">$$$$ Fine Dining</option>
          </select>
        </div>

        <div>
          <label className="block text-xs text-zinc-500 mb-1">Max Price</label>
          <select
            value={searchParams.maxPrice}
            onChange={(e) => setSearchParams((prev) => ({ ...prev, maxPrice: e.target.value }))}
            className="w-full px-3 py-2 text-xs rounded-xl bg-black/45 border border-white/[0.09] text-zinc-200 cursor-pointer"
          >
            <option value="">Any</option>
            <option value="1">$ Budget</option>
            <option value="2">$$ Moderate</option>
            <option value="3">$$$ Upscale</option>
            <option value="4">$$$$ Fine Dining</option>
          </select>
        </div>

        <label className="flex items-center gap-2 h-9 px-3 rounded-xl bg-black/30 border border-white/[0.07] text-xs text-zinc-300 cursor-pointer">
          <input
            type="checkbox"
            checked={searchParams.openNow}
            onChange={(e) => setSearchParams((prev) => ({ ...prev, openNow: e.target.checked }))}
            className="accent-emerald-500"
          />
          <span>Open now</span>
        </label>

        <label className="flex items-center gap-2 h-9 px-3 rounded-xl bg-black/30 border border-white/[0.07] text-xs text-zinc-300 cursor-pointer">
          <input
            type="checkbox"
            checked={searchParams.vegOnly}
            onChange={(e) => setSearchParams((prev) => ({ ...prev, vegOnly: e.target.checked }))}
            className="accent-emerald-500"
          />
          <span>Pure veg</span>
        </label>
      </div>

      <button
        onClick={searchRestaurants}
        disabled={isSearching}
        className="w-full py-2.5 px-4 rounded-xl text-sm font-semibold bg-emerald-500 hover:bg-emerald-400 text-zinc-950 disabled:opacity-50 flex items-center justify-center gap-2 transition-colors shadow-lg shadow-emerald-500/20 cursor-pointer"
      >
        {isSearching ? (
          <>
            <div className="animate-spin rounded-full h-4 w-4 border-2 border-zinc-950/30 border-t-zinc-950" />
            Searching Google Places...
          </>
        ) : (
          <>
            <Search className="w-4 h-4" />
            Search Restaurants
          </>
        )}
      </button>

      {/* Results */}
      {searchResults.length > 0 && (
        <div className="pt-3 border-t border-white/[0.07] space-y-3 animate-fade-in-down">
          <div className="flex items-center justify-between">
            <h3 className="text-xs uppercase tracking-[0.15em] font-semibold text-zinc-400">
              Google Places Results ({searchResults.length})
            </h3>
            <button
              onClick={() => setSearchResults([])}
              className="text-xs text-zinc-400 hover:text-zinc-200 cursor-pointer"
            >
              Clear
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {searchResults.map((restaurant) => (
              <div
                key={restaurant.googlePlaceId}
                className="glass-card rounded-2xl overflow-hidden flex flex-col"
              >
                {restaurant.photos.length > 0 && (
                  <div className="relative w-full aspect-[16/9] bg-zinc-900">
                    <Image
                      src={restaurant.photos[0]}
                      alt={restaurant.name}
                      fill
                      className="object-cover"
                      sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#12121a] via-transparent to-transparent" />
                  </div>
                )}

                <div className="p-4 flex flex-col flex-1 gap-2">
                  <h4 className="font-semibold text-zinc-100 text-sm">{restaurant.name}</h4>

                  <div className="space-y-1 text-xs text-zinc-400">
                    <div className="flex items-center gap-1.5">
                      <Utensils className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                      <span>{restaurant.cuisine}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
                      <span className="line-clamp-1">
                        {trimCountryFromAddress(restaurant.address)}
                      </span>
                    </div>
                    <div className="flex items-center gap-3 flex-wrap pt-0.5">
                      {restaurant.rating && (
                        <span className="inline-flex items-center gap-1 font-mono-num text-amber-300">
                          <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                          {restaurant.rating.toFixed(1)}
                          {restaurant.userRatingsTotal && (
                            <span className="text-zinc-500">({restaurant.userRatingsTotal})</span>
                          )}
                        </span>
                      )}
                      {restaurant.priceLevel !== undefined && (
                        <span className="inline-flex items-center gap-0.5 font-mono-num text-zinc-300">
                          <DollarSign className="w-3 h-3" />
                          {getPriceLevelDisplay(restaurant.priceLevel)}
                        </span>
                      )}
                      {restaurant.isOpen !== undefined && (
                        <span
                          className={`inline-flex items-center gap-1 ${
                            restaurant.isOpen ? 'text-emerald-400' : 'text-rose-400'
                          }`}
                        >
                          <Clock className="w-3 h-3" />
                          {restaurant.isOpen ? 'Open' : 'Closed'}
                        </span>
                      )}
                    </div>
                  </div>

                  <label className="flex items-center gap-2 text-xs text-zinc-300 pt-1 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={!!vegOnlySelection[restaurant.googlePlaceId]}
                      onChange={(e) =>
                        setVegOnlySelection((prev) => ({
                          ...prev,
                          [restaurant.googlePlaceId]: e.target.checked,
                        }))
                      }
                      className="accent-emerald-500"
                    />
                    <span>Pure veg spot</span>
                  </label>

                  <div className="flex gap-2 pt-2 mt-auto">
                    <button
                      onClick={() => addRestaurant(restaurant)}
                      disabled={addingRestaurant === restaurant.googlePlaceId}
                      className="flex-1 bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-semibold px-3 py-2 rounded-xl text-xs disabled:opacity-50 flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                    >
                      {addingRestaurant === restaurant.googlePlaceId ? (
                        <>
                          <div className="animate-spin rounded-full h-3 w-3 border-2 border-zinc-950/30 border-t-zinc-950" />
                          Adding...
                        </>
                      ) : (
                        <>
                          <Plus className="w-3.5 h-3.5" />
                          Add Spot
                        </>
                      )}
                    </button>

                    <a
                      href={restaurant.googleMapsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3 py-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] text-zinc-200 border border-white/[0.09] text-xs flex items-center justify-center gap-1 transition-colors"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      Maps
                    </a>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
