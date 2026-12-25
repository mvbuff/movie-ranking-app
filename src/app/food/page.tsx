'use client';

import { useState, useCallback } from 'react';
import { useSession, signIn } from 'next-auth/react';
import Link from 'next/link';
import AppNavbar from '@/components/app-navbar';
import RestaurantList from '@/components/restaurant-list';
import RestaurantSearch from '@/components/restaurant-search';
import GooglePlacesRestaurantSearch from '@/components/google-places-restaurant-search';
import RestaurantFriendList from '@/components/restaurant-friend-list';
import RestaurantFilterControls, {
  DietaryFilter,
  RestaurantSortKey,
} from '@/components/restaurant-filter-controls';
import { RestaurantCalculateScoresButton } from '@/components/restaurant-score-components';
import ActivityFeedPopup from '@/components/activity-feed-popup';
import ContributionPopup from '@/components/contribution-popup';
import { Plus, Sliders, X, Search, PenLine, LogIn, UserPlus } from 'lucide-react';

export default function FoodPage() {
  const { status: sessionStatus } = useSession();
  const [refreshTimestamp, setRefreshTimestamp] = useState<number | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [cuisineFilter, setCuisineFilter] = useState('');
  const [locationFilter, setLocationFilter] = useState('');
  const [dietaryFilter, setDietaryFilter] = useState<DietaryFilter>('ALL');
  const [sortBy, setSortBy] = useState<RestaurantSortKey>('addedDate');
  const [vegScoreThreshold, setVegScoreThreshold] = useState(3);
  const [nonVegScoreThreshold, setNonVegScoreThreshold] = useState(3);
  const [ignoreNonVegForVeg, setIgnoreNonVegForVeg] = useState(false);
  const [ignoreVegForNonVeg, setIgnoreVegForNonVeg] = useState(false);
  const [showActivityPopup, setShowActivityPopup] = useState(false);
  const [showContributionPopup, setShowContributionPopup] = useState(false);
  const [showAddPanel, setShowAddPanel] = useState(false);
  const [showFriendWeights, setShowFriendWeights] = useState(false);
  const [activeTab, setActiveTab] = useState<'google-places' | 'manual'>('google-places');

  const isAuthenticated = sessionStatus === 'authenticated';
  const isLoading = sessionStatus === 'loading';

  const triggerDataRefresh = useCallback(() => {
    setRefreshTimestamp(Date.now());
  }, []);

  if (isLoading) {
    return (
      <main className="min-h-screen bg-dining-atmosphere flex items-center justify-center">
        <div className="text-center space-y-3">
          <div className="animate-spin rounded-full h-10 w-10 border-2 border-emerald-400/20 border-t-emerald-400 mx-auto" />
          <p className="text-sm text-zinc-400 tracking-wide">Loading Dining Guide...</p>
        </div>
      </main>
    );
  }

  return (
    <div className="min-h-screen bg-dining-atmosphere">
      <AppNavbar
        onOpenActivity={() => setShowActivityPopup(true)}
        onOpenContributions={() => setShowContributionPopup(true)}
      />

      <main className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 pt-7 pb-16 space-y-6">
        {/* Editorial Hero Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5">
          <div>
            <p className="text-[11px] uppercase tracking-[0.22em] text-emerald-400/90 font-semibold mb-1.5">
              Friends Culinary Guide
            </p>
            <h1 className="font-display text-4xl sm:text-5xl text-zinc-50 tracking-tight leading-[1.05]">
              Tables worth <span className="italic text-emerald-300">booking</span> tonight.
            </h1>
            <p className="mt-2 text-sm sm:text-base text-zinc-400 max-w-2xl">
              Separate Veg and Non-Veg peer scores, trusted friend weights, and instant Google Maps
              jumps.
            </p>
          </div>

          {isAuthenticated ? (
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                onClick={() => {
                  setShowAddPanel((prev) => !prev);
                  if (!showAddPanel) setShowFriendWeights(false);
                }}
                className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold border transition-all cursor-pointer ${
                  showAddPanel
                    ? 'bg-white/[0.1] text-zinc-100 border-white/20'
                    : 'bg-emerald-500 hover:bg-emerald-400 text-zinc-950 border-emerald-400 shadow-lg shadow-emerald-500/20'
                }`}
              >
                {showAddPanel ? <X size={16} /> : <Plus size={16} />}
                <span>{showAddPanel ? 'Close Add Panel' : 'Add Restaurant'}</span>
              </button>

              <button
                onClick={() => {
                  setShowFriendWeights((prev) => !prev);
                  if (!showFriendWeights) setShowAddPanel(false);
                }}
                className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium border transition-all cursor-pointer ${
                  showFriendWeights
                    ? 'bg-emerald-500/15 text-emerald-300 border-emerald-400/40'
                    : 'bg-white/[0.05] hover:bg-white/[0.09] text-zinc-200 border-white/[0.09]'
                }`}
              >
                <Sliders size={15} />
                <span>Dining Weights</span>
              </button>

              <RestaurantCalculateScoresButton
                onCalculationComplete={triggerDataRefresh}
                compact={true}
              />
            </div>
          ) : (
            <div className="flex items-center gap-2.5 glass-panel px-4 py-3 rounded-2xl">
              <span className="text-xs sm:text-sm text-zinc-400 mr-1">Read-only preview</span>
              <button
                onClick={() => signIn()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold bg-emerald-500 hover:bg-emerald-400 text-zinc-950 transition-colors cursor-pointer"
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

        {/* Collapsible Add Restaurant Panel */}
        {isAuthenticated && showAddPanel && (
          <div className="glass-panel rounded-2xl overflow-hidden shadow-2xl shadow-black/40 animate-fade-in-down">
            <div className="flex items-center gap-2 px-5 pt-4 border-b border-white/[0.07]">
              <button
                onClick={() => setActiveTab('google-places')}
                className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold border-b-2 transition-colors cursor-pointer ${
                  activeTab === 'google-places'
                    ? 'border-emerald-400 text-emerald-300'
                    : 'border-transparent text-zinc-400 hover:text-zinc-200'
                }`}
              >
                <Search size={15} /> Search Google Places
              </button>
              <button
                onClick={() => setActiveTab('manual')}
                className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold border-b-2 transition-colors cursor-pointer ${
                  activeTab === 'manual'
                    ? 'border-emerald-400 text-emerald-300'
                    : 'border-transparent text-zinc-400 hover:text-zinc-200'
                }`}
              >
                <PenLine size={15} /> Add Manually
              </button>
            </div>

            <div className="p-5">
              {activeTab === 'google-places' ? (
                <GooglePlacesRestaurantSearch onRestaurantAdded={triggerDataRefresh} />
              ) : (
                <RestaurantSearch onItemAdded={triggerDataRefresh} />
              )}
            </div>
          </div>
        )}

        {/* Collapsible Dining Friend Weights */}
        {isAuthenticated && showFriendWeights && (
          <RestaurantFriendList
            onCalculationComplete={triggerDataRefresh}
            onClose={() => setShowFriendWeights(false)}
          />
        )}

        {/* Filter Bar */}
        <RestaurantFilterControls
          searchTerm={searchTerm}
          onSearchChange={setSearchTerm}
          cuisineFilter={cuisineFilter}
          onCuisineFilterChange={setCuisineFilter}
          locationFilter={locationFilter}
          onLocationFilterChange={setLocationFilter}
          dietaryFilter={dietaryFilter}
          onDietaryFilterChange={setDietaryFilter}
          sortBy={sortBy}
          onSortChange={setSortBy}
          vegScoreThreshold={vegScoreThreshold}
          onVegScoreThresholdChange={setVegScoreThreshold}
          nonVegScoreThreshold={nonVegScoreThreshold}
          onNonVegScoreThresholdChange={setNonVegScoreThreshold}
          ignoreNonVegForVeg={ignoreNonVegForVeg}
          onIgnoreNonVegForVegChange={setIgnoreNonVegForVeg}
          ignoreVegForNonVeg={ignoreVegForNonVeg}
          onIgnoreVegForNonVegChange={setIgnoreVegForNonVeg}
          readOnlyMode={!isAuthenticated}
        />

        {/* Full-Width Restaurant Grid */}
        <RestaurantList
          searchTerm={searchTerm}
          cuisineFilter={cuisineFilter}
          locationFilter={locationFilter}
          dietaryFilter={dietaryFilter}
          sortBy={sortBy}
          vegScoreThreshold={vegScoreThreshold}
          nonVegScoreThreshold={nonVegScoreThreshold}
          ignoreNonVegForVeg={ignoreNonVegForVeg}
          ignoreVegForNonVeg={ignoreVegForNonVeg}
          readOnlyMode={!isAuthenticated}
          refreshTimestamp={refreshTimestamp}
          calculationTimestamp={refreshTimestamp}
        />
      </main>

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
