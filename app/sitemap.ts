import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/lib/content';

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: `${SITE_URL}/`, lastModified: '2026-12-01', changeFrequency: 'monthly', priority: 1 },
    { url: `${SITE_URL}/llms.txt`, lastModified: '2026-12-01', changeFrequency: 'monthly', priority: 0.3 }
  ];
}
