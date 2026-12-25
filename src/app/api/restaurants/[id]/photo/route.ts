import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { googlePlacesAPI } from '@/lib/google-places-api';
import { type Prisma } from '@prisma/client';

export const dynamic = 'force-dynamic';
export const maxDuration = 30;

interface RestaurantMetadata {
  photos?: string[];
  googlePlaceId?: string;
  vicinity?: string;
  formatted_address?: string;
  [key: string]: unknown;
}

// Deduplicate concurrent refreshes for the same restaurant in-process
const inflightRefreshes = new Map<string, Promise<string[]>>();

function extractPlaceIdFromMapsUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  if (url.includes('place_id:')) {
    const raw = url.split('place_id:')[1];
    const cleaned = raw.split('&')[0].split('/')[0].split('#')[0].trim();
    return cleaned || null;
  }
  try {
    const parsed = new URL(url);
    const q = parsed.searchParams.get('query_place_id') || parsed.searchParams.get('place_id');
    if (q) return q.trim();
  } catch {
    // ignore malformed URLs
  }
  return null;
}

function normalizeGooglePhotoUrl(url: string, maxWidth: number): string {
  const apiKey = process.env.GOOGLE_PLACES_API_KEY || '';
  if (!url.includes('maps.googleapis.com/maps/api/place/photo')) {
    return url;
  }
  try {
    const parsed = new URL(url);
    parsed.searchParams.set('maxwidth', String(maxWidth));
    if (apiKey) {
      parsed.searchParams.set('key', apiKey);
    }
    return parsed.toString();
  } catch {
    return url;
  }
}

async function fetchImageResponse(url: string): Promise<{ buffer: ArrayBuffer; contentType: string } | null> {
  try {
    const res = await fetch(url, { redirect: 'follow' });
    if (!res.ok) return null;
    const contentType = res.headers.get('content-type') || 'image/jpeg';
    if (!contentType.startsWith('image/')) return null;
    const buffer = await res.arrayBuffer();
    if (buffer.byteLength < 100) return null;
    return { buffer, contentType };
  } catch {
    return null;
  }
}

async function refreshRestaurantPhotos(restaurant: {
  id: string;
  name: string;
  address: string | null;
  location: string | null;
  googleMapsUrl: string | null;
  imageUrl: string | null;
  metadata: Prisma.JsonValue;
}): Promise<string[]> {
  const existing = inflightRefreshes.get(restaurant.id);
  if (existing) return existing;

  const task = (async (): Promise<string[]> => {
    const apiKey = process.env.GOOGLE_PLACES_API_KEY || '';
    if (!apiKey) return [];

    const meta = (restaurant.metadata as RestaurantMetadata | null) || {};
    let placeId: string | null =
      (typeof meta.googlePlaceId === 'string' && meta.googlePlaceId) ||
      extractPlaceIdFromMapsUrl(restaurant.googleMapsUrl);

    let photoRefs: string[] = [];

    // 1. Try Place Details by place_id (fastest, exact match)
    if (placeId) {
      try {
        const detailsRes = await fetch(
          `https://maps.googleapis.com/maps/api/place/details/json?place_id=${encodeURIComponent(
            placeId
          )}&fields=photos&key=${encodeURIComponent(apiKey)}`
        );
        if (detailsRes.ok) {
          const details = await detailsRes.json();
          photoRefs = (
            (details?.result?.photos as Array<{ photo_reference?: string }> | undefined) || []
          )
            .map((p) => p.photo_reference)
            .filter((x): x is string => !!x)
            .slice(0, 5);
        }
      } catch (err) {
        console.error(`Place details photo refresh failed for ${restaurant.name}:`, err);
      }
    }

    // 2. Fallback: search Google Places by name + location/address if place_id missing or returned no photos
    if (photoRefs.length === 0) {
      try {
        const results = await googlePlacesAPI.searchRestaurants({
          query: restaurant.name,
          location:
            restaurant.location ||
            restaurant.address ||
            meta.vicinity ||
            meta.formatted_address ||
            undefined,
        });

        const top = results.find((r) => r.photos && r.photos.length > 0) || results[0];
        if (top) {
          if (!placeId && top.place_id) {
            placeId = top.place_id;
          }
          photoRefs = (top.photos || [])
            .map((p) => p.photo_reference)
            .filter((x): x is string => !!x)
            .slice(0, 5);
        }
      } catch (err) {
        console.error(`Places search photo fallback failed for ${restaurant.name}:`, err);
      }
    }

    if (photoRefs.length === 0) return [];

    const freshPhotos = photoRefs.map(
      (ref) =>
        `https://maps.googleapis.com/maps/api/place/photo?maxwidth=800&photo_reference=${ref}&key=${apiKey}`
    );

    // Persist refreshed photo URLs and discovered place_id back to Prisma
    try {
      const updatedMetadata: Record<string, unknown> = {
        ...meta,
        photos: freshPhotos,
        ...(placeId ? { googlePlaceId: placeId } : {}),
        photosRefreshedAt: new Date().toISOString(),
      };

      const shouldUpdateImageUrl =
        !restaurant.imageUrl ||
        restaurant.imageUrl.includes('maps.googleapis.com/maps/api/place/photo');

      await prisma.restaurant.update({
        where: { id: restaurant.id },
        data: {
          metadata: updatedMetadata as Prisma.InputJsonValue,
          ...(shouldUpdateImageUrl ? { imageUrl: freshPhotos[0] } : {}),
        },
      });
    } catch (err) {
      console.error(`Failed to persist refreshed photos for ${restaurant.name}:`, err);
    }

    return freshPhotos;
  })();

  inflightRefreshes.set(restaurant.id, task);
  try {
    return await task;
  } finally {
    inflightRefreshes.delete(restaurant.id);
  }
}

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const { searchParams } = new URL(request.url);
    const indexParam = parseInt(searchParams.get('index') || '0', 10);
    const index = Number.isNaN(indexParam) || indexParam < 0 ? 0 : indexParam;
    const widthParam = parseInt(searchParams.get('w') || '800', 10);
    const maxWidth = Number.isNaN(widthParam) ? 800 : Math.min(1200, Math.max(200, widthParam));

    const restaurant = await prisma.restaurant.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        address: true,
        location: true,
        googleMapsUrl: true,
        imageUrl: true,
        metadata: true,
      },
    });

    if (!restaurant) {
      return new NextResponse('Restaurant not found', { status: 404 });
    }

    const meta = (restaurant.metadata as RestaurantMetadata | null) || {};
    const storedPhotos = Array.isArray(meta.photos) ? meta.photos : [];

    // 1. Try stored photo first
    const candidateStoredUrl =
      index === 0 && restaurant.imageUrl
        ? restaurant.imageUrl
        : storedPhotos[index] || storedPhotos[0] || restaurant.imageUrl;

    if (candidateStoredUrl) {
      const normalized = normalizeGooglePhotoUrl(candidateStoredUrl, maxWidth);
      const image = await fetchImageResponse(normalized);
      if (image) {
        return new NextResponse(image.buffer, {
          status: 200,
          headers: {
            'Content-Type': image.contentType,
            'Cache-Control': 'public, max-age=86400, s-maxage=604800, stale-while-revalidate=2592000',
          },
        });
      }
    }

    // 2. Stored photo missing or expired -> self-heal from Google Places and persist
    const freshPhotos = await refreshRestaurantPhotos(restaurant);
    const freshTarget = freshPhotos[index] || freshPhotos[0];

    if (freshTarget) {
      const normalizedFresh = normalizeGooglePhotoUrl(freshTarget, maxWidth);
      const freshImage = await fetchImageResponse(normalizedFresh);
      if (freshImage) {
        return new NextResponse(freshImage.buffer, {
          status: 200,
          headers: {
            'Content-Type': freshImage.contentType,
            'Cache-Control': 'public, max-age=86400, s-maxage=604800, stale-while-revalidate=2592000',
          },
        });
      }
    }

    // 3. No photo available for this restaurant
    return new NextResponse('Photo not available', {
      status: 404,
      headers: {
        'Cache-Control': 'public, max-age=300, s-maxage=300',
      },
    });
  } catch (error) {
    console.error('Error serving restaurant photo:', error);
    return new NextResponse('Failed to load photo', { status: 500 });
  }
}
