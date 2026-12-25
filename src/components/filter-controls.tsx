'use client';

import { SLIDER_RATING_SCALE } from '@/lib/rating-system';
import {
  X,
  Search,
  MessageSquareText,
  ArrowUpDown,
  SlidersHorizontal,
  Bookmark,
  Sparkles,
} from 'lucide-react';

export type Category = 'MOVIE' | 'SERIES' | 'DOCUMENTARY';
type FilterCategory = Category | 'ALL' | 'WATCHLIST' | 'YET_TO_RATE';
export type SortKey =
  | 'aggregateScore'
  | 'currentUserRating'
  | 'title'
  | 'addedDate'
  | 'addedDateThenScore'
  | 'releaseYearThenScore'
  | 'mostFeedback';

interface FilterControlsProps {
  activeCategory: FilterCategory;
  onCategoryChange: (category: FilterCategory) => void;
  scoreThreshold: number;
  onScoreThresholdChange: (threshold: number) => void;
  searchTerm: string;
  onSearchChange: (term: string) => void;
  reviewSearchTerm: string;
  onReviewSearchChange: (term: string) => void;
  sortBy: SortKey;
  onSortChange: (key: SortKey) => void;
  readOnlyMode?: boolean;
  setShowActivityPopup?: (show: boolean) => void;
}

const categories: { id: FilterCategory; name: string }[] = [
  { id: 'ALL', name: 'All' },
  { id: 'MOVIE', name: 'Movies' },
  { id: 'SERIES', name: 'Series' },
  { id: 'DOCUMENTARY', name: 'Docs' },
  { id: 'WATCHLIST', name: 'Watchlist' },
  { id: 'YET_TO_RATE', name: 'Yet to Rate' },
];

export default function FilterControls({
  activeCategory,
  onCategoryChange,
  scoreThreshold,
  onScoreThresholdChange,
  searchTerm,
  onSearchChange,
  reviewSearchTerm,
  onReviewSearchChange,
  sortBy,
  onSortChange,
  readOnlyMode = false,
}: FilterControlsProps) {
  const availableCategories = readOnlyMode
    ? categories.filter((cat) => cat.id !== 'WATCHLIST' && cat.id !== 'YET_TO_RATE')
    : categories;

  const thresholdDisplay =
    scoreThreshold === 0
      ? 'Any'
      : SLIDER_RATING_SCALE.find((s) => s.score === scoreThreshold)?.display || 'Any';

  return (
    <div className="glass-panel rounded-2xl p-4 sm:p-5 space-y-4 shadow-xl shadow-black/30">
      {/* Top Row: Category Pills + Min Score Slider */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div className="flex items-center gap-1.5 flex-wrap">
          {availableCategories.map(({ id, name }) => {
            const isActive = activeCategory === id;
            const activeStyle =
              id === 'YET_TO_RATE'
                ? 'bg-orange-500/20 text-orange-200 border-orange-400/45 shadow-[0_0_16px_-4px_rgba(249,115,22,0.5)]'
                : id === 'WATCHLIST'
                ? 'bg-sky-500/20 text-sky-200 border-sky-400/45 shadow-[0_0_16px_-4px_rgba(56,189,248,0.5)]'
                : 'bg-amber-400 text-zinc-950 border-amber-300 shadow-[0_0_20px_-4px_rgba(251,191,36,0.55)]';

            return (
              <button
                key={id}
                onClick={() => onCategoryChange(id)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs sm:text-sm font-semibold rounded-full border transition-all duration-150 cursor-pointer ${
                  isActive
                    ? activeStyle
                    : 'bg-white/[0.03] text-zinc-400 border-white/[0.07] hover:text-zinc-100 hover:bg-white/[0.07] hover:border-white/[0.14]'
                }`}
              >
                {id === 'WATCHLIST' && <Bookmark size={13} />}
                {id === 'YET_TO_RATE' && <Sparkles size={13} />}
                <span>{name}</span>
              </button>
            );
          })}
        </div>

        {/* Min Friend Score Threshold */}
        <div className="flex items-center gap-3 sm:min-w-[280px] bg-black/30 px-3.5 py-2 rounded-xl border border-white/[0.06]">
          <div className="flex items-center gap-1.5 text-xs text-zinc-400 whitespace-nowrap">
            <SlidersHorizontal size={13} className="text-amber-400" />
            <span>Min {readOnlyMode ? 'Score' : 'Friend'}:</span>
            <span className="font-mono-num font-bold text-amber-300 min-w-[34px]">
              {thresholdDisplay}
            </span>
          </div>
          <input
            id="score-threshold"
            type="range"
            min="0"
            max="10"
            step="1"
            value={scoreThreshold}
            onChange={(e) => {
              const val = parseFloat(e.target.value);
              onScoreThresholdChange(val < 3 ? 0 : val);
            }}
            className="cinema-slider flex-1 cursor-pointer"
          />
          {scoreThreshold > 0 && (
            <button
              onClick={() => onScoreThresholdChange(0)}
              className="text-zinc-500 hover:text-zinc-200 transition-colors cursor-pointer"
              title="Reset minimum score"
            >
              <X size={14} />
            </button>
          )}
        </div>
      </div>

      {/* Bottom Row: Search Titles, Search Reviews, Sort By */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 pt-3 border-t border-white/[0.06]">
        {/* Search Titles */}
        <div className="relative">
          <Search
            size={15}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500 pointer-events-none"
          />
          <input
            id="search-movies"
            type="text"
            value={searchTerm}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Filter collection by title..."
            className="w-full pl-10 pr-9 py-2.5 text-sm rounded-xl bg-black/40 border border-white/[0.08] placeholder:text-zinc-500 focus:outline-none focus:border-amber-400/50 focus:ring-2 focus:ring-amber-400/15 transition-all"
          />
          {searchTerm && (
            <button
              onClick={() => onSearchChange('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-zinc-500 hover:text-zinc-200 transition-colors cursor-pointer"
              title="Clear search"
            >
              <X size={15} />
            </button>
          )}
        </div>

        {/* Search Reviews */}
        <div className="relative">
          <MessageSquareText
            size={15}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500 pointer-events-none"
          />
          <input
            id="search-reviews"
            type="text"
            value={reviewSearchTerm}
            onChange={(e) => onReviewSearchChange(e.target.value)}
            placeholder="Search inside friend reviews..."
            className="w-full pl-10 pr-9 py-2.5 text-sm rounded-xl bg-black/40 border border-white/[0.08] placeholder:text-zinc-500 focus:outline-none focus:border-emerald-400/50 focus:ring-2 focus:ring-emerald-400/15 transition-all"
          />
          {reviewSearchTerm && (
            <button
              onClick={() => onReviewSearchChange('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-zinc-500 hover:text-zinc-200 transition-colors cursor-pointer"
              title="Clear review search"
            >
              <X size={15} />
            </button>
          )}
        </div>

        {/* Sort By */}
        <div className="relative sm:col-span-2 lg:col-span-1">
          <ArrowUpDown
            size={15}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500 pointer-events-none"
          />
          <select
            id="sort-by"
            value={sortBy}
            onChange={(e) => onSortChange(e.target.value as SortKey)}
            className="w-full pl-10 pr-4 py-2.5 text-sm rounded-xl bg-black/40 border border-white/[0.08] text-zinc-100 focus:outline-none focus:border-amber-400/50 focus:ring-2 focus:ring-amber-400/15 transition-all cursor-pointer"
          >
            <option value="addedDateThenScore">Sort: Recently Added & Score</option>
            <option value="aggregateScore">
              Sort: {readOnlyMode ? 'Community Score' : 'Friend Score'}
            </option>
            <option value="currentUserRating">Sort: Your Rating</option>
            <option value="releaseYearThenScore">Sort: Release Year & Score</option>
            <option value="mostFeedback">Sort: Most Feedback</option>
            <option value="addedDate">Sort: Added Date</option>
            <option value="title">Sort: Alphabetical (A-Z)</option>
          </select>
        </div>
      </div>
    </div>
  );
}
