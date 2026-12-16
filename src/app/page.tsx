import type { Metadata } from 'next';
import HomeContent from '@/content/pages/home';
import { pageMetadata } from '@/lib/metadata';

export const metadata: Metadata = pageMetadata('home');

export default function Page() {
  return <HomeContent />;
}
