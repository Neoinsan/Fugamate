import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Fugamate',
    short_name: 'Fugamate',
    description: 'Anın farkına varanların buluşma yeri',
    start_url: '/tr',
    display: 'standalone',
    orientation: 'portrait',
    background_color: '#FBF7F0',
    theme_color: '#A84860',
    icons: [
      { src: '/icons/icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' },
      // Üretim: 192x192 ve 512x512 PNG (maskable) eklenecek
    ],
  };
}
