import type { Metadata } from 'next';
import TotemContent from '@/content/pages/totem';
import { pageMetadata } from '@/lib/metadata';

export const metadata: Metadata = pageMetadata('totem');

export default function Page() {
  return <TotemContent />;
}
