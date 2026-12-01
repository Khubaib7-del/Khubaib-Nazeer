import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Khubaib Nazeer — Portfolio',
    short_name: 'Khubaib Nazeer',
    description: 'Portfolio of Khubaib Nazeer, co-founder of Oxyn UI, based in Lahore, Pakistan.',
    start_url: '/',
    display: 'standalone',
    background_color: '#0C0C0E',
    theme_color: '#0C0C0E',
    icons: [
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png' }
    ]
  };
}
