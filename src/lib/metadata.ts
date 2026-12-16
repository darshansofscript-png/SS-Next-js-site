import type { Metadata } from 'next';
import { ROUTES, SITE_DESCRIPTION } from './routes';
import type { RouteId } from './routes';

export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://www.sofscript.com';
export const SITE_NAME = 'SOFSCRIPT';
export { SITE_DESCRIPTION };

/** Page title, description, canonical URL and Open Graph / Twitter tags for a route. */
export function pageMetadata(id: RouteId): Metadata {
  const route = ROUTES.find((r) => r.id === id);
  if (!route) return {};
  return {
    title: { absolute: route.title },
    description: route.description,
    alternates: { canonical: route.path },
    openGraph: {
      type: 'website',
      siteName: SITE_NAME,
      locale: 'en_IN',
      url: route.path,
      title: route.title,
      description: route.description,
    },
    twitter: { card: 'summary_large_image', title: route.title, description: route.description },
  };
}
