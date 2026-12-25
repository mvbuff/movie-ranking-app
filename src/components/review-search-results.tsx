'use client';

import { useState, useEffect } from 'react';
import Image from 'next/image';
import { MessageSquare, Calendar, User } from 'lucide-react';
import MovieTitleLink from './movie-title-link';

interface ReviewSearchItem {
  id: string;
  text: string;
  createdAt: string;
  user: {
    id: string;
    name: string | null;
  };
  movie: {
    id: string;
    title: string;
    year: number;
    posterUrl: string | null;
    tmdbId: string | null;
    category: string;
  };
}

interface ReviewSearchResultsProps {
  searchTerm: string;
}

export default function ReviewSearchResults({ searchTerm }: ReviewSearchResultsProps) {
  const [results, setResults] = useState<ReviewSearchItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const searchReviews = async () => {
      if (!searchTerm.trim()) {
        setResults([]);
        return;
      }

      setLoading(true);
      setError(null);

      try {
        const response = await fetch(`/api/reviews/search?query=${encodeURIComponent(searchTerm)}`);
        if (!response.ok) {
          throw new Error('Failed to search reviews');
        }
        const data = await response.json();
        setResults(data);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'An error occurred');
        setResults([]);
      } finally {
        setLoading(false);
      }
    };

    const timeoutId = setTimeout(searchReviews, 300);
    return () => clearTimeout(timeoutId);
  }, [searchTerm]);

  if (!searchTerm.trim()) {
    return null;
  }

  return (
    <div className="w-full space-y-4">
      <div className="flex items-center gap-2.5">
        <MessageSquare className="text-emerald-400" size={18} />
        <h3 className="font-display text-2xl text-zinc-100">
          Matching Reviews
          {results.length > 0 && (
            <span className="ml-2.5 text-xs font-mono-num text-zinc-400 bg-white/[0.05] px-2.5 py-0.5 rounded-full border border-white/[0.08]">
              {results.length} {results.length === 1 ? 'match' : 'matches'}
            </span>
          )}
        </h3>
      </div>

      {loading && (
        <div className="flex items-center justify-center py-8 gap-2.5 text-zinc-400 text-sm">
          <div className="animate-spin rounded-full h-5 w-5 border-2 border-emerald-400/20 border-t-emerald-400" />
          <span>Searching reviews...</span>
        </div>
      )}

      {error && (
        <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-sm">
          Error: {error}
        </div>
      )}

      {!loading && results.length === 0 && searchTerm.trim() && (
        <div className="text-center py-10 glass-panel rounded-2xl border-dashed border-white/[0.1]">
          <MessageSquare size={32} className="mx-auto mb-3 text-zinc-600" />
          <p className="text-zinc-300 text-sm">No reviews found matching &quot;{searchTerm}&quot;</p>
          <p className="text-xs text-zinc-500 mt-1">Try different keywords or check your spelling</p>
        </div>
      )}

      {results.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {results.map((review) => (
            <div
              key={review.id}
              className="glass-card rounded-2xl overflow-hidden hover:border-emerald-400/30 transition-all"
            >
              {/* Movie Header */}
              <div className="p-3.5 border-b border-white/[0.07] bg-white/[0.02]">
                <div className="flex items-start gap-3">
                  {review.movie.posterUrl && (
                    <div className="relative w-11 h-16 shrink-0 rounded-lg overflow-hidden">
                      <Image
                        src={review.movie.posterUrl}
                        alt={`${review.movie.title} poster`}
                        fill
                        className="object-cover"
                      />
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    {review.movie.tmdbId ? (
                      <MovieTitleLink
                        tmdbId={review.movie.tmdbId}
                        title={review.movie.title}
                        year={review.movie.year}
                        className="font-semibold text-sm text-zinc-100 hover:text-amber-300 transition-colors block truncate"
                      />
                    ) : (
                      <span className="font-semibold text-sm text-zinc-100 block truncate">
                        {review.movie.title}
                      </span>
                    )}
                    <div className="flex items-center gap-2 text-xs text-zinc-500 font-mono-num mt-1">
                      <span>{review.movie.year > 0 ? review.movie.year : 'N/A'}</span>
                      <span>•</span>
                      <span className="capitalize">{review.movie.category.toLowerCase()}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Review Content */}
              <div className="p-4">
                <div className="flex items-start gap-3">
                  <div className="w-7 h-7 bg-emerald-500/15 border border-emerald-400/30 rounded-full flex items-center justify-center shrink-0">
                    <User size={13} className="text-emerald-300" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1.5">
                      <span className="font-semibold text-zinc-200 text-xs">
                        {review.user.name || 'Anonymous'}
                      </span>
                      <div className="flex items-center gap-1 text-[11px] text-zinc-500 font-mono-num">
                        <Calendar size={10} />
                        <span>{new Date(review.createdAt).toLocaleDateString()}</span>
                      </div>
                    </div>
                    <p className="text-zinc-300 text-sm leading-relaxed">
                      {highlightSearchTerm(review.text, searchTerm)}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function highlightSearchTerm(text: string, searchTerm: string): React.ReactNode {
  if (!searchTerm.trim()) {
    return text;
  }

  const escaped = searchTerm.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const regex = new RegExp(`(${escaped})`, 'gi');
  const parts = text.split(regex);

  return parts.map((part, index) => {
    if (part.toLowerCase() === searchTerm.toLowerCase()) {
      return (
        <span
          key={index}
          className="bg-amber-400/25 text-amber-200 px-0.5 rounded font-medium"
        >
          {part}
        </span>
      );
    }
    return part;
  });
}
