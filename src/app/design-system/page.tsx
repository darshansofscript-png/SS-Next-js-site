import type { Metadata } from 'next';
import DesignSystemContent from '@/content/pages/design-system';
import { pageMetadata } from '@/lib/metadata';

export const metadata: Metadata = pageMetadata('design-system');

export default function Page() {
  return <DesignSystemContent />;
}
