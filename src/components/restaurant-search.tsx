'use client';

import { useState } from 'react';
import { useUser } from '@/context/user-context';
import { useToast } from '@/context/toast-context';
import { X, MapPin, ExternalLink, Plus } from 'lucide-react';

interface RestaurantSearchProps {
  onItemAdded: () => void;
}

const cuisineOptions = [
  'Indian',
  'Chinese',
  'Italian',
  'Mexican',
  'Thai',
  'Japanese',
  'American',
  'Mediterranean',
  'French',
  'Korean',
  'Vietnamese',
  'Lebanese',
  'Turkish',
  'Brazilian',
  'Greek',
  'Spanish',
  'Ethiopian',
  'Moroccan',
  'Other',
];

export default function RestaurantSearch({ onItemAdded }: RestaurantSearchProps) {
  const { currentUser } = useUser();
  const { showToast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    googleMapsUrl: '',
    cuisine: '',
    description: '',
  });

  const resetForm = () => {
    setFormData({
      name: '',
      googleMapsUrl: '',
      cuisine: '',
      description: '',
    });
  };

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!currentUser) {
      showToast('Please sign in to add restaurants', 'error');
      return;
    }

    if (!formData.name.trim()) {
      showToast('Restaurant name is required', 'error');
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await fetch('/api/restaurants', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: formData.name,
          googleMapsUrl: formData.googleMapsUrl,
          cuisine: formData.cuisine,
          description: formData.description,
          userId: currentUser.id,
        }),
      });

      if (response.ok) {
        const restaurant = await response.json();
        if (response.status === 200) {
          showToast(`"${restaurant.name}" already exists in the database`, 'info');
        } else {
          showToast(`Successfully added "${restaurant.name}"!`, 'success');
        }
        resetForm();
        onItemAdded();
      } else {
        const errorData = await response.json();
        showToast(errorData.error || 'Failed to add restaurant', 'error');
      }
    } catch (error) {
      console.error('Error adding restaurant:', error);
      showToast('Failed to add restaurant', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!currentUser) return null;

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label htmlFor="name" className="block text-xs font-medium text-zinc-400 mb-1.5">
            Restaurant Name *
          </label>
          <div className="relative">
            <input
              type="text"
              id="name"
              name="name"
              value={formData.name}
              onChange={handleInputChange}
              className="w-full px-3.5 py-2.5 pr-9 text-sm rounded-xl bg-black/45 border border-white/[0.1] placeholder:text-zinc-500 focus:outline-none focus:border-emerald-400/60"
              placeholder="Enter restaurant name"
              required
            />
            {formData.name && (
              <button
                type="button"
                onClick={() => setFormData((prev) => ({ ...prev, name: '' }))}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-200 cursor-pointer"
              >
                <X size={15} />
              </button>
            )}
          </div>
        </div>

        <div>
          <label htmlFor="cuisine" className="block text-xs font-medium text-zinc-400 mb-1.5">
            Cuisine Type
          </label>
          <select
            id="cuisine"
            name="cuisine"
            value={formData.cuisine}
            onChange={handleInputChange}
            className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-black/45 border border-white/[0.1] text-zinc-100 focus:outline-none focus:border-emerald-400/60 cursor-pointer"
          >
            <option value="">Select cuisine type</option>
            {cuisineOptions.map((cuisine) => (
              <option key={cuisine} value={cuisine}>
                {cuisine}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <label htmlFor="googleMapsUrl" className="block text-xs font-medium text-zinc-400 mb-1.5">
          <span className="inline-flex items-center gap-1.5">
            <MapPin size={13} className="text-emerald-400" />
            Google Maps Link
          </span>
        </label>
        <div className="relative">
          <input
            type="url"
            id="googleMapsUrl"
            name="googleMapsUrl"
            value={formData.googleMapsUrl}
            onChange={handleInputChange}
            className="w-full px-3.5 py-2.5 pr-9 text-sm rounded-xl bg-black/45 border border-white/[0.1] placeholder:text-zinc-500 focus:outline-none focus:border-emerald-400/60"
            placeholder="https://maps.google.com/..."
          />
          {formData.googleMapsUrl && (
            <button
              type="button"
              onClick={() => setFormData((prev) => ({ ...prev, googleMapsUrl: '' }))}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-200 cursor-pointer"
            >
              <X size={15} />
            </button>
          )}
        </div>
      </div>

      <div>
        <label htmlFor="description" className="block text-xs font-medium text-zinc-400 mb-1.5">
          Notes / Specialties
        </label>
        <textarea
          id="description"
          name="description"
          value={formData.description}
          onChange={handleInputChange}
          rows={2}
          className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-black/45 border border-white/[0.1] placeholder:text-zinc-500 focus:outline-none focus:border-emerald-400/60 resize-none"
          placeholder="Signature dishes, ambiance, parking tips..."
        />
      </div>

      {formData.googleMapsUrl && (
        <div className="p-3 rounded-xl bg-sky-500/10 border border-sky-400/25 text-xs">
          <div className="flex items-center gap-1.5 text-sky-300 font-medium mb-1">
            <ExternalLink size={13} />
            <span>Google Maps Link Preview</span>
          </div>
          <a
            href={formData.googleMapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-sky-200/80 hover:text-sky-200 break-all underline"
          >
            {formData.googleMapsUrl}
          </a>
        </div>
      )}

      <div className="flex justify-end gap-2.5 pt-1">
        <button
          type="button"
          onClick={resetForm}
          className="px-4 py-2 rounded-xl text-sm font-medium bg-white/[0.06] hover:bg-white/[0.12] text-zinc-300 transition-colors cursor-pointer"
        >
          Clear
        </button>
        <button
          type="submit"
          disabled={isSubmitting}
          className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl text-sm font-semibold bg-emerald-500 hover:bg-emerald-400 text-zinc-950 disabled:opacity-45 transition-colors cursor-pointer"
        >
          <Plus size={15} />
          <span>{isSubmitting ? 'Adding...' : 'Add Restaurant'}</span>
        </button>
      </div>
    </form>
  );
}
