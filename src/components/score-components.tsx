'use client';

import { useTransition } from 'react';
import { useUser } from '@/context/user-context';
import { useToast } from '@/context/toast-context';
import { calculateUserAggregateScores } from '@/app/actions';
import { getRatingDisplay } from '@/lib/rating-system';
import { RefreshCw } from 'lucide-react';

export function Scorecard({
  score,
  label = 'Friend Score',
  compact = false,
}: {
  score: number | null;
  label?: string;
  compact?: boolean;
}) {
  const displayValue = getRatingDisplay(score);

  const badgeStyle =
    score === null || score < 3
      ? 'bg-zinc-900/90 text-zinc-400 border-white/[0.08]'
      : score > 7.5
      ? 'bg-emerald-500/15 text-emerald-300 border-emerald-400/35 shadow-[0_0_16px_-4px_rgba(16,185,129,0.45)]'
      : score > 5
      ? 'bg-amber-500/15 text-amber-300 border-amber-400/35 shadow-[0_0_16px_-4px_rgba(245,158,11,0.4)]'
      : 'bg-rose-500/15 text-rose-300 border-rose-400/35 shadow-[0_0_16px_-4px_rgba(244,63,94,0.4)]';

  return (
    <div
      className={`${
        compact ? 'px-2.5 py-1.5 rounded-xl' : 'px-3 py-2 rounded-xl'
      } flex items-center justify-between gap-2 border ${badgeStyle} transition-all`}
    >
      <span
        className={`${
          compact ? 'text-[9px]' : 'text-[10px]'
        } font-semibold uppercase tracking-[0.14em] opacity-80 truncate`}
      >
        {label}
      </span>
      <span
        className={`${
          compact ? 'text-xs' : 'text-sm'
        } font-mono-num font-bold tracking-tight shrink-0`}
      >
        {displayValue}
      </span>
    </div>
  );
}

export function CalculateScoresButton({
  onCalculationComplete,
  compact = false,
}: {
  onCalculationComplete: () => void;
  compact?: boolean;
}) {
  const { currentUser } = useUser();
  const { showToast } = useToast();
  const [isPending, startTransition] = useTransition();

  const handleCalculate = () => {
    if (!currentUser) {
      showToast('Please select a user first.', 'error');
      return;
    }
    startTransition(async () => {
      const result = await calculateUserAggregateScores(currentUser.id);
      onCalculationComplete();
      showToast(result.message, 'success');
    });
  };

  return (
    <button
      onClick={handleCalculate}
      disabled={isPending || !currentUser}
      className={`inline-flex items-center justify-center gap-2 font-semibold transition-all duration-200 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
        compact
          ? 'px-3.5 py-2 text-xs sm:text-sm rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 shadow-md shadow-amber-500/20'
          : 'w-full px-5 py-2.5 text-sm rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 shadow-lg shadow-amber-500/20'
      }`}
    >
      <RefreshCw size={14} className={isPending ? 'animate-spin' : ''} />
      <span>
        {isPending
          ? 'Recalculating...'
          : compact
          ? 'Recalculate'
          : 'Recalculate Friend Scores'}
      </span>
    </button>
  );
}
