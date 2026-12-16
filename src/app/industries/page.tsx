import type { Metadata } from 'next';
import IndustriesContent from '@/content/pages/industries';
import { pageMetadata } from '@/lib/metadata';

export const metadata: Metadata = pageMetadata('industries');

export default function Page() {
  return <IndustriesContent />;
}
