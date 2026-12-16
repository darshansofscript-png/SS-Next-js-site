import type { Metadata } from 'next';
import SolClinicalDocumentationContent from '@/content/pages/sol-clinical-documentation';
import { pageMetadata } from '@/lib/metadata';

export const metadata: Metadata = pageMetadata('sol-clinical-documentation');

export default function Page() {
  return <SolClinicalDocumentationContent />;
}
