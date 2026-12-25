'use client';

import { useState } from 'react';
import { X, MessageSquare } from 'lucide-react';
import { useToast } from '@/context/toast-context';
import { useClickOutside } from '@/hooks/useClickOutside';

interface AddReviewModalProps {
  movieId: string;
  movieTitle: string;
  userId: string;
  onClose: () => void;
  onReviewAdded: (reviewText: string) => void;
}

export default function AddReviewModal({
  movieId,
  movieTitle,
  userId,
  onClose,
  onReviewAdded,
}: AddReviewModalProps) {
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
      const response = await fetch('/api/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId,
          movieId,
          text: reviewText.trim(),
        }),
      });

      if (response.ok) {
        showToast('Review added successfully!', 'success');
        onReviewAdded(reviewText.trim());
        onClose();
      } else {
        const error = await response.json();
        showToast(error.error || 'Failed to add review', 'error');
      }
    } catch (error) {
      console.error('Failed to submit review:', error);
      showToast('Failed to add review', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCancel = () => {
    setReviewText('');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 bg-black/75 backdrop-blur-md flex items-center justify-center z-50 p-4 modal-backdrop"
      data-modal-backdrop="true"
    >
      <div
        ref={modalContentRef}
        className="bg-[#13131c] border border-white/[0.1] rounded-2xl shadow-2xl w-full max-w-md animate-fade-in-up overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex justify-between items-center p-5 border-b border-white/[0.08] bg-white/[0.02]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-amber-500/15 border border-amber-400/25 flex items-center justify-center">
              <MessageSquare size={16} className="text-amber-400" />
            </div>
            <h2 className="text-base font-bold text-zinc-100">Write a Review</h2>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-full text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.08] transition-colors cursor-pointer"
            title="Close modal"
          >
            <X size={18} />
          </button>
        </div>

        {/* Content */}
        <div className="p-5 space-y-4">
          <div>
            <h3 className="font-semibold text-zinc-100">{movieTitle}</h3>
            <p className="text-xs text-zinc-400 mt-0.5">
              Share your quick take with your circle
            </p>
          </div>

          <div>
            <textarea
              value={reviewText}
              onChange={(e) => setReviewText(e.target.value)}
              placeholder="What stood out? Worth the watch?"
              maxLength={200}
              className="w-full p-3.5 rounded-xl bg-black/45 border border-white/[0.1] text-sm text-zinc-100 placeholder:text-zinc-500 resize-none focus:outline-none focus:border-amber-400/50 focus:ring-2 focus:ring-amber-400/15"
              rows={4}
              disabled={isSubmitting}
              autoFocus
            />
            <div className="flex justify-end mt-1.5">
              <span
                className={`text-xs font-mono-num ${
                  reviewText.length > 180 ? 'text-rose-400' : 'text-zinc-500'
                }`}
              >
                {reviewText.length}/200
              </span>
            </div>
          </div>

          <div className="flex gap-2.5 pt-1">
            <button
              onClick={handleCancel}
              disabled={isSubmitting}
              className="flex-1 px-4 py-2.5 rounded-xl text-sm font-medium bg-white/[0.06] hover:bg-white/[0.11] text-zinc-200 border border-white/[0.08] transition-colors disabled:opacity-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              onClick={handleSubmit}
              disabled={!reviewText.trim() || isSubmitting}
              className="flex-1 px-4 py-2.5 rounded-xl text-sm font-semibold bg-amber-500 hover:bg-amber-400 text-zinc-950 transition-colors disabled:opacity-45 disabled:cursor-not-allowed flex items-center justify-center gap-2 cursor-pointer"
            >
              {isSubmitting ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-2 border-zinc-950/30 border-t-zinc-950" />
                  Posting...
                </>
              ) : (
                'Post Review'
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
