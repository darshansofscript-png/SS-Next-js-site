import type { Metadata } from 'next';
import CareworksMobileContent from '@/content/pages/careworks-mobile';
import { pageMetadata } from '@/lib/metadata';

export const metadata: Metadata = pageMetadata('careworks-mobile');

export default function Page() {
  return <CareworksMobileContent />;
}
