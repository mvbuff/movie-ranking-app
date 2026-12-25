'use client';

import { useState, useEffect } from 'react';
import {
  letterGrades,
  modifiers,
  getScore,
  getGradeFromScore,
  LetterGrade,
  Modifier,
} from '@/lib/rating-system';

interface CustomRatingInputProps {
  initialScore: number;
  onRatingSubmit: (score: number) => void;
  disabled: boolean;
}

// Rating explanations in Telugu
const ratingExplanations: Record<LetterGrade, string> = {
  AB: 'Assalu Bagodhu',
  BB: 'Baguntundhi Bro',
  CB: 'Chala Bagundhi',
};

export default function CustomRatingInput({
  initialScore,
  onRatingSubmit,
  disabled,
}: CustomRatingInputProps) {
  const [selectedGrade, setSelectedGrade] = useState<LetterGrade | null>(null);
  const [selectedModifier, setSelectedModifier] = useState<Modifier | null>(null);

  useEffect(() => {
    const { grade, modifier } = getGradeFromScore(initialScore);
    setSelectedGrade(grade);
    setSelectedModifier(modifier);
  }, [initialScore]);

  const handleRatingUpdate = (grade: LetterGrade | null, modifier: Modifier | null) => {
    if (!grade) {
      onRatingSubmit(0);
      return;
    }
    const newScore = getScore(grade, modifier);
    onRatingSubmit(newScore);
  };

  const handleGradeSelect = (grade: LetterGrade) => {
    const newGrade = selectedGrade === grade ? null : grade;
    const newModifier = newGrade === 'AB' || !newGrade ? null : selectedModifier;

    setSelectedGrade(newGrade);
    setSelectedModifier(newModifier);
    handleRatingUpdate(newGrade, newModifier);
  };

  const handleModifierSelect = (modifier: Modifier) => {
    const newModifier = selectedModifier === modifier ? null : modifier;
    setSelectedModifier(newModifier);
    handleRatingUpdate(selectedGrade, newModifier);
  };

  const getGradeActiveStyle = (grade: LetterGrade) => {
    if (grade === 'CB') {
      return 'bg-emerald-500 text-zinc-950 shadow-[0_0_14px_-3px_rgba(16,185,129,0.75)] border-emerald-400';
    }
    if (grade === 'BB') {
      return 'bg-amber-400 text-zinc-950 shadow-[0_0_14px_-3px_rgba(251,191,36,0.75)] border-amber-300';
    }
    return 'bg-rose-500 text-white shadow-[0_0_14px_-3px_rgba(244,63,94,0.75)] border-rose-400';
  };

  const displayRating = () => {
    if (!selectedGrade) return 'Unrated';
    if (selectedGrade === 'AB') return 'AB';
    return `${selectedGrade}${selectedModifier || ''}`;
  };

  const displayBadgeColor = () => {
    if (!selectedGrade) return 'text-zinc-500';
    if (selectedGrade === 'CB') return 'text-emerald-300';
    if (selectedGrade === 'BB') return 'text-amber-300';
    return 'text-rose-400';
  };

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-[11px]">
        <span className="text-zinc-500 font-medium">Your Grade</span>
        <span className={`font-mono-num font-bold ${displayBadgeColor()}`}>
          {displayRating()}
        </span>
      </div>

      {/* Primary Grade Segmented Row */}
      <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-black/40 border border-white/[0.06]">
        {letterGrades.map((grade) => {
          const isActive = selectedGrade === grade;
          return (
            <button
              key={grade}
              type="button"
              onClick={() => handleGradeSelect(grade)}
              disabled={disabled}
              title={ratingExplanations[grade]}
              className={`py-1.5 text-xs font-mono-num font-bold rounded-lg border transition-all duration-150 cursor-pointer disabled:cursor-not-allowed disabled:opacity-40 ${
                isActive
                  ? getGradeActiveStyle(grade)
                  : 'border-transparent text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.06]'
              }`}
            >
              {grade}
            </button>
          );
        })}
      </div>

      {/* Modifier Micro-Pills */}
      <div className="grid grid-cols-4 gap-1">
        {modifiers.map((modifier) => {
          const isButtonDisabled =
            disabled ||
            !selectedGrade ||
            selectedGrade === 'AB' ||
            (selectedGrade === 'CB' && modifier === '--');
          const isActive = selectedModifier === modifier;

          return (
            <button
              key={modifier}
              type="button"
              onClick={() => handleModifierSelect(modifier)}
              disabled={isButtonDisabled}
              className={`py-1 text-[11px] font-mono-num font-semibold rounded-lg border transition-all duration-150 ${
                isButtonDisabled
                  ? 'border-white/[0.03] bg-white/[0.015] text-zinc-700 cursor-not-allowed'
                  : isActive
                  ? 'border-amber-400/50 bg-amber-400/20 text-amber-200 shadow-sm cursor-pointer'
                  : 'border-white/[0.06] bg-white/[0.03] text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.08] cursor-pointer'
              }`}
            >
              {modifier}
            </button>
          );
        })}
      </div>
    </div>
  );
}
