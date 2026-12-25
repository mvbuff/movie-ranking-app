'use client';

import { useState, useEffect, useCallback } from 'react';
import { useToast } from '@/context/toast-context';
import { X, RefreshCw, Trash2, Check, Image as ImageIcon } from 'lucide-react';
import Image from 'next/image';

interface RestaurantImageManagerProps {
  restaurantId: string;
  restaurantName: string;
  onClose: () => void;
  onImagesUpdated: () => void;
}

interface RestaurantImageData {
  restaurant: {
    id: string;
    name: string;
    address: string | null;
    location: string | null;
    currentImageUrl: string | null;
  };
  images: {
    existing: string[];
    fresh: string[];
    all: string[];
    currentImageUrl: string | null;
  };
}

export default function RestaurantImageManager({
  restaurantId,
  restaurantName,
  onClose,
  onImagesUpdated,
}: RestaurantImageManagerProps) {
  const { showToast } = useToast();
  const [data, setData] = useState<RestaurantImageData | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedImages, setSelectedImages] = useState<string[]>([]);
  const [processing, setProcessing] = useState<string | null>(null);

  const fetchImageData = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetch(`/api/admin/restaurant-images?restaurantId=${restaurantId}`);
      if (!response.ok) {
        throw new Error('Failed to fetch restaurant images');
      }
      const imageData = await response.json();
      setData(imageData);
      setSelectedImages(imageData.images.existing || []);
    } catch (error) {
      console.error('Error fetching image data:', error);
      showToast('Failed to load restaurant images', 'error');
    } finally {
      setLoading(false);
    }
  }, [restaurantId, showToast]);

  useEffect(() => {
    fetchImageData();
  }, [restaurantId, fetchImageData]);

  const handleAction = async (action: string, imageUrl?: string) => {
    setProcessing(action);
    try {
      const requestBody: {
        restaurantId: string;
        action: string;
        imageUrl?: string;
        selectedImages?: string[];
      } = {
        restaurantId,
        action,
      };

      if (action === 'setMainImage' && imageUrl) {
        requestBody.imageUrl = imageUrl;
      } else if (action === 'updateImages') {
        requestBody.selectedImages = selectedImages;
      }

      const response = await fetch('/api/admin/restaurant-images', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(requestBody),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to update images');
      }

      const result = await response.json();
      showToast(result.message, 'success');
      await fetchImageData();
      onImagesUpdated();
    } catch (error) {
      console.error('Error updating images:', error);
      showToast(error instanceof Error ? error.message : 'Failed to update images', 'error');
    } finally {
      setProcessing(null);
    }
  };

  const toggleImageSelection = (imageUrl: string) => {
    setSelectedImages((prev) =>
      prev.includes(imageUrl) ? prev.filter((url) => url !== imageUrl) : [...prev, imageUrl]
    );
  };

  if (loading) {
    return (
      <div className="fixed inset-0 bg-black/75 backdrop-blur-md flex items-center justify-center z-50 p-4">
        <div className="bg-[#13131c] border border-white/[0.1] rounded-2xl p-8 text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-2 border-emerald-400/20 border-t-emerald-400 mx-auto mb-3" />
          <p className="text-sm text-zinc-400">Loading restaurant images...</p>
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="fixed inset-0 bg-black/75 backdrop-blur-md flex items-center justify-center z-50 p-4">
        <div className="bg-[#13131c] border border-white/[0.1] rounded-2xl p-8 text-center space-y-4">
          <p className="text-rose-400">Failed to load restaurant data</p>
          <button
            onClick={onClose}
            className="px-4 py-2 bg-white/[0.08] text-zinc-100 rounded-xl text-sm cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    );
  }

  const hasImages = data.images.all.length > 0;
  const hasChanges =
    JSON.stringify([...selectedImages].sort()) !==
    JSON.stringify([...data.images.existing].sort());

  return (
    <div className="fixed inset-0 bg-black/75 backdrop-blur-md flex items-center justify-center z-50 p-4">
      <div className="bg-[#13131c] border border-white/[0.1] rounded-2xl shadow-2xl w-full max-w-5xl max-h-[90vh] overflow-hidden flex flex-col animate-fade-in-up">
        <div className="flex justify-between items-center p-5 border-b border-white/[0.08] bg-white/[0.02]">
          <div>
            <h2 className="font-display text-2xl text-zinc-50">Manage Photos</h2>
            <p className="text-xs text-zinc-400 mt-0.5">
              {restaurantName} {data.restaurant.address ? `• ${data.restaurant.address}` : ''}
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-full text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.08] cursor-pointer"
          >
            <X size={20} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-6">
          <div className="flex flex-wrap gap-2.5">
            <button
              onClick={() => handleAction('refreshImages')}
              disabled={processing !== null}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold bg-sky-500 hover:bg-sky-400 text-zinc-950 disabled:opacity-50 cursor-pointer"
            >
              <RefreshCw
                size={14}
                className={processing === 'refreshImages' ? 'animate-spin' : ''}
              />
              Refresh from Google Places
            </button>

            <button
              onClick={() => handleAction('clearImages')}
              disabled={processing !== null}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 border border-rose-400/30 disabled:opacity-50 cursor-pointer"
            >
              <Trash2 size={14} />
              Clear All
            </button>

            {hasChanges && (
              <button
                onClick={() => handleAction('updateImages')}
                disabled={processing !== null}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold bg-emerald-500 hover:bg-emerald-400 text-zinc-950 disabled:opacity-50 cursor-pointer"
              >
                <Check size={14} />
                Save Selection
              </button>
            )}
          </div>

          {hasImages ? (
            <div className="space-y-3">
              <div className="flex justify-between items-center text-xs text-zinc-400">
                <span>
                  Selected {selectedImages.length} / {data.images.all.length} photos
                </span>
                <div className="flex gap-2">
                  <button
                    onClick={() => setSelectedImages(data.images.all || [])}
                    className="px-2.5 py-1 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] text-zinc-200 cursor-pointer"
                  >
                    Select All
                  </button>
                  <button
                    onClick={() => setSelectedImages([])}
                    className="px-2.5 py-1 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] text-zinc-400 cursor-pointer"
                  >
                    Clear
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                {data.images.all.map((imageUrl, index) => {
                  const isSelected = selectedImages.includes(imageUrl);
                  const isMainImage = imageUrl === data.images.currentImageUrl;
                  return (
                    <div
                      key={index}
                      onClick={() => toggleImageSelection(imageUrl)}
                      className={`relative rounded-xl overflow-hidden border-2 cursor-pointer transition-all ${
                        isSelected
                          ? 'border-emerald-400 ring-2 ring-emerald-400/25'
                          : 'border-white/[0.08] hover:border-white/25'
                      }`}
                    >
                      <div className="aspect-[4/3] relative bg-zinc-900">
                        <Image
                          src={imageUrl}
                          alt={`Restaurant photo ${index + 1}`}
                          fill
                          className="object-cover"
                        />
                        <div
                          className={`absolute top-2 left-2 w-6 h-6 rounded-full border border-white/40 flex items-center justify-center ${
                            isSelected ? 'bg-emerald-500 text-zinc-950' : 'bg-black/50'
                          }`}
                        >
                          {isSelected && <Check size={13} />}
                        </div>
                        {isMainImage && (
                          <span className="absolute top-2 right-2 bg-emerald-500 text-zinc-950 px-2 py-0.5 rounded-full text-[10px] font-bold">
                            MAIN
                          </span>
                        )}
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleAction('setMainImage', imageUrl);
                          }}
                          disabled={processing !== null || isMainImage}
                          className="absolute bottom-2 right-2 px-2.5 py-1 bg-black/75 hover:bg-black text-zinc-100 text-[11px] rounded-lg disabled:opacity-50 cursor-pointer"
                        >
                          {isMainImage ? 'Main' : 'Set Main'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="text-center py-12">
              <ImageIcon size={40} className="mx-auto text-zinc-600 mb-3" />
              <p className="text-zinc-300 text-sm mb-3">No images found for this restaurant.</p>
              <button
                onClick={() => handleAction('refreshImages')}
                disabled={processing !== null}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold bg-emerald-500 text-zinc-950 cursor-pointer"
              >
                <RefreshCw size={14} /> Search Google Places
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
