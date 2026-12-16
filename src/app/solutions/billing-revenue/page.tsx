import type { Metadata } from 'next';
import SolBillingRevenueContent from '@/content/pages/sol-billing-revenue';
import { pageMetadata } from '@/lib/metadata';

export const metadata: Metadata = pageMetadata('sol-billing-revenue');

export default function Page() {
  return <SolBillingRevenueContent />;
}
