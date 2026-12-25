'use client';

import { useTransition } from 'react';
import { useUser } from '@/context/user-context';
import { useToast } from '@/context/toast-context';
import { calculateUserRestaurantAggregateScores } from '@/app/actions';
import { RefreshCw } from 'lucide-react';

export function RestaurantCalculateScoresButton({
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
      const result = await calculateUserRestaurantAggregateScores(currentUser.id);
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
          ? 'px-3.5 py-2 text-xs sm:text-sm rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 shadow-md shadow-emerald-500/20'
          : 'w-full px-5 py-2.5 text-sm rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 shadow-lg shadow-emerald-500/20'
      }`}
    >
      <RefreshCw size={14} className={isPending ? 'animate-spin' : ''} />
      <span>
        {isPending
          ? 'Recalculating...'
          : compact
          ? 'Recalculate'
          : 'Recalculate Restaurant Scores'}
      </span>
    </button>
  );
}
