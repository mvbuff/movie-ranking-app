'use client';

import { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import Image from 'next/image';
import AppNavbar from '@/components/app-navbar';
import { Star, Share2, Link2, Film } from 'lucide-react';
import { getRatingDisplay } from '@/lib/rating-system';
import { useToast } from '@/context/toast-context';
import TmdbLink from '@/components/tmdb-link';

interface MovieSummary {
  id: string;
  title: string;
  year: number;
  posterUrl: string | null;
  tmdbId: string;
  tmdbUrl: string | null;
  tmdbRating: number | null;
  category: string;
  ratings: Array<{
    score: number;
    userName: string;
  }>;
  aggregateScore: number | null;
  ratingCount: number;
}

function GroupSummaryContent() {
  const [movies, setMovies] = useState<MovieSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [groupName, setGroupName] = useState('Movie Group');
  const { showToast } = useToast();
  const searchParams = useSearchParams();

  useEffect(() => {
    const fetchGroupSummary = async () => {
      try {
        const userIds = searchParams.get('userIds') || '';
        const name = searchParams.get('name') || 'Movie Group';
        setGroupName(name);

        const response = await fetch(`/api/group-summary?userIds=${userIds}`);
        if (response.ok) {
          const data = await response.json();
          setMovies(data);
        }
      } catch (error) {
        console.error('Failed to fetch group summary:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchGroupSummary();
  }, [searchParams]);

  const shareGroupSummary = async () => {
    const url = window.location.href;
    const topMovies = movies
      .filter((m) => m.aggregateScore && m.aggregateScore >= 7)
      .slice(0, 5)
      .map((m) => {
        const categoryPrefix =
          m.category === 'MOVIE' ? 'Mreco' : m.category === 'SERIES' ? 'Sreco' : 'Dreco';
        return `${categoryPrefix}: ${m.title} (${getRatingDisplay(m.aggregateScore)})`;
      })
      .join('\n');

    const message = `🎬 ${groupName} Top Picks:\n\n${topMovies}\n\nSee full list: ${url}`;

    try {
      await navigator.clipboard.writeText(message);
      showToast('Group summary copied to clipboard!', 'success');
    } catch {
      showToast('Failed to copy to clipboard', 'error');
    }
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      showToast('Link copied to clipboard!', 'success');
    } catch {
      showToast('Failed to copy link', 'error');
    }
  };

  const topRatedMovies = movies
    .filter((m) => m.aggregateScore !== null)
    .sort((a, b) => (b.aggregateScore || 0) - (a.aggregateScore || 0))
    .slice(0, 10);

  return (
    <div className="min-h-screen bg-cinema-atmosphere">
      <AppNavbar />

      <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-16 space-y-7">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="text-[11px] uppercase tracking-[0.22em] text-amber-400 font-semibold mb-1.5">
              Collective Digest
            </p>
            <h1 className="font-display text-4xl sm:text-5xl text-zinc-50 leading-tight">
              {groupName} <span className="italic text-amber-300">Rankings</span>
            </h1>
            <p className="text-sm text-zinc-400 mt-1">
              Top consensus picks across everyone in this group.
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <button
              onClick={shareGroupSummary}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold bg-emerald-500 hover:bg-emerald-400 text-zinc-950 transition-colors cursor-pointer"
            >
              <Share2 size={15} /> Copy for WhatsApp
            </button>
            <button
              onClick={copyLink}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium bg-white/[0.06] hover:bg-white/[0.12] text-zinc-100 border border-white/[0.1] transition-colors cursor-pointer"
            >
              <Link2 size={15} /> Copy Link
            </button>
          </div>
        </div>

        {loading ? (
          <div className="py-20 text-center">
            <div className="animate-spin rounded-full h-9 w-9 border-2 border-amber-400/20 border-t-amber-400 mx-auto" />
          </div>
        ) : movies.length === 0 ? (
          <div className="glass-panel rounded-2xl p-12 text-center">
            <Film size={32} className="mx-auto text-zinc-600 mb-2" />
            <p className="text-zinc-400">No movies found for this group.</p>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
              {[
                { label: 'Total Titles', value: movies.length, color: 'text-zinc-50' },
                { label: 'Rated Picks', value: topRatedMovies.length, color: 'text-emerald-300' },
                {
                  label: 'Top Score',
                  value:
                    topRatedMovies.length > 0
                      ? (topRatedMovies[0].aggregateScore || 0).toFixed(1)
                      : '0.0',
                  color: 'text-amber-300',
                },
                {
                  label: 'Avg Score',
                  value:
                    topRatedMovies.length > 0
                      ? (
                          topRatedMovies.reduce((sum, m) => sum + (m.aggregateScore || 0), 0) /
                          topRatedMovies.length
                        ).toFixed(1)
                      : '0.0',
                  color: 'text-purple-300',
                },
              ].map((stat) => (
                <div key={stat.label} className="glass-panel rounded-2xl p-4 text-center">
                  <div className={`text-3xl font-mono-num font-bold ${stat.color}`}>
                    {stat.value}
                  </div>
                  <div className="text-xs uppercase tracking-wider text-zinc-500 mt-1">
                    {stat.label}
                  </div>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {topRatedMovies.map((movie, index) => (
                <article
                  key={movie.id}
                  className="glass-card rounded-2xl overflow-hidden hover:border-amber-400/35 transition-all flex flex-col"
                >
                  <div className="relative h-64 bg-zinc-900">
                    {movie.posterUrl ? (
                      <Image
                        src={movie.posterUrl}
                        alt={`Poster for ${movie.title}`}
                        fill
                        className="object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <Film size={32} className="text-zinc-600" />
                      </div>
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-[#12121a] via-transparent to-transparent" />
                    <div className="absolute top-3 left-3 bg-amber-400 text-zinc-950 px-2.5 py-0.5 rounded-full text-xs font-mono-num font-bold shadow">
                      #{index + 1}
                    </div>
                    {movie.tmdbRating && (
                      <div className="absolute top-3 right-3 flex items-center gap-1 bg-black/70 backdrop-blur-md text-zinc-100 text-xs font-mono-num font-semibold px-2.5 py-0.5 rounded-full border border-white/15">
                        <Star size={11} className="text-amber-400 fill-amber-400" />
                        <span>{movie.tmdbRating.toFixed(1)}</span>
                      </div>
                    )}
                  </div>

                  <div className="p-4 flex flex-col flex-1 gap-3">
                    <div className="flex justify-between items-start gap-3">
                      <h3 className="font-semibold text-zinc-100 text-base leading-snug">
                        {movie.title}{' '}
                        <span className="text-zinc-500 font-mono-num text-xs">({movie.year})</span>
                      </h3>
                      <div className="text-right shrink-0">
                        {movie.aggregateScore && (
                          <div className="text-base font-mono-num font-bold text-emerald-300">
                            {getRatingDisplay(movie.aggregateScore)}
                          </div>
                        )}
                        <div className="text-[11px] text-zinc-500 font-mono-num">
                          {movie.ratingCount} rating{movie.ratingCount !== 1 ? 's' : ''}
                        </div>
                      </div>
                    </div>

                    <div className="space-y-1.5 pt-2 border-t border-white/[0.06]">
                      {movie.ratings.map((rating, idx) => (
                        <div key={idx} className="flex justify-between text-xs">
                          <span className="text-zinc-400">{rating.userName}</span>
                          <span className="font-mono-num font-semibold text-zinc-200">
                            {getRatingDisplay(rating.score)}
                          </span>
                        </div>
                      ))}
                    </div>

                    <div className="mt-auto pt-2 inline-flex items-center gap-1.5 text-xs text-amber-300 hover:text-amber-200">
                      <TmdbLink tmdbId={movie.tmdbId} size={13} className="text-amber-300" />
                      <span>View on TMDB</span>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </>
        )}
      </main>
    </div>
  );
}

export default function GroupSummaryPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-cinema-atmosphere flex items-center justify-center">
          <div className="animate-spin rounded-full h-10 w-10 border-2 border-amber-400/20 border-t-amber-400" />
        </div>
      }
    >
      <GroupSummaryContent />
    </Suspense>
  );
}
