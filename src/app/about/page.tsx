import type { Metadata } from 'next';
import AboutContent from '@/content/pages/about';
import { pageMetadata } from '@/lib/metadata';

export const metadata: Metadata = pageMetadata('about');

export default function Page() {
  return <AboutContent />;
}
