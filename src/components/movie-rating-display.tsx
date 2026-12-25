'use client';

import { useState, useEffect } from 'react';
import { letterGrades, modifiers, getGradeFromScore, LetterGrade, Modifier } from '@/lib/rating-system';

interface MovieRatingDisplayProps {
  score: number;
}

const ratingExplanations: Record<LetterGrade, string> = {
  AB: 'Assalu Bagodhu',
  BB: 'Baguntundhi Bro',
  CB: 'Chala Bagundhi',
};

export default function MovieRatingDisplay({ score }: MovieRatingDisplayProps) {
  const [selectedGrade, setSelectedGrade] = useState<LetterGrade | null>(null);
  const [selectedModifier, setSelectedModifier] = useState<Modifier | null>(null);

  useEffect(() => {
    const { grade, modifier } = getGradeFromScore(score);
    setSelectedGrade(grade);
    setSelectedModifier(modifier);
  }, [score]);

  const displayRating = () => {
    if (!selectedGrade) return 'Unrated';
    return `${selectedGrade}${selectedModifier || ''}`;
  };

  return (
    <div className="space-y-1.5">
      <div className="flex justify-between items-center text-[11px]">
        <span className="text-zinc-500">Your Grade</span>
        <span className="font-mono-num font-bold text-zinc-200">{displayRating()}</span>
      </div>
      <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-black/40 border border-white/[0.06]">
        {letterGrades.map((grade) => (
          <button
            key={grade}
            className={`py-1.5 text-xs font-mono-num font-bold rounded-lg ${
              selectedGrade === grade
                ? 'bg-amber-400 text-zinc-950'
                : 'text-zinc-600'
            }`}
            disabled
            title={ratingExplanations[grade]}
          >
            {grade}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-4 gap-1">
        {modifiers.map((modifier) => (
          <button
            key={modifier}
            className={`py-1 text-[11px] font-mono-num font-semibold rounded-lg ${
              selectedModifier === modifier
                ? 'bg-amber-400/20 text-amber-200 border border-amber-400/40'
                : 'bg-white/[0.02] text-zinc-700 border border-white/[0.04]'
            }`}
            disabled
          >
            {modifier}
          </button>
        ))}
      </div>
    </div>
  );
}
