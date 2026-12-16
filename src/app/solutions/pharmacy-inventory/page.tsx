import type { Metadata } from 'next';
import SolPharmacyInventoryContent from '@/content/pages/sol-pharmacy-inventory';
import { pageMetadata } from '@/lib/metadata';

export const metadata: Metadata = pageMetadata('sol-pharmacy-inventory');

export default function Page() {
  return <SolPharmacyInventoryContent />;
}
