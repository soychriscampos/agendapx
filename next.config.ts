import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    localPatterns: [
      {
        pathname: "/logo.png",
        search: "?v=2",
      },
    ],
  },
  async headers() {
    const privatePathPatterns = [
      '/login',
      '/master/:path*',
      '/app/:path*',
      '/api/:path*',
      '/auth/:path*',
      '/onboarding',
      '/confirmation/:path*',
      '/deposit/:path*',
      '/privacy',
      '/terms',
      '/data-deletion',
    ]
    const rules = privatePathPatterns.map((source) => ({
      source,
      headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }],
    }))

    if (process.env.VERCEL_ENV === 'preview' || process.env.NODE_ENV !== 'production') {
      rules.push({ source: '/:path*', headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }] })
    }

    return rules
  },
};

export default nextConfig;
