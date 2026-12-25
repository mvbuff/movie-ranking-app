'use client';

import { useState } from 'react';
import { X, MessageSquare } from 'lucide-react';
import { useToast } from '@/context/toast-context';
import { useClickOutside } from '@/hooks/useClickOutside';

interface AddRestaurantReviewModalProps {
  restaurantId: string;
  restaurantName: string;
  userId: string;
  onClose: () => void;
  onReviewAdded: (reviewText: string) => void;
}

export default function AddRestaurantReviewModal({
  restaurantId,
  restaurantName,
  userId,
  onClose,
  onReviewAdded,
}: AddRestaurantReviewModalProps) {
  const [reviewText, setReviewText] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { showToast } = useToast();

  const modalContentRef = useClickOutside<HTMLDivElement>({
    onClickOutside: onClose,
    enabled: true,
  });

  const handleSubmit = async () => {
    if (!reviewText.trim()) {
      showToast('Please enter a review', 'error');
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await fetch('/api/restaurant-reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId,
          restaurantId,
          text: reviewText.trim(),
        }),
      });

      if (response.ok) {
        showToast('Restaurant review added successfully!', 'success');
        onReviewAdded(reviewText.trim());
        onClose();
      } else {
        const errorData = await response.json();
        showToast(errorData.error || 'Failed to add review', 'error');
      }
    } catch (error) {
      console.error('Error adding restaurant review:', error);
      showToast('Failed to add review', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const remainingChars = 500 - reviewText.length;

  return (
    <div className="fixed inset-0 bg-black/75 backdrop-blur-md flex items-center justify-center z-50 p-4">
      <div
        ref={modalContentRef}
        className="bg-[#13131c] border border-white/[0.1] rounded-2xl shadow-2xl max-w-lg w-full max-h-[90vh] overflow-hidden animate-fade-in-up"
      >
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-white/[0.08] bg-white/[0.02]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-emerald-500/15 border border-emerald-400/25 flex items-center justify-center">
              <MessageSquare className="text-emerald-400" size={16} />
            </div>
            <h2 className="text-base font-bold text-zinc-100">Write Dining Review</h2>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-full text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.08] transition-colors cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        {/* Content */}
        <div className="p-5 space-y-4">
          <div>
            <h3 className="font-semibold text-zinc-100">{restaurantName}</h3>
            <p className="text-xs text-zinc-400 mt-0.5">
              Must-order dishes, vibe, spice levels, or tips for your friends
            </p>
          </div>

          <div>
            <textarea
              id="review"
              value={reviewText}
              onChange={(e) => setReviewText(e.target.value)}
              className="w-full p-3.5 rounded-xl bg-black/45 border border-white/[0.1] text-sm text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-emerald-400/50 focus:ring-2 focus:ring-emerald-400/15 resize-none"
              rows={4}
              maxLength={500}
              placeholder="What did you order? Any favorites or dishes to skip?"
              autoFocus
            />
            <div className="flex justify-end mt-1.5">
              <span
                className={`text-xs font-mono-num ${
                  remainingChars < 50 ? 'text-rose-400' : 'text-zinc-500'
                }`}
              >
                {remainingChars} chars left
              </span>
            </div>
          </div>

          <div className="flex gap-2.5 pt-1">
            <button
              onClick={onClose}
              className="flex-1 px-4 py-2.5 rounded-xl text-sm font-medium bg-white/[0.06] hover:bg-white/[0.11] text-zinc-200 border border-white/[0.08] transition-colors cursor-pointer"
              disabled={isSubmitting}
            >
              Cancel
            </button>
            <button
              onClick={handleSubmit}
              disabled={isSubmitting || !reviewText.trim()}
              className="flex-1 px-4 py-2.5 rounded-xl text-sm font-semibold bg-emerald-500 hover:bg-emerald-400 text-zinc-950 disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              {isSubmitting ? 'Posting...' : 'Post Review'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
