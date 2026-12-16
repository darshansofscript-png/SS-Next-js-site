import type { Metadata } from 'next';
import ResourcesContent from '@/content/pages/resources';
import { pageMetadata } from '@/lib/metadata';

export const metadata: Metadata = pageMetadata('resources');

export default function Page() {
  return <ResourcesContent />;
}
