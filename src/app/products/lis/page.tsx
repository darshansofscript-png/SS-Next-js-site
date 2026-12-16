import type { Metadata } from 'next';
import CareworksLisContent from '@/content/pages/careworks-lis';
import { pageMetadata } from '@/lib/metadata';

export const metadata: Metadata = pageMetadata('careworks-lis');

export default function Page() {
  return <CareworksLisContent />;
}
