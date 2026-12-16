import type { Metadata } from 'next';
import SolHospitalOperationsContent from '@/content/pages/sol-hospital-operations';
import { pageMetadata } from '@/lib/metadata';

export const metadata: Metadata = pageMetadata('sol-hospital-operations');

export default function Page() {
  return <SolHospitalOperationsContent />;
}
