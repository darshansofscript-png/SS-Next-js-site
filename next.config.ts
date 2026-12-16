import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  turbopack: {
    rules: {
      '*.css': { loaders: ['@tailwindcss/turbopack'] },
    },
  },
  images: {
    formats: ['image/avif', 'image/webp'],
  },
  async redirects() {
    return [
      // The legacy site calls this section "Solutions"; /services is kept as an alias.
      { source: '/services', destination: '/solutions', permanent: true },
      { source: '/services/:slug', destination: '/solutions/:slug', permanent: true },
    ];
  },
};

export default nextConfig;
