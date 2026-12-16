import type { Metadata } from 'next';
import ContactContent from '@/content/pages/contact';
import { pageMetadata } from '@/lib/metadata';

export const metadata: Metadata = pageMetadata('contact');

export default function Page() {
  return <ContactContent />;
}
