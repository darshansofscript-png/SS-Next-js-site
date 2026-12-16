import type { MetadataRoute } from 'next';
import { ROUTES } from '@/lib/routes';
import { SITE_URL } from '@/lib/metadata';

export default function sitemap(): MetadataRoute.Sitemap {
  return ROUTES.filter((r) => r.id !== 'design-system').map((r) => ({
    url: new URL(r.path, SITE_URL).toString(),
    changeFrequency: 'monthly',
    priority: r.path === '/' ? 1 : r.path.split('/').length > 2 ? 0.7 : 0.8,
  }));
}
