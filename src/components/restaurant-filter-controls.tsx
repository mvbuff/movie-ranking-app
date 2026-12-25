'use client';

import { useState } from 'react';
import {
  X,
  Search,
  MapPin,
  Utensils,
  Leaf,
  Loader2,
  Bookmark,
  ArrowUpDown,
  SlidersHorizontal,
  RotateCcw,
} from 'lucide-react';
import { useDebounceArray } from '@/hooks/useDebounce';

export type DietaryFilter = 'ALL' | 'VEG_ONLY' | 'NON_VEG_ONLY' | 'EATLIST';
export type RestaurantSortKey =
  | 'aggregateScore'
  | 'addedDate'
  | 'name'
  | 'vegRating'
  | 'nonVegRating';

interface RestaurantFilterControlsProps {
  searchTerm: string;
  onSearchChange: (term: string) => void;
  cuisineFilter: string;
  onCuisineFilterChange: (cuisine: string) => void;
  locationFilter: string;
  onLocationFilterChange: (location: string) => void;
  dietaryFilter: DietaryFilter;
  onDietaryFilterChange: (filter: DietaryFilter) => void;
  sortBy: RestaurantSortKey;
  onSortChange: (key: RestaurantSortKey) => void;
  readOnlyMode?: boolean;
  vegScoreThreshold: number;
  onVegScoreThresholdChange: (threshold: number) => void;
  nonVegScoreThreshold: number;
  onNonVegScoreThresholdChange: (threshold: number) => void;
  ignoreNonVegForVeg: boolean;
  onIgnoreNonVegForVegChange: (ignore: boolean) => void;
  ignoreVegForNonVeg: boolean;
  onIgnoreVegForNonVegChange: (ignore: boolean) => void;
}

const cuisineOptions = [
  'Indian',
  'Chinese',
  'Italian',
  'Mexican',
  'Thai',
  'Japanese',
  'American',
  'Mediterranean',
  'French',
  'Korean',
  'Vietnamese',
  'Lebanese',
  'Turkish',
  'Brazilian',
  'Greek',
  'Spanish',
  'Ethiopian',
  'Moroccan',
  'Other',
];

const dietaryOptions = [
  { id: 'ALL' as const, name: 'All Spots' },
  { id: 'VEG_ONLY' as const, name: 'Pure Veg' },
  { id: 'NON_VEG_ONLY' as const, name: 'Non-Veg' },
  { id: 'EATLIST' as const, name: 'Eat List' },
];

export default function RestaurantFilterControls({
  searchTerm,
  onSearchChange,
  cuisineFilter,
  onCuisineFilterChange,
  locationFilter,
  onLocationFilterChange,
  dietaryFilter,
  onDietaryFilterChange,
  sortBy,
  onSortChange,
  readOnlyMode = false,
  vegScoreThreshold,
  onVegScoreThresholdChange,
  nonVegScoreThreshold,
  onNonVegScoreThresholdChange,
  ignoreNonVegForVeg,
  onIgnoreNonVegForVegChange,
  ignoreVegForNonVeg,
  onIgnoreVegForNonVegChange,
}: RestaurantFilterControlsProps) {
  const [showAdvancedThresholds, setShowAdvancedThresholds] = useState(false);

  const [currentSearch, debouncedSearch] = useDebounceArray(searchTerm, 300);
  const [currentLocation, debouncedLocation] = useDebounceArray(locationFilter, 300);
  const [currentVegScore, debouncedVegScore] = useDebounceArray(vegScoreThreshold, 500);
  const [currentNonVegScore, debouncedNonVegScore] = useDebounceArray(nonVegScoreThreshold, 500);

  const isSearching =
    currentSearch !== debouncedSearch ||
    currentLocation !== debouncedLocation ||
    currentVegScore !== debouncedVegScore ||
    currentNonVegScore !== debouncedNonVegScore;

  const hasActiveFilters =
    searchTerm !== '' ||
    cuisineFilter !== '' ||
    locationFilter !== '' ||
    dietaryFilter !== 'ALL' ||
    vegScoreThreshold !== 3 ||
    nonVegScoreThreshold !== 3 ||
    ignoreNonVegForVeg ||
    ignoreVegForNonVeg;

  return (
    <div className="glass-panel rounded-2xl p-4 sm:p-5 space-y-4 shadow-xl shadow-black/30">
      {/* Top Row: Dietary Pills + Advanced Thresholds Toggle + Reset */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 flex-wrap">
          {dietaryOptions.map(({ id, name }) => {
            if (readOnlyMode && id === 'EATLIST') return null;
            const isActive = dietaryFilter === id;
            const activeClass =
              id === 'VEG_ONLY'
                ? 'bg-emerald-500 text-zinc-950 border-emerald-400 shadow-[0_0_18px_-4px_rgba(16,185,129,0.6)]'
                : id === 'NON_VEG_ONLY'
                ? 'bg-rose-500 text-white border-rose-400 shadow-[0_0_18px_-4px_rgba(244,63,94,0.6)]'
                : id === 'EATLIST'
                ? 'bg-sky-500/25 text-sky-200 border-sky-400/45'
                : 'bg-emerald-400 text-zinc-950 border-emerald-300 shadow-[0_0_18px_-4px_rgba(52,211,153,0.55)]';

            return (
              <button
                key={id}
                onClick={() => onDietaryFilterChange(id)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs sm:text-sm font-semibold rounded-full border transition-all cursor-pointer ${
                  isActive
                    ? activeClass
                    : 'bg-white/[0.03] text-zinc-400 border-white/[0.07] hover:text-zinc-100 hover:bg-white/[0.07]'
                }`}
              >
                {id === 'VEG_ONLY' && <Leaf size={13} />}
                {id === 'NON_VEG_ONLY' && <Utensils size={13} />}
                {id === 'EATLIST' && <Bookmark size={13} />}
                <span>{name}</span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          {!readOnlyMode && (
            <button
              onClick={() => setShowAdvancedThresholds((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium border transition-colors cursor-pointer ${
                showAdvancedThresholds || vegScoreThreshold > 3 || nonVegScoreThreshold > 3
                  ? 'bg-emerald-500/15 text-emerald-300 border-emerald-400/35'
                  : 'bg-white/[0.04] text-zinc-400 border-white/[0.08] hover:text-zinc-200'
              }`}
            >
              <SlidersHorizontal size={13} />
              <span>Score Sliders</span>
            </button>
          )}

          {hasActiveFilters && (
            <button
              onClick={() => {
                onSearchChange('');
                onCuisineFilterChange('');
                onLocationFilterChange('');
                onDietaryFilterChange('ALL');
                onVegScoreThresholdChange(3);
                onNonVegScoreThresholdChange(3);
                onIgnoreNonVegForVegChange(false);
                onIgnoreVegForNonVegChange(false);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium bg-white/[0.05] hover:bg-white/[0.1] text-zinc-300 border border-white/[0.08] transition-colors cursor-pointer"
            >
              <RotateCcw size={12} />
              <span>Reset</span>
            </button>
          )}
        </div>
      </div>

      {/* Main Search + Filter Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-3 border-t border-white/[0.06]">
        {/* Search */}
        <div className="relative">
          {isSearching ? (
            <Loader2
              size={15}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-emerald-400 animate-spin pointer-events-none"
            />
          ) : (
            <Search
              size={15}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500 pointer-events-none"
            />
          )}
          <input
            id="restaurant-search"
            type="text"
            value={searchTerm}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search name, dish, address..."
            className="w-full pl-10 pr-8 py-2.5 text-sm rounded-xl bg-black/40 border border-white/[0.08] placeholder:text-zinc-500 focus:outline-none focus:border-emerald-400/50 focus:ring-2 focus:ring-emerald-400/15"
          />
          {searchTerm && (
            <button
              onClick={() => onSearchChange('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-zinc-500 hover:text-zinc-200 cursor-pointer"
              title="Clear search"
            >
              <X size={14} />
            </button>
          )}
        </div>

        {/* Cuisine */}
        <div className="relative">
          <Utensils
            size={15}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500 pointer-events-none"
          />
          <select
            id="cuisine-filter"
            value={cuisineFilter}
            onChange={(e) => onCuisineFilterChange(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 text-sm rounded-xl bg-black/40 border border-white/[0.08] text-zinc-100 focus:outline-none focus:border-emerald-400/50 cursor-pointer"
          >
            <option value="">All Cuisines</option>
            {cuisineOptions.map((cuisine) => (
              <option key={cuisine} value={cuisine}>
                {cuisine}
              </option>
            ))}
          </select>
        </div>

        {/* Location */}
        <div className="relative">
          <MapPin
            size={15}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500 pointer-events-none"
          />
          <input
            id="location-filter"
            type="text"
            value={locationFilter}
            onChange={(e) => onLocationFilterChange(e.target.value)}
            placeholder="Filter by neighborhood / city..."
            className="w-full pl-10 pr-8 py-2.5 text-sm rounded-xl bg-black/40 border border-white/[0.08] placeholder:text-zinc-500 focus:outline-none focus:border-emerald-400/50"
          />
          {locationFilter && (
            <button
              onClick={() => onLocationFilterChange('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-zinc-500 hover:text-zinc-200 cursor-pointer"
              title="Clear location filter"
            >
              <X size={14} />
            </button>
          )}
        </div>

        {/* Sort By */}
        <div className="relative">
          <ArrowUpDown
            size={15}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500 pointer-events-none"
          />
          <select
            id="sort-by"
            value={sortBy}
            onChange={(e) => onSortChange(e.target.value as RestaurantSortKey)}
            className="w-full pl-10 pr-4 py-2.5 text-sm rounded-xl bg-black/40 border border-white/[0.08] text-zinc-100 focus:outline-none focus:border-emerald-400/50 cursor-pointer"
          >
            <option value="addedDate">Sort: Recently Added</option>
            <option value="aggregateScore">
              Sort: {readOnlyMode ? 'Community Score' : 'Friend Score'}
            </option>
            <option value="vegRating">Sort: Veg Rating</option>
            <option value="nonVegRating">Sort: Non-Veg Rating</option>
            <option value="name">Sort: Name (A-Z)</option>
          </select>
        </div>
      </div>

      {/* Expandable Veg / Non-Veg Thresholds */}
      {!readOnlyMode && showAdvancedThresholds && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-3 border-t border-white/[0.06] animate-fade-in-down">
          {/* Veg Score */}
          <div className="p-3.5 rounded-xl bg-emerald-500/[0.05] border border-emerald-400/20 space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-300">
                <Leaf size={14} /> Min. Veg Score
              </span>
              <span className="font-mono-num font-bold text-emerald-200">
                {vegScoreThreshold}/10
              </span>
            </div>
            <input
              id="veg-score-threshold"
              type="range"
              min="3"
              max="10"
              step="1"
              value={vegScoreThreshold}
              onChange={(e) => onVegScoreThresholdChange(parseFloat(e.target.value))}
              className="veg-slider w-full cursor-pointer"
            />
            <label className="flex items-center gap-2 text-xs text-zinc-400 cursor-pointer">
              <input
                id="ignore-nonveg-for-veg"
                type="checkbox"
                checked={ignoreNonVegForVeg}
                onChange={(e) => onIgnoreNonVegForVegChange(e.target.checked)}
                className="rounded border-white/20 bg-black/50 accent-emerald-500"
              />
              <span>Ignore non-veg ratings when ranking veg options</span>
            </label>
          </div>

          {/* Non-Veg Score */}
          <div className="p-3.5 rounded-xl bg-rose-500/[0.05] border border-rose-400/20 space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="inline-flex items-center gap-1.5 font-semibold text-rose-300">
                <Utensils size={14} /> Min. Non-Veg Score
              </span>
              <span className="font-mono-num font-bold text-rose-200">
                {nonVegScoreThreshold}/10
              </span>
            </div>
            <input
              id="nonveg-score-threshold"
              type="range"
              min="3"
              max="10"
              step="1"
              value={nonVegScoreThreshold}
              onChange={(e) => onNonVegScoreThresholdChange(parseFloat(e.target.value))}
              className="nonveg-slider w-full cursor-pointer"
            />
            <label className="flex items-center gap-2 text-xs text-zinc-400 cursor-pointer">
              <input
                id="ignore-veg-for-nonveg"
                type="checkbox"
                checked={ignoreVegForNonVeg}
                onChange={(e) => onIgnoreVegForNonVegChange(e.target.checked)}
                className="rounded border-white/20 bg-black/50 accent-rose-500"
              />
              <span>Ignore veg ratings when ranking non-veg options</span>
            </label>
          </div>
        </div>
      )}
    </div>
  );
}
