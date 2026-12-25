'use client';

import { useState, useCallback, useEffect, useRef } from 'react';
import { useSession, signIn } from 'next-auth/react';
import Link from 'next/link';
import AppNavbar from '@/components/app-navbar';
import MovieList from '@/components/movie-list';
import MovieSearch from '@/components/movie-search';
import FilterControls from '@/components/filter-controls';
import FriendList from '@/components/friend-list';
import ReviewSearchResults from '@/components/review-search-results';
import ActivityFeedPopup from '@/components/activity-feed-popup';
import ContributionPopup from '@/components/contribution-popup';
import { CalculateScoresButton } from '@/components/score-components';
import { useUser } from '@/context/user-context';
import { Sliders, Plus, X, LogIn, UserPlus } from 'lucide-react';

type Category = 'MOVIE' | 'SERIES' | 'DOCUMENTARY';
type FilterCategory = Category | 'ALL' | 'WATCHLIST' | 'YET_TO_RATE';

export default function Home() {
  const { status: sessionStatus } = useSession();
  const { currentUser } = useUser();
  const [refreshTimestamp, setRefreshTimestamp] = useState<number | null>(null);
  const [activeCategory, setActiveCategory] = useState<FilterCategory>('ALL');
  const [scoreThreshold, setScoreThreshold] = useState(0);
  const [searchTerm, setSearchTerm] = useState('');
  const [reviewSearchTerm, setReviewSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState<
    | 'aggregateScore'
    | 'currentUserRating'
    | 'title'
    | 'addedDate'
    | 'addedDateThenScore'
    | 'releaseYearThenScore'
    | 'mostFeedback'
  >('addedDateThenScore');

  const [showActivityPopup, setShowActivityPopup] = useState(false);
  const [showContributionPopup, setShowContributionPopup] = useState(false);
  const [showFriendWeights, setShowFriendWeights] = useState(false);
  const [showAddSearch, setShowAddSearch] = useState(false);

  const autoCalculationRef = useRef<{ hasRun: boolean; lastUserId: string | null }>({
    hasRun: false,
    lastUserId: null,
  });

  const isAuthenticated = sessionStatus === 'authenticated';
  const isLoading = sessionStatus === 'loading';

  const triggerDataRefresh = useCallback(() => {
    setRefreshTimestamp(Date.now());
  }, []);

  useEffect(() => {
    if (isAuthenticated && currentUser && !isLoading) {
      const shouldRunAutoCalculation =
        !autoCalculationRef.current.hasRun ||
        autoCalculationRef.current.lastUserId !== currentUser.id;

      if (shouldRunAutoCalculation) {
        const autoCalculate = async () => {
          try {
            const { calculateUserAggregateScores } = await import('@/app/actions');
            await calculateUserAggregateScores(currentUser.id);
            autoCalculationRef.current.hasRun = true;
            autoCalculationRef.current.lastUserId = currentUser.id;
            setRefreshTimestamp(Date.now());
          } catch (error) {
            console.error('Auto-calculation failed:', error);
          }
        };

        const timeoutId = setTimeout(autoCalculate, 100);
        return () => clearTimeout(timeoutId);
      }
    }
  }, [isAuthenticated, isLoading, currentUser]);

  if (isLoading) {
    return (
      <main className="min-h-screen bg-cinema-atmosphere flex items-center justify-center">
        <div className="text-center space-y-3">
          <div className="animate-spin rounded-full h-10 w-10 border-2 border-amber-400/20 border-t-amber-400 mx-auto" />
          <p className="text-sm text-zinc-400 tracking-wide">Loading Cinema...</p>
        </div>
      </main>
    );
  }

  return (
    <div className="min-h-screen bg-cinema-atmosphere">
      <AppNavbar
        onOpenActivity={() => setShowActivityPopup(true)}
        onOpenContributions={() => setShowContributionPopup(true)}
      />

      <main className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 pt-7 pb-16 space-y-6">
        {/* Editorial Hero Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5">
          <div>
            <p className="text-[11px] uppercase tracking-[0.22em] text-amber-400/90 font-semibold mb-1.5">
              Personal Cinema Guide
            </p>
            <h1 className="font-display text-4xl sm:text-5xl text-zinc-50 tracking-tight leading-[1.05]">
              What your circle <span className="italic text-amber-300">actually</span> loves.
            </h1>
            <p className="mt-2 text-sm sm:text-base text-zinc-400 max-w-2xl">
              Weighted rankings across movies, series, and documentaries — tuned to the friends
              whose taste matches yours.
            </p>
          </div>

          {/* Primary Action Bar */}
          {isAuthenticated ? (
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                onClick={() => {
                  setShowAddSearch((prev) => !prev);
                  if (!showAddSearch) setShowFriendWeights(false);
                }}
                className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold border transition-all cursor-pointer ${
                  showAddSearch
                    ? 'bg-white/[0.1] text-zinc-100 border-white/20'
                    : 'bg-amber-500 hover:bg-amber-400 text-zinc-950 border-amber-400 shadow-lg shadow-amber-500/20'
                }`}
              >
                {showAddSearch ? <X size={16} /> : <Plus size={16} />}
                <span>{showAddSearch ? 'Close Search' : 'Add Movie / Series'}</span>
              </button>

              <button
                onClick={() => {
                  setShowFriendWeights((prev) => !prev);
                  if (!showFriendWeights) setShowAddSearch(false);
                }}
                className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium border transition-all cursor-pointer ${
                  showFriendWeights
                    ? 'bg-amber-500/15 text-amber-300 border-amber-400/40'
                    : 'bg-white/[0.05] hover:bg-white/[0.09] text-zinc-200 border-white/[0.09]'
                }`}
              >
                <Sliders size={15} />
                <span>Friend Weights</span>
              </button>

              <CalculateScoresButton
                onCalculationComplete={triggerDataRefresh}
                compact={true}
              />
            </div>
          ) : (
            <div className="flex items-center gap-2.5 glass-panel px-4 py-3 rounded-2xl">
              <span className="text-xs sm:text-sm text-zinc-400 mr-1">Read-only preview</span>
              <button
                onClick={() => signIn()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold bg-amber-500 hover:bg-amber-400 text-zinc-950 transition-colors cursor-pointer"
              >
                <LogIn size={14} /> Sign In
              </button>
              <Link
                href="/register"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-medium bg-white/[0.07] hover:bg-white/[0.12] text-zinc-100 border border-white/[0.08] transition-colors"
              >
                <UserPlus size={14} /> Sign Up
              </Link>
            </div>
          )}
        </div>

        {/* Collapsible TMDB Add Search Panel */}
        {isAuthenticated && showAddSearch && (
          <div className="animate-fade-in-down">
            <MovieSearch onItemAdded={triggerDataRefresh} />
          </div>
        )}

        {/* Collapsible Friend Weights Drawer */}
        {isAuthenticated && showFriendWeights && (
          <FriendList
            onCalculationComplete={triggerDataRefresh}
            onClose={() => setShowFriendWeights(false)}
          />
        )}

        {/* Unified Filter & Discovery Bar */}
        <FilterControls
          activeCategory={activeCategory}
          onCategoryChange={setActiveCategory}
          scoreThreshold={scoreThreshold}
          onScoreThresholdChange={setScoreThreshold}
          searchTerm={searchTerm}
          onSearchChange={setSearchTerm}
          reviewSearchTerm={reviewSearchTerm}
          onReviewSearchChange={setReviewSearchTerm}
          sortBy={sortBy}
          onSortChange={setSortBy}
          readOnlyMode={!isAuthenticated}
          setShowActivityPopup={setShowActivityPopup}
        />

        {/* Review Search Results */}
        {reviewSearchTerm.trim() && (
          <div className="pt-2">
            <ReviewSearchResults searchTerm={reviewSearchTerm} />
          </div>
        )}

        {/* Full-Width Cinema Poster Grid */}
        <MovieList
          calculationTimestamp={refreshTimestamp}
          categoryFilter={activeCategory}
          scoreThreshold={scoreThreshold}
          searchTerm={searchTerm}
          sortBy={sortBy}
          readOnlyMode={!isAuthenticated}
        />
      </main>

      {/* Modals */}
      <ActivityFeedPopup
        isOpen={showActivityPopup}
        onClose={() => setShowActivityPopup(false)}
      />

      <ContributionPopup
        isOpen={showContributionPopup}
        onClose={() => setShowContributionPopup(false)}
      />
    </div>
  );
}
