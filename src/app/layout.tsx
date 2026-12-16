import type { Metadata, Viewport } from 'next';
import { Plus_Jakarta_Sans } from 'next/font/google';
import type { ReactNode } from 'react';
import './globals.css';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import HeroAura from '@/components/effects/HeroAura';
import IntroOverlay from '@/components/effects/IntroOverlay';
import ScrollReveal from '@/components/effects/ScrollReveal';
import Parallax from '@/components/effects/Parallax';
import CardGlow from '@/components/effects/CardGlow';
import BackToTop from '@/components/ui/BackToTop';
import { BOOT_SCRIPT } from '@/lib/theme';
import { SITE_DESCRIPTION, SITE_NAME, SITE_URL } from '@/lib/metadata';

const jakarta = Plus_Jakarta_Sans({
  subsets: ['latin', 'latin-ext'],
  weight: ['400', '500', '600', '700', '800'],
  display: 'swap',
  variable: '--font-jakarta',
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: 'SOFSCRIPT · Hospital software since 1996', template: '%s · SOFSCRIPT' },
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  openGraph: { type: 'website', siteName: SITE_NAME, locale: 'en_IN' },
  other: { 'page-type': 'software', 'site-kind': 'software' },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#FFFFFF' },
    { media: '(prefers-color-scheme: dark)', color: '#0C0F18' },
  ],
};

const ORGANIZATION = {
  '@context': 'https://schema.org',
  '@type': 'Organization',
  name: 'Sofscript Systems & Services Ltd.',
  url: 'https://www.sofscript.com',
  foundingDate: '1996',
  telephone: '+91 22 4019 2626',
  email: 'info@sofscript.com',
  address: {
    '@type': 'PostalAddress',
    streetAddress: 'Park-Side Road, Vikhroli West',
    addressLocality: 'Mumbai',
    addressRegion: 'Maharashtra',
    addressCountry: 'IN',
  },
  sameAs: [
    'https://www.linkedin.com/company/sofscript-systems-and-services-ltd/',
    'https://www.facebook.com/careworkshmis/',
    'https://www.instagram.com/sofscript_systems/',
  ],
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    // data-scroll-behavior: Next turns smooth scrolling off during route changes, so a new
    // page starts at the top instantly while in-page anchor links still glide
    <html lang="en-IN" data-type="software" data-scroll-behavior="smooth" className={jakarta.variable} suppressHydrationWarning>
      <head>
        {/* theme + .js before first paint (no theme flash) */}
        <script dangerouslySetInnerHTML={{ __html: BOOT_SCRIPT }} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ORGANIZATION) }} />
      </head>
      <body>
        <IntroOverlay />
        <HeroAura />
        <a className="absolute left-4 -top-15 z-100 bg-interactive-primary-default bg-none text-interactive-primary-text py-2.5 px-4 rounded-md font-semibold no-underline [transition:top_var(--dur-fast)] focus:top-3" href="#main">
          Skip to content
        </a>
        <Header />
        {/* tabIndex -1: the skip link moves focus here (not just the scroll position); no ring on the whole page */}
        <main id="main" tabIndex={-1} className="focus:outline-none focus:shadow-none">
          {children}
        </main>
        <Footer />
        <BackToTop />
        <ScrollReveal />
        <Parallax />
        <CardGlow />
      </body>
    </html>
  );
}
