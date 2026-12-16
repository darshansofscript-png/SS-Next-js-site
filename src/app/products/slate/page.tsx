import type { Metadata } from 'next';
import SlateContent from '@/content/pages/slate';
import { pageMetadata } from '@/lib/metadata';

export const metadata: Metadata = pageMetadata('slate');

export default function Page() {
  return <SlateContent />;
}
