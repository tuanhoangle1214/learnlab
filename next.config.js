/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  images: {
    domains: ['localhost'],
  },
  webpack: (config, { isServer }) => {
    if (!isServer) {
      config.resolve.fallback = {
        ...config.resolve.fallback,
        fs: false,
        path: false,
        crypto: false,
      };
    }
    // Fix for bcryptjs in Next.js
    config.externals = config.externals || [];
    if (isServer) {
      config.externals.push('bcryptjs');
    }
    return config;
  },
};

module.exports = nextConfig;