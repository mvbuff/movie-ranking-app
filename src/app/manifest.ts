import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'PeerRank — Cinema & Dining',
    short_name: 'PeerRank',
    description: 'Your friends-weighted guide to movies, TV series, and restaurants.',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    orientation: 'portrait-primary',
    background_color: '#09090d',
    theme_color: '#09090d',
    categories: ['entertainment', 'food', 'social'],
    icons: [
      {
        src: '/icons/icon-192.png',
        sizes: '192x192',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/icons/icon-512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/icons/icon-maskable-512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
    ],
    shortcuts: [
      {
        name: 'Cinema Rankings',
        short_name: 'Cinema',
        description: 'Browse friend-weighted movie & series rankings',
        url: '/',
        icons: [{ src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' }],
      },
      {
        name: 'Dining Guide',
        short_name: 'Dining',
        description: 'Browse friend-weighted restaurant ratings',
        url: '/food',
        icons: [{ src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' }],
      },
      {
        name: 'Discussion Forum',
        short_name: 'Forum',
        description: 'Join movie and food discussions',
        url: '/forum',
        icons: [{ src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' }],
      },
    ],
  };
}
