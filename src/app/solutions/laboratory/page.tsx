import type { Metadata } from 'next';
import SolLaboratoryContent from '@/content/pages/sol-laboratory';
import { pageMetadata } from '@/lib/metadata';

export const metadata: Metadata = pageMetadata('sol-laboratory');

export default function Page() {
  return <SolLaboratoryContent />;
}
