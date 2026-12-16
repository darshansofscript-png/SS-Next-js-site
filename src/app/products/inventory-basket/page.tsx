import type { Metadata } from 'next';
import InventoryBasketContent from '@/content/pages/inventory-basket';
import { pageMetadata } from '@/lib/metadata';

export const metadata: Metadata = pageMetadata('inventory-basket');

export default function Page() {
  return <InventoryBasketContent />;
}
