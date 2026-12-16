import type { Metadata } from 'next';
import ProductsContent from '@/content/pages/products';
import { pageMetadata } from '@/lib/metadata';

export const metadata: Metadata = pageMetadata('products');

export default function Page() {
  return <ProductsContent />;
}
