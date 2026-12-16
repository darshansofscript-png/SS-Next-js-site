import type { Metadata } from 'next';
import SolutionsContent from '@/content/pages/solutions';
import { pageMetadata } from '@/lib/metadata';

export const metadata: Metadata = pageMetadata('solutions');

export default function Page() {
  return <SolutionsContent />;
}
