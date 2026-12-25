'use client';

import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useUser } from '@/context/user-context';
import CustomRatingInput from './custom-rating';
import Image from 'next/image';
import { Scorecard } from './score-components';
import {
  Info,
  Star,
  MessageSquare,
  Bookmark,
  Share2,
  Trash2,
  Film,
  Sparkles,
  AlertTriangle,
} from 'lucide-react';
import ReviewsModal from './reviews-modal';
import AddReviewModal from './add-review-modal';
import { getRatingDisplay } from '@/lib/rating-system';
import { useToast } from '@/context/toast-context';
import MovieTitleLink from './movie-title-link';

export type Category = 'MOVIE' | 'SERIES' | 'DOCUMENTARY';
type FilterCategory = Category | 'ALL' | 'WATCHLIST' | 'YET_TO_RATE';
type SortKey =
  | 'aggregateScore'
  | 'currentUserRating'
  | 'title'
  | 'addedDate'
  | 'addedDateThenScore'
  | 'releaseYearThenScore'
  | 'mostFeedback';

interface Movie {
  id: string;
  title: string;
  year: number;
  posterUrl: string | null;
  tmdbId: string;
  tmdbUrl: string | null;
  tmdbRating: number | null;
  tmdbVoteCount: number | null;
  category: Category;
  mediaType: string;
  createdAt: string;
  ratingsCount: number;
  reviewsCount: number;
}
interface Rating {
  movieId: string;
  score: number;
}
interface AggregateScore {
  movieId: string;
  score: number;
}

interface MovieWithRatingsAndScores extends Movie {
  currentUserRating: number;
  aggregateScore: number | null;
  isInWatchlist: boolean;
  currentUserReview: string | null;
  seasonNumber?: number | null;
  episodeCount?: number | null;
  parentShowId?: string | null;
}

interface MovieListProps {
  calculationTimestamp: number | null;
  categoryFilter: FilterCategory;
  scoreThreshold: number;
  searchTerm: string;
  sortBy: SortKey;
  readOnlyMode?: boolean;
}

export default function MovieList({
  calculationTimestamp,
  categoryFilter,
  scoreThreshold,
  searchTerm,
  sortBy,
  readOnlyMode = false,
}: MovieListProps) {
  const { currentUser, isAdmin } = useUser();
  const { showToast } = useToast();
  const [movies, setMovies] = useState<MovieWithRatingsAndScores[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeReviews, setActiveReviews] = useState<{
    movieId: string;
    movieTitle: string;
  } | null>(null);
  const [addReviewModal, setAddReviewModal] = useState<{
    movieId: string;
    movieTitle: string;
  } | null>(null);
  const [togglingWatchlist, setTogglingWatchlist] = useState<string | null>(null);
  const [deletingMovie, setDeletingMovie] = useState<string | null>(null);
  const [deleteConfirmation, setDeleteConfirmation] = useState<{
    movieId: string;
    movieTitle: string;
    movieYear: number;
  } | null>(null);

  const lastFetchParams = useRef<{
    userId: string | null;
    timestamp: number | null;
  }>({ userId: null, timestamp: null });

  const fetchMovieData = useCallback(async () => {
    const shouldFetch =
      lastFetchParams.current.userId !== currentUser?.id ||
      (calculationTimestamp && lastFetchParams.current.timestamp !== calculationTimestamp);

    if (!shouldFetch && movies.length > 0) {
      return;
    }

    setLoading(true);
    try {
      const cacheBuster = calculationTimestamp
        ? `?t=${calculationTimestamp}`
        : `?t=${Date.now()}`;

      if (readOnlyMode || !currentUser) {
        const [moviesRes, publicScoresRes] = await Promise.all([
          fetch(`/api/movies${cacheBuster}`, { cache: 'no-store' }),
          fetch(`/api/public-aggregate-scores${cacheBuster}`, { cache: 'no-store' }),
        ]);
        if (!moviesRes.ok || !publicScoresRes.ok) throw new Error('Failed to fetch data');

        const allMovies: Movie[] = await moviesRes.json();
        const publicScores: { movieId: string; score: number; userCount: number }[] =
          await publicScoresRes.json();

        const scoresMap = new Map(publicScores.map((s) => [s.movieId, s.score]));

        const moviesWithData = allMovies.map((movie) => ({
          ...movie,
          currentUserRating: 0,
          aggregateScore: scoresMap.get(movie.id) ?? null,
          isInWatchlist: false,
          currentUserReview: null,
        }));

        setMovies(moviesWithData);
        lastFetchParams.current = {
          userId: null,
          timestamp: calculationTimestamp,
        };
      } else {
        const [moviesRes, ratingsRes, scoresRes, watchlistRes, reviewsRes] = await Promise.all([
          fetch(`/api/movies${cacheBuster}`, { cache: 'no-store' }),
          fetch(`/api/ratings?userId=${currentUser.id}&t=${Date.now()}`, { cache: 'no-store' }),
          fetch(`/api/aggregate-scores?userId=${currentUser.id}&t=${Date.now()}`, {
            cache: 'no-store',
          }),
          fetch(`/api/watchlist?userId=${currentUser.id}&t=${Date.now()}`, { cache: 'no-store' }),
          fetch(`/api/reviews?userId=${currentUser.id}&t=${Date.now()}`, { cache: 'no-store' }),
        ]);
        if (
          !moviesRes.ok ||
          !ratingsRes.ok ||
          !scoresRes.ok ||
          !watchlistRes.ok ||
          !reviewsRes.ok
        ) {
          throw new Error('Failed to fetch data');
        }

        const allMovies: Movie[] = await moviesRes.json();
        const userRatings: Rating[] = await ratingsRes.json();
        const aggregateScores: AggregateScore[] = await scoresRes.json();
        const watchlistItems: { movieId: string }[] = await watchlistRes.json();
        const userReviews: { movieId: string; text: string }[] = await reviewsRes.json();

        const ratingsMap = new Map(userRatings.map((r) => [r.movieId, r.score]));
        const scoresMap = new Map(aggregateScores.map((s) => [s.movieId, s.score]));
        const watchlistSet = new Set(watchlistItems.map((w) => w.movieId));
        const reviewsMap = new Map(userReviews.map((r) => [r.movieId, r.text]));

        const moviesWithData = allMovies.map((movie) => ({
          ...movie,
          currentUserRating: ratingsMap.get(movie.id) || 0,
          aggregateScore: scoresMap.get(movie.id) ?? null,
          isInWatchlist: watchlistSet.has(movie.id),
          currentUserReview: reviewsMap.get(movie.id) || null,
        }));

        setMovies(moviesWithData);
        lastFetchParams.current = {
          userId: currentUser.id,
          timestamp: calculationTimestamp,
        };
      }
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentUser?.id, readOnlyMode, calculationTimestamp]);

  useEffect(() => {
    fetchMovieData();
  }, [fetchMovieData]);

  const handleRatingSubmit = async (movieId: string, score: number) => {
    if (!currentUser) return;

    try {
      if (score === 0) {
        await fetch('/api/ratings', {
          method: 'DELETE',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ userId: currentUser.id, movieId }),
        });
      } else {
        await fetch('/api/ratings', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            userId: currentUser.id,
            movieId,
            score,
          }),
        });
      }

      setMovies((prev) =>
        prev.map((m) => (m.id === movieId ? { ...m, currentUserRating: score } : m))
      );
    } catch (error) {
      console.error('Failed to submit rating:', error);
      fetchMovieData();
    }
  };

  const handleWatchlistToggle = async (movieId: string, isCurrentlyInWatchlist: boolean) => {
    if (!currentUser) return;

    setTogglingWatchlist(movieId);
    try {
      const method = isCurrentlyInWatchlist ? 'DELETE' : 'POST';
      const response = await fetch('/api/watchlist', {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: currentUser.id,
          movieId,
        }),
      });

      if (response.ok) {
        setMovies((prev) =>
          prev.map((m) =>
            m.id === movieId ? { ...m, isInWatchlist: !isCurrentlyInWatchlist } : m
          )
        );
      } else {
        console.error('Failed to toggle watchlist');
      }
    } catch (error) {
      console.error('Failed to toggle watchlist:', error);
    } finally {
      setTogglingWatchlist(null);
    }
  };

  const shareToWhatsApp = async (movie: MovieWithRatingsAndScores) => {
    const getCategoryPrefix = (category: Category) => {
      switch (category) {
        case 'MOVIE':
          return 'Mreco';
        case 'SERIES':
          return 'Sreco';
        case 'DOCUMENTARY':
          return 'Dreco';
        default:
          return 'Mreco';
      }
    };

    const categoryPrefix = getCategoryPrefix(movie.category);
    const letterRating =
      movie.currentUserRating > 0 ? getRatingDisplay(movie.currentUserRating) : 'NR';

    let message = `${categoryPrefix}: ${movie.title} (${movie.year}) .... ${letterRating}`;

    if (!readOnlyMode && currentUser && movie.currentUserReview) {
      message += `.... ${movie.currentUserReview.trim()}`;
    }

    message += `\n\n--shared via https://peer-movie-rating-app.vercel.app`;

    const getPreview = (text: string) => {
      const lines = text.split('\n').filter((line) => line.trim() !== '');
      const lastTwoLines = lines.slice(-2).join('\n');
      return lastTwoLines.length > 80 ? lastTwoLines.substring(0, 80) + '...' : lastTwoLines;
    };

    const ensurePlainText = (text: string) => {
      try {
        let decodedText = text;
        if (text.includes('%20') || text.includes('%3A') || text.includes('%0A')) {
          decodedText = decodeURIComponent(text);
        }
        return decodedText
          .replace(/%20/g, ' ')
          .replace(/%3A/g, ':')
          .replace(/%0A/g, '\n')
          .replace(/%2F/g, '/')
          .replace(/%2E/g, '.')
          .replace(/%2D/g, '-');
      } catch {
        return text;
      }
    };

    const plainMessage = ensurePlainText(message);

    try {
      if (/iPad|iPhone|iPod/.test(navigator.userAgent)) {
        await navigator.clipboard.writeText('');
        await new Promise((resolve) => setTimeout(resolve, 10));
        await navigator.clipboard.writeText(plainMessage);
        await new Promise((resolve) => setTimeout(resolve, 10));
      }

      await navigator.clipboard.writeText(plainMessage);
      const preview = getPreview(plainMessage);
      const hasReview = !readOnlyMode && currentUser && movie.currentUserReview;
      showToast(`${hasReview ? 'Copied with review!' : 'Copied to clipboard!'}\n\n${preview}`);
    } catch {
      try {
        const textArea = document.createElement('textarea');
        textArea.value = plainMessage;
        textArea.style.position = 'fixed';
        textArea.style.opacity = '0';
        document.body.appendChild(textArea);
        textArea.focus();
        textArea.select();
        const successful = document.execCommand('copy');
        document.body.removeChild(textArea);

        if (successful) {
          const preview = getPreview(plainMessage);
          const hasReview = !readOnlyMode && currentUser && movie.currentUserReview;
          showToast(`${hasReview ? 'Copied with review!' : 'Copied to clipboard!'}\n\n${preview}`);
        } else if (confirm('Copy failed. Would you like to see the text to copy manually?')) {
          prompt('Copy this text:', plainMessage);
        } else {
          showToast('Failed to copy to clipboard', 'error');
        }
      } catch {
        showToast('Failed to copy to clipboard', 'error');
      }
    }
  };

  const handleMovieDelete = async (movieId: string, movieTitle: string) => {
    if (!isAdmin) {
      showToast('Admin access required', 'error');
      return;
    }

    setDeletingMovie(movieId);
    try {
      const response = await fetch('/api/movies', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ movieId }),
      });

      const result = await response.json();

      if (response.ok) {
        showToast(`Successfully deleted "${movieTitle}"`, 'success');
        setMovies((prev) => prev.filter((m) => m.id !== movieId));
        setDeleteConfirmation(null);
      } else {
        showToast(`Failed to delete movie: ${result.error}`, 'error');
      }
    } catch (error) {
      console.error('Failed to delete movie:', error);
      showToast('Failed to delete movie', 'error');
    } finally {
      setDeletingMovie(null);
    }
  };

  const filteredAndSortedMovies = useMemo(() => {
    return movies
      .filter((movie) => {
        if (categoryFilter === 'WATCHLIST') {
          const searchMatch =
            searchTerm === '' || movie.title.toLowerCase().includes(searchTerm.toLowerCase());
          return movie.isInWatchlist && searchMatch;
        }

        if (categoryFilter === 'YET_TO_RATE') {
          const searchMatch =
            searchTerm === '' || movie.title.toLowerCase().includes(searchTerm.toLowerCase());
          return movie.currentUserRating === 0 && searchMatch;
        }

        const categoryMatch = categoryFilter === 'ALL' || movie.category === categoryFilter;
        const scoreMatch =
          scoreThreshold === 0 ||
          movie.aggregateScore === null ||
          movie.aggregateScore >= scoreThreshold;
        const searchMatch =
          searchTerm === '' || movie.title.toLowerCase().includes(searchTerm.toLowerCase());
        return categoryMatch && scoreMatch && searchMatch;
      })
      .sort((a, b) => {
        if (sortBy === 'title') {
          return a.title.localeCompare(b.title);
        }
        if (sortBy === 'addedDate') {
          return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
        }
        if (sortBy === 'addedDateThenScore') {
          const dateDiff = new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
          if (dateDiff !== 0) return dateDiff;
          return (b.aggregateScore ?? -1) - (a.aggregateScore ?? -1);
        }
        if (sortBy === 'releaseYearThenScore') {
          const yearDiff = b.year - a.year;
          if (yearDiff !== 0) return yearDiff;
          return (b.aggregateScore ?? -1) - (a.aggregateScore ?? -1);
        }
        if (sortBy === 'mostFeedback') {
          const aFeedback = (a.ratingsCount || 0) + (a.reviewsCount || 0);
          const bFeedback = (b.ratingsCount || 0) + (b.reviewsCount || 0);
          if (bFeedback !== aFeedback) return bFeedback - aFeedback;
          const dateDiff = new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
          if (dateDiff !== 0) return dateDiff;
          return a.title.localeCompare(b.title);
        }
        const scoreA = sortBy === 'aggregateScore' ? a.aggregateScore ?? -1 : a.currentUserRating;
        const scoreB = sortBy === 'aggregateScore' ? b.aggregateScore ?? -1 : b.currentUserRating;
        return scoreB - scoreA;
      });
  }, [movies, categoryFilter, scoreThreshold, searchTerm, sortBy]);

  if (!currentUser && !readOnlyMode) return null;

  if (loading) {
    return (
      <section className="mt-8">
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-5">
          {[...Array(12)].map((_, i) => (
            <div
              key={i}
              className="rounded-2xl overflow-hidden bg-white/[0.03] border border-white/[0.06] animate-pulse"
            >
              <div className="aspect-[2/3] bg-white/[0.05]" />
              <div className="p-3.5 space-y-2.5">
                <div className="h-4 bg-white/[0.07] rounded w-4/5" />
                <div className="h-3 bg-white/[0.05] rounded w-1/2" />
                <div className="h-12 bg-white/[0.04] rounded-xl" />
              </div>
            </div>
          ))}
        </div>
      </section>
    );
  }

  if (movies.length === 0) {
    return (
      <div className="mt-10 glass-panel rounded-2xl p-12 text-center border-dashed border-white/[0.12]">
        <Film size={36} className="mx-auto text-zinc-600 mb-3" />
        <p className="text-zinc-200 font-semibold">No titles in your cinema library yet</p>
        <p className="text-sm text-zinc-500 mt-1.5">
          {readOnlyMode
            ? 'Sign in to add movies and series or check back soon.'
            : 'Click "Add Movie / Series" above to search TMDB and add your first title.'}
        </p>
      </div>
    );
  }

  const sectionHeading =
    categoryFilter === 'YET_TO_RATE'
      ? 'Yet to Rate'
      : categoryFilter === 'WATCHLIST'
      ? 'Your Watchlist'
      : categoryFilter === 'MOVIE'
      ? 'Movies'
      : categoryFilter === 'SERIES'
      ? 'TV Series'
      : categoryFilter === 'DOCUMENTARY'
      ? 'Documentaries'
      : 'Cinema Leaderboard';

  return (
    <>
      {/* Delete Confirmation Modal */}
      {deleteConfirmation && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-md flex items-center justify-center z-50 p-4">
          <div className="bg-[#14141e] border border-rose-500/30 rounded-2xl shadow-2xl max-w-md w-full p-6 animate-fade-in-up">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-rose-500/15 border border-rose-500/30 flex items-center justify-center">
                <AlertTriangle size={20} className="text-rose-400" />
              </div>
              <h3 className="text-lg font-bold text-zinc-100">Delete Title Permanently?</h3>
            </div>
            <p className="text-sm text-zinc-300 leading-relaxed mb-5">
              You are about to permanently remove{' '}
              <strong className="text-zinc-50">
                &quot;{deleteConfirmation.movieTitle}&quot; ({deleteConfirmation.movieYear})
              </strong>
              , along with all user ratings, reviews, likes, watchlist entries, and aggregate scores.
              <span className="block mt-2 text-rose-400 font-medium">
                This action cannot be undone.
              </span>
            </p>
            <div className="flex gap-2.5 justify-end">
              <button
                onClick={() => setDeleteConfirmation(null)}
                className="px-4 py-2 rounded-xl text-sm font-medium bg-white/[0.06] hover:bg-white/[0.12] text-zinc-200 transition-colors cursor-pointer"
                disabled={deletingMovie === deleteConfirmation.movieId}
              >
                Cancel
              </button>
              <button
                onClick={() =>
                  handleMovieDelete(deleteConfirmation.movieId, deleteConfirmation.movieTitle)
                }
                disabled={deletingMovie === deleteConfirmation.movieId}
                className="px-4 py-2 rounded-xl text-sm font-semibold bg-rose-600 hover:bg-rose-500 text-white transition-colors disabled:opacity-50 flex items-center gap-2 cursor-pointer"
              >
                {deletingMovie === deleteConfirmation.movieId ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-2 border-white/30 border-t-white" />
                    Deleting...
                  </>
                ) : (
                  <>
                    <Trash2 size={15} />
                    Delete Forever
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {activeReviews && (
        <ReviewsModal
          movieId={activeReviews.movieId}
          movieTitle={activeReviews.movieTitle}
          currentUserId={readOnlyMode ? undefined : currentUser?.id}
          onClose={() => setActiveReviews(null)}
          onReviewDeleted={(userId: string) => {
            setMovies((prev) =>
              prev.map((m) =>
                m.id === activeReviews.movieId
                  ? {
                      ...m,
                      currentUserReview: userId === currentUser?.id ? null : m.currentUserReview,
                      reviewsCount: Math.max(0, m.reviewsCount - 1),
                    }
                  : m
              )
            );
            setTimeout(() => {
              fetchMovieData();
            }, 500);
          }}
        />
      )}

      {addReviewModal && currentUser && (
        <AddReviewModal
          movieId={addReviewModal.movieId}
          movieTitle={addReviewModal.movieTitle}
          userId={currentUser.id}
          onClose={() => setAddReviewModal(null)}
          onReviewAdded={(reviewText: string) => {
            setMovies((prev) =>
              prev.map((m) =>
                m.id === addReviewModal.movieId
                  ? {
                      ...m,
                      currentUserReview: reviewText.trim(),
                      reviewsCount: m.reviewsCount + 1,
                    }
                  : m
              )
            );
            setTimeout(() => {
              fetchMovieData();
            }, 500);
          }}
        />
      )}

      <section className="w-full mt-7">
        {/* Section Header */}
        <div className="flex items-baseline justify-between mb-5">
          <div className="flex items-baseline gap-3">
            <h2 className="font-display text-2xl sm:text-3xl text-zinc-50 tracking-tight">
              {sectionHeading}
            </h2>
            <span className="text-xs font-mono-num text-zinc-500 bg-white/[0.04] border border-white/[0.07] px-2.5 py-0.5 rounded-full">
              {filteredAndSortedMovies.length}{' '}
              {filteredAndSortedMovies.length === 1 ? 'title' : 'titles'}
            </span>
          </div>
        </div>

        {/* Poster Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4 sm:gap-5">
          {filteredAndSortedMovies.map((movie) => {
            const categoryLabel =
              movie.category === 'MOVIE'
                ? 'Film'
                : movie.category === 'SERIES'
                ? 'Series'
                : 'Doc';

            return (
              <article
                key={movie.id}
                className="glass-card rounded-2xl overflow-hidden group flex flex-col hover:border-amber-400/35 hover:shadow-[0_14px_40px_-14px_rgba(245,158,11,0.22)] hover:-translate-y-0.5 transition-all duration-300"
              >
                {/* Cinematic Poster Container */}
                <div className="relative aspect-[2/3] w-full bg-zinc-900 overflow-hidden">
                  {movie.posterUrl ? (
                    <Image
                      src={movie.posterUrl}
                      alt={`Poster for ${movie.title}`}
                      fill
                      sizes="(max-width: 640px) 50vw, (max-width: 768px) 33vw, (max-width: 1024px) 25vw, (max-width: 1280px) 20vw, 17vw"
                      className="object-cover group-hover:scale-[1.04] transition-transform duration-500 ease-out"
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-zinc-800 to-zinc-950 p-4 text-center">
                      <Film size={28} className="text-zinc-600 mb-2" />
                      <span className="text-xs text-zinc-500 line-clamp-2">{movie.title}</span>
                    </div>
                  )}

                  {/* Cinematic Bottom Gradient Scrim */}
                  <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#111119] via-[#111119]/60 to-transparent pointer-events-none" />

                  {/* Top-Left Controls: Watchlist + Admin Delete */}
                  <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5 z-10">
                    {!readOnlyMode && (
                      <button
                        onClick={() => handleWatchlistToggle(movie.id, movie.isInWatchlist)}
                        disabled={togglingWatchlist === movie.id}
                        className={`p-2 rounded-full backdrop-blur-md border transition-all cursor-pointer ${
                          movie.isInWatchlist
                            ? 'bg-amber-400 text-zinc-950 border-amber-300 shadow-lg shadow-amber-500/30'
                            : 'bg-black/55 text-zinc-200 border-white/15 hover:bg-black/80 hover:border-white/30'
                        } ${togglingWatchlist === movie.id ? 'opacity-50 cursor-not-allowed' : ''}`}
                        title={
                          movie.isInWatchlist ? 'Remove from watchlist' : 'Save to watchlist'
                        }
                      >
                        {togglingWatchlist === movie.id ? (
                          <div className="animate-spin rounded-full h-3.5 w-3.5 border-2 border-current border-t-transparent" />
                        ) : (
                          <Bookmark
                            size={14}
                            className={movie.isInWatchlist ? 'fill-current' : ''}
                          />
                        )}
                      </button>
                    )}

                    {isAdmin && !readOnlyMode && (
                      <button
                        onClick={() =>
                          setDeleteConfirmation({
                            movieId: movie.id,
                            movieTitle: movie.title,
                            movieYear: movie.year,
                          })
                        }
                        disabled={deletingMovie === movie.id}
                        className="p-2 rounded-full backdrop-blur-md bg-rose-600/85 hover:bg-rose-500 text-white border border-rose-400/30 opacity-90 sm:opacity-0 sm:group-hover:opacity-100 transition-all cursor-pointer shadow-lg"
                        title="Delete title (Admin)"
                      >
                        {deletingMovie === movie.id ? (
                          <div className="animate-spin rounded-full h-3.5 w-3.5 border-2 border-white border-t-transparent" />
                        ) : (
                          <Trash2 size={14} />
                        )}
                      </button>
                    )}
                  </div>

                  {/* Top-Right Badges: TMDB + Season */}
                  <div className="absolute top-2.5 right-2.5 flex flex-col items-end gap-1.5 z-10">
                    {movie.tmdbRating && (
                      <div className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-black/65 backdrop-blur-md border border-white/15 text-[11px] font-mono-num font-semibold text-zinc-100">
                        <Star size={11} className="text-amber-400 fill-amber-400" />
                        <span>{movie.tmdbRating.toFixed(1)}</span>
                      </div>
                    )}
                    {movie.seasonNumber && (
                      <div className="px-2 py-0.5 rounded-full bg-emerald-500/90 text-zinc-950 text-[10px] font-mono-num font-bold shadow">
                        S{movie.seasonNumber}
                      </div>
                    )}
                  </div>

                  {/* Bottom Poster Strip: Category Pill + Feedback Counts */}
                  <div className="absolute bottom-2.5 inset-x-2.5 flex items-center justify-between gap-2 z-10">
                    <span className="px-2 py-0.5 rounded-md bg-black/60 backdrop-blur-md border border-white/10 text-[10px] uppercase tracking-wider font-semibold text-zinc-300">
                      {categoryLabel}
                    </span>

                    <button
                      onClick={() =>
                        setActiveReviews({ movieId: movie.id, movieTitle: movie.title })
                      }
                      className="flex items-center gap-2 px-2 py-0.5 rounded-md bg-black/60 hover:bg-black/80 backdrop-blur-md border border-white/10 text-[11px] font-mono-num text-zinc-300 transition-colors cursor-pointer"
                      title="View ratings & reviews"
                    >
                      <span className="inline-flex items-center gap-0.5">
                        <Star size={10} className="text-amber-400" />
                        {movie.ratingsCount}
                      </span>
                      <span className="inline-flex items-center gap-0.5">
                        <MessageSquare size={10} className="text-sky-400" />
                        {movie.reviewsCount}
                      </span>
                    </button>
                  </div>
                </div>

                {/* Card Body */}
                <div className="p-3.5 flex flex-col flex-1 gap-3">
                  {/* Title + Action Icons */}
                  <div className="space-y-2">
                    <div className="min-h-[2.5rem] flex items-start">
                      <MovieTitleLink
                        tmdbId={movie.tmdbId}
                        title={movie.title}
                        year={movie.year}
                        mediaType={movie.mediaType}
                        tmdbUrl={movie.tmdbUrl}
                        className="font-semibold text-sm text-zinc-100 hover:text-amber-300 transition-colors leading-snug block"
                      />
                    </div>

                    {/* Quick Action Bar */}
                    <div className="flex items-center gap-1 pt-0.5">
                      <button
                        onClick={() =>
                          setActiveReviews({ movieId: movie.id, movieTitle: movie.title })
                        }
                        className="flex-1 inline-flex items-center justify-center gap-1 py-1.5 px-2 rounded-lg text-[11px] font-medium bg-white/[0.04] hover:bg-white/[0.1] text-zinc-300 hover:text-zinc-100 border border-white/[0.06] transition-colors cursor-pointer"
                        title="Show friend ratings & reviews"
                      >
                        <Info size={12} className="text-amber-400" />
                        <span>Reviews</span>
                      </button>

                      {!readOnlyMode && (
                        <button
                          onClick={() =>
                            setAddReviewModal({ movieId: movie.id, movieTitle: movie.title })
                          }
                          className="p-1.5 rounded-lg bg-white/[0.04] hover:bg-sky-500/20 text-zinc-400 hover:text-sky-300 border border-white/[0.06] hover:border-sky-400/30 transition-colors cursor-pointer"
                          title="Write a review"
                        >
                          <MessageSquare size={13} />
                        </button>
                      )}

                      <button
                        onClick={() => shareToWhatsApp(movie)}
                        className="p-1.5 rounded-lg bg-white/[0.04] hover:bg-emerald-500/20 text-zinc-400 hover:text-emerald-300 border border-white/[0.06] hover:border-emerald-400/30 transition-colors cursor-pointer"
                        title="Copy recommendation for WhatsApp"
                      >
                        <Share2 size={13} />
                      </button>
                    </div>
                  </div>

                  {/* Friend Aggregate Score */}
                  <Scorecard
                    score={movie.aggregateScore}
                    label={readOnlyMode ? 'Community' : 'Friend Score'}
                    compact={true}
                  />

                  {/* User Rating Controls */}
                  <div className="mt-auto pt-1 border-t border-white/[0.06]">
                    {readOnlyMode ? (
                      <div className="py-2 text-center">
                        <p className="text-[11px] text-zinc-500">Sign in to grade this title</p>
                      </div>
                    ) : (
                      <CustomRatingInput
                        initialScore={movie.currentUserRating}
                        onRatingSubmit={(score) => handleRatingSubmit(movie.id, score)}
                        disabled={!currentUser}
                      />
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>

        {/* Empty Filtered State */}
        {filteredAndSortedMovies.length === 0 && movies.length > 0 && (
          <div className="mt-8 glass-panel rounded-2xl p-10 text-center border-dashed border-white/[0.12]">
            <Sparkles size={32} className="mx-auto text-amber-400/70 mb-3" />
            <p className="text-zinc-200 font-semibold">
              {categoryFilter === 'YET_TO_RATE'
                ? 'All caught up! You have graded every title.'
                : categoryFilter === 'WATCHLIST'
                ? 'Your watchlist is empty.'
                : 'No titles match your current filters.'}
            </p>
            <p className="text-sm text-zinc-500 mt-1.5">
              {categoryFilter === 'YET_TO_RATE'
                ? 'Add more titles above or check back when friends add new picks.'
                : categoryFilter === 'WATCHLIST'
                ? 'Tap the bookmark icon on any poster to save it for later.'
                : 'Try adjusting your category pill, search term, or score threshold.'}
            </p>
          </div>
        )}
      </section>
    </>
  );
}
