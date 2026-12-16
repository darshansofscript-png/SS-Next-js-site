import type { Metadata } from 'next';
import SolInteroperabilityContent from '@/content/pages/sol-interoperability';
import { pageMetadata } from '@/lib/metadata';

export const metadata: Metadata = pageMetadata('sol-interoperability');

export default function Page() {
  return <SolInteroperabilityContent />;
}
