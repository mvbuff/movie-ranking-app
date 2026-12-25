'use client';

import { useState } from 'react';
import Image from 'next/image';
import { useUser } from '@/context/user-context';
import type { Category } from './filter-controls';
import { useToast } from '@/context/toast-context';
import CustomRatingInput from './custom-rating';
import { getScore, getGradeFromScore, LetterGrade, Modifier } from '@/lib/rating-system';
import { X, Search, Plus, Film, Tv, FileText, Layers, Sparkles } from 'lucide-react';

interface TMDbSeason {
  season_number: number;
  name: string;
  air_date: string;
  episode_count: number;
  poster_path: string | null;
}

interface SearchResult {
  id: number;
  title?: string;
  name?: string;
  release_date?: string;
  first_air_date?: string;
  poster_path: string | null;
  media_type: 'movie' | 'tv' | 'person' | 'season';
  vote_average?: number;
  vote_count?: number;
  original_language?: string;
  season_number?: number;
  episode_count?: number;
  air_date?: string;
  parent_show_id?: number;
  parent_show_name?: string;
}

interface MovieSearchProps {
  onItemAdded: () => void;
}

export default function MovieSearch({ onItemAdded }: MovieSearchProps) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const { currentUser } = useUser();
  const { showToast } = useToast();

  const [itemToReview, setItemToReview] = useState<SearchResult | null>(null);
  const [reviewText, setReviewText] = useState('');
  const [showManualForm, setShowManualForm] = useState(false);
  const [selectedGrade, setSelectedGrade] = useState<LetterGrade | null>(null);
  const [selectedModifier, setSelectedModifier] = useState<Modifier | null>(null);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;

    setLoading(true);
    setResults([]);

    try {
      const response = await fetch(`/api/movies/search?query=${encodeURIComponent(query)}`);
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to fetch search results');
      }
      const data: SearchResult[] = await response.json();
      const validResults = data.filter((item) => item.media_type !== 'person' && item.poster_path);
      setResults(validResults);
      if (validResults.length === 0) {
        showToast('No relevant movies or series found.', 'info');
      }
    } catch (error: unknown) {
      if (error instanceof Error) {
        showToast(error.message, 'error');
      } else {
        showToast('An unknown error occurred.', 'error');
      }
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleShowSeasons = async (item: SearchResult) => {
    if (item.media_type !== 'tv') return;

    setLoading(true);

    try {
      const response = await fetch(
        `https://api.themoviedb.org/3/tv/${item.id}?api_key=${
          process.env.NEXT_PUBLIC_TMDB_API_KEY || 'bd2956b340db3fe2173a5423cc908c84'
        }`
      );
      if (!response.ok) {
        throw new Error('Failed to fetch season data');
      }

      const showData = await response.json();
      const showTitle = item.title || item.name || 'Unknown Show';

      const seasonResults: SearchResult[] = showData.seasons
        .filter((season: TMDbSeason) => season.season_number > 0)
        .map((season: TMDbSeason) => ({
          id: parseInt(`${item.id}${season.season_number.toString().padStart(2, '0')}`),
          title: `${showTitle} - ${season.name}`,
          name: `${showTitle} - ${season.name}`,
          release_date: season.air_date,
          first_air_date: season.air_date,
          poster_path: season.poster_path || item.poster_path,
          media_type: 'season' as const,
          vote_average: item.vote_average,
          vote_count: item.vote_count,
          original_language: item.original_language,
          season_number: season.season_number,
          episode_count: season.episode_count,
          air_date: season.air_date,
          parent_show_id: item.id,
          parent_show_name: showTitle,
        }));

      setResults(seasonResults);
      setItemToReview(null);
      setSelectedGrade(null);
      setSelectedModifier(null);

      showToast(`Found ${seasonResults.length} seasons for ${showTitle}`, 'success');
    } catch (error) {
      console.error('Failed to fetch seasons:', error);
      showToast('Failed to load seasons', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (category: Category) => {
    if (!itemToReview || !currentUser) {
      showToast('Something went wrong, please try again.', 'error');
      return;
    }

    const title = itemToReview.title || itemToReview.name;
    const releaseDate =
      itemToReview.release_date || itemToReview.first_air_date || itemToReview.air_date;
    const ratingScore = selectedGrade ? getScore(selectedGrade, selectedModifier) : 0;

    const isSeasonEntry = itemToReview.media_type === 'season';
    const tmdbId = isSeasonEntry
      ? `${itemToReview.parent_show_id}-s${itemToReview.season_number}`
      : String(itemToReview.id);

    try {
      let movieResponse;

      if (isSeasonEntry) {
        movieResponse = await fetch('/api/tv-seasons', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            parentTmdbId: String(itemToReview.parent_show_id),
            seasonNumber: itemToReview.season_number,
            userId: currentUser.id,
          }),
        });
      } else {
        movieResponse = await fetch('/api/movies', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            tmdbId: tmdbId,
            title: title,
            year: releaseDate ? parseInt(releaseDate.substring(0, 4), 10) : 0,
            posterUrl: itemToReview.poster_path
              ? `https://image.tmdb.org/t/p/w500${itemToReview.poster_path}`
              : null,
            category: category,
            tmdbRating: itemToReview.vote_average,
            tmdbVoteCount: itemToReview.vote_count,
            mediaType: itemToReview.media_type,
            userId: currentUser.id,
          }),
        });
      }

      const movieData = await movieResponse.json();
      if (!movieResponse.ok && movieResponse.status !== 409) {
        throw new Error(movieData.error || 'Failed to add item');
      }

      const movieId = isSeasonEntry ? movieData.season?.id || movieData.id : movieData.id;

      if (ratingScore > 0) {
        await fetch('/api/ratings', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            userId: currentUser.id,
            movieId: movieId,
            score: ratingScore,
          }),
        });
      }

      if (reviewText.trim()) {
        const reviewResponse = await fetch('/api/reviews', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            movieId: movieId,
            userId: currentUser.id,
            text: reviewText,
          }),
        });
        if (!reviewResponse.ok) {
          const reviewError = await reviewResponse.json();
          throw new Error(reviewError.error || 'Failed to submit review.');
        }
      }

      showToast(`'${title}' was added successfully!`, 'success');
      setItemToReview(null);
      setReviewText('');
      setSelectedGrade(null);
      setSelectedModifier(null);
      setResults([]);
      setQuery('');
      onItemAdded();
    } catch (error: unknown) {
      if (error instanceof Error) {
        showToast(error.message, 'error');
      } else {
        showToast('An unknown error occurred while adding the item.', 'error');
      }
      console.error(error);
    }
  };

  const handleManualAdd = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const title = formData.get('title') as string;
    const category = formData.get('category') as Category;
    const review = formData.get('review') as string;

    if (!title || !category) {
      showToast('Title and category are required for manual entries.', 'error');
      return;
    }

    try {
      const movieResponse = await fetch('/api/movies', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title,
          category,
          year: 0,
          userId: currentUser?.id,
        }),
      });

      const movieData = await movieResponse.json();
      if (!movieResponse.ok) {
        throw new Error(movieData.error || 'Failed to add item');
      }

      if (review.trim() && currentUser) {
        await fetch('/api/reviews', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            movieId: movieData.id,
            userId: currentUser.id,
            text: review,
          }),
        });
      }

      showToast(`'${title}' was added successfully!`, 'success');
      setShowManualForm(false);
      onItemAdded();
    } catch (error) {
      if (error instanceof Error) {
        showToast(error.message, 'error');
      } else {
        showToast('An unknown error occurred.', 'error');
      }
    }
  };

  return (
    <div className="glass-panel rounded-2xl p-4 sm:p-5 shadow-xl shadow-black/30 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
        <form onSubmit={handleSearch} className="flex-1 flex items-center gap-2">
          <div className="relative flex-1">
            <Search
              size={16}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-amber-400/80 pointer-events-none"
            />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search TMDB to add a new movie, series, or documentary..."
              className="w-full pl-10 pr-9 py-2.5 text-sm rounded-xl bg-black/45 border border-white/[0.1] placeholder:text-zinc-500 focus:outline-none focus:border-amber-400/60 focus:ring-2 focus:ring-amber-400/20 transition-all"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-zinc-500 hover:text-zinc-200 transition-colors cursor-pointer"
                title="Clear search"
              >
                <X size={15} />
              </button>
            )}
          </div>
          <button
            type="submit"
            disabled={loading || !query.trim()}
            className="px-5 py-2.5 rounded-xl text-sm font-semibold bg-amber-500 hover:bg-amber-400 text-zinc-950 transition-all shadow-lg shadow-amber-500/20 disabled:opacity-45 disabled:cursor-not-allowed shrink-0 cursor-pointer"
          >
            {loading ? 'Searching...' : 'Find'}
          </button>
        </form>

        <button
          type="button"
          onClick={() => setShowManualForm(!showManualForm)}
          className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-medium bg-white/[0.04] hover:bg-white/[0.09] text-zinc-300 border border-white/[0.08] transition-colors shrink-0 cursor-pointer"
        >
          <Plus size={15} />
          <span>{showManualForm ? 'Hide Manual Form' : 'Add Manually'}</span>
        </button>
      </div>

      {/* Manual Add Form */}
      {showManualForm && (
        <form
          onSubmit={handleManualAdd}
          className="p-4 sm:p-5 rounded-xl bg-black/40 border border-white/[0.08] space-y-4 animate-fade-in-down"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-zinc-100 flex items-center gap-2">
              <Sparkles size={15} className="text-amber-400" />
              Add Entry Manually
            </h3>
            <button
              type="button"
              onClick={() => setShowManualForm(false)}
              className="text-zinc-500 hover:text-zinc-200 cursor-pointer"
            >
              <X size={16} />
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="title" className="block text-xs font-medium text-zinc-400 mb-1">
                Title *
              </label>
              <input
                type="text"
                name="title"
                id="title"
                required
                placeholder="Enter title..."
                className="w-full px-3 py-2 text-sm rounded-xl bg-zinc-950/80 border border-white/[0.09] focus:outline-none focus:border-amber-400/60"
              />
            </div>
            <div>
              <label htmlFor="category" className="block text-xs font-medium text-zinc-400 mb-1">
                Category *
              </label>
              <select
                name="category"
                id="category"
                required
                className="w-full px-3 py-2 text-sm rounded-xl bg-zinc-950/80 border border-white/[0.09] focus:outline-none focus:border-amber-400/60"
              >
                <option value="MOVIE">Movie</option>
                <option value="SERIES">Series</option>
                <option value="DOCUMENTARY">Documentary</option>
              </select>
            </div>
          </div>
          <div>
            <label htmlFor="review" className="block text-xs font-medium text-zinc-400 mb-1">
              Quick Note / Review (Optional)
            </label>
            <textarea
              name="review"
              id="review"
              maxLength={100}
              rows={2}
              placeholder="Share a brief first impression..."
              className="w-full px-3 py-2 text-sm rounded-xl bg-zinc-950/80 border border-white/[0.09] focus:outline-none focus:border-amber-400/60 resize-none"
            />
          </div>
          <div className="flex justify-end">
            <button
              type="submit"
              className="px-5 py-2 rounded-xl text-sm font-semibold bg-emerald-500 hover:bg-emerald-400 text-zinc-950 transition-colors cursor-pointer"
            >
              Save Entry
            </button>
          </div>
        </form>
      )}

      {/* Search Results Grid */}
      {results.length > 0 && (
        <div className="pt-2 space-y-4 animate-fade-in-down">
          <div className="flex items-center justify-between">
            <p className="text-xs uppercase tracking-[0.14em] text-zinc-400 font-semibold">
              TMDB Results ({results.length})
            </p>
            <button
              onClick={() => {
                setResults([]);
                setQuery('');
                setItemToReview(null);
                setReviewText('');
                setSelectedGrade(null);
                setSelectedModifier(null);
              }}
              className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-medium bg-white/[0.06] hover:bg-white/[0.12] text-zinc-300 transition-colors cursor-pointer"
            >
              <X size={13} />
              Close Results
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
            {results.map((item) => {
              const title = item.title || item.name;
              const year = item.release_date || item.first_air_date || item.air_date;
              const isSeasonEntry = item.media_type === 'season';
              const isReviewing = itemToReview?.id === item.id;

              return (
                <div
                  key={item.id}
                  className={`glass-card rounded-2xl overflow-hidden flex flex-col transition-all ${
                    isReviewing
                      ? 'ring-2 ring-amber-400/70 col-span-2 sm:col-span-2 md:col-span-2'
                      : 'hover:border-white/[0.18]'
                  }`}
                >
                  <div className="relative aspect-[2/3] max-h-64 w-full bg-zinc-900">
                    <Image
                      src={`https://image.tmdb.org/t/p/w500${item.poster_path}`}
                      alt={title ?? 'Movie Poster'}
                      fill
                      sizes="(max-width: 640px) 50vw, (max-width: 1024px) 25vw, 18vw"
                      className="object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#12121a] via-transparent to-transparent" />
                    {isSeasonEntry && (
                      <div className="absolute top-2.5 left-2.5 bg-emerald-500/90 text-zinc-950 text-[11px] font-mono-num font-bold px-2 py-0.5 rounded-full">
                        S{item.season_number}
                      </div>
                    )}
                    <div className="absolute bottom-2.5 left-2.5 right-2.5">
                      <h3 className="font-bold text-sm text-zinc-50 line-clamp-2 leading-snug" title={title}>
                        {title}
                      </h3>
                      <p className="text-xs text-zinc-400 font-mono-num mt-0.5">
                        {year?.substring(0, 4) || '—'}
                        {isSeasonEntry && item.episode_count && (
                          <span className="ml-1.5">• {item.episode_count} eps</span>
                        )}
                      </p>
                    </div>
                  </div>

                  <div className="p-3 mt-auto">
                    {isReviewing ? (
                      <div className="space-y-3">
                        <div>
                          <textarea
                            value={reviewText}
                            onChange={(e) => setReviewText(e.target.value)}
                            placeholder="Add a note (optional)..."
                            maxLength={200}
                            rows={2}
                            className="w-full p-2.5 rounded-xl bg-black/50 border border-white/[0.09] text-xs focus:outline-none focus:border-amber-400/50 resize-none"
                          />
                          <div className="text-right text-[10px] font-mono-num text-zinc-500">
                            {reviewText.length}/200
                          </div>
                        </div>

                        <CustomRatingInput
                          onRatingSubmit={(score) => {
                            const { grade, modifier } = getGradeFromScore(score);
                            setSelectedGrade(grade);
                            setSelectedModifier(modifier);
                          }}
                          disabled={false}
                          initialScore={
                            selectedGrade ? getScore(selectedGrade, selectedModifier) : 0
                          }
                        />

                        <div className="grid grid-cols-1 gap-1.5 pt-1">
                          {isSeasonEntry ? (
                            <button
                              onClick={() => handleSubmit('SERIES')}
                              className="w-full py-2 px-3 rounded-xl text-xs font-semibold bg-amber-500 hover:bg-amber-400 text-zinc-950 transition-colors cursor-pointer"
                            >
                              Add Season {item.season_number}
                            </button>
                          ) : (
                            <>
                              <button
                                onClick={() => handleSubmit('MOVIE')}
                                className="w-full inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs font-semibold bg-amber-500 hover:bg-amber-400 text-zinc-950 transition-colors cursor-pointer"
                              >
                                <Film size={13} /> Add as Movie
                              </button>
                              <button
                                onClick={() => handleSubmit('SERIES')}
                                className="w-full inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs font-semibold bg-purple-500/20 hover:bg-purple-500/30 text-purple-200 border border-purple-400/30 transition-colors cursor-pointer"
                              >
                                <Tv size={13} /> Add as Series
                              </button>
                              <button
                                onClick={() => handleSubmit('DOCUMENTARY')}
                                className="w-full inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs font-semibold bg-white/[0.06] hover:bg-white/[0.12] text-zinc-200 border border-white/[0.08] transition-colors cursor-pointer"
                              >
                                <FileText size={13} /> Add as Documentary
                              </button>
                              {item.media_type === 'tv' && (
                                <button
                                  onClick={() => handleShowSeasons(item)}
                                  className="w-full inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs font-semibold bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-200 border border-emerald-400/30 transition-colors cursor-pointer"
                                >
                                  <Layers size={13} /> Pick Individual Seasons
                                </button>
                              )}
                            </>
                          )}
                          <button
                            onClick={() => {
                              setItemToReview(null);
                              setReviewText('');
                              setSelectedGrade(null);
                              setSelectedModifier(null);
                            }}
                            className="w-full py-1.5 text-xs text-zinc-400 hover:text-zinc-200 transition-colors cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    ) : (
                      <button
                        onClick={() => {
                          setItemToReview(item);
                          setSelectedGrade(null);
                          setSelectedModifier(null);
                        }}
                        className="w-full inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs font-semibold bg-white/[0.07] hover:bg-amber-500 hover:text-zinc-950 text-zinc-100 border border-white/[0.08] hover:border-amber-400 transition-all cursor-pointer"
                      >
                        <Plus size={14} /> Add to Library
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
