import type { Metadata } from 'next';
import CareworksHmisContent from '@/content/pages/careworks-hmis';
import { pageMetadata } from '@/lib/metadata';

export const metadata: Metadata = pageMetadata('careworks-hmis');

export default function Page() {
  return <CareworksHmisContent />;
}
