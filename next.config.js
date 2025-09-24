/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  swcMinify: true,
  
  // Disable static generation for problematic pages
  experimental: {
    esmExternals: true,
  },
  
  // Skip static generation for pages with client-side dependencies
  exportPathMap: async function(defaultPathMap) {
    const pathMap = { ...defaultPathMap };
    // Remove problematic pages from static generation
    delete pathMap['/import'];
    delete pathMap['/monthly-summary'];
    delete pathMap['/payments-new'];
    return pathMap;
  },
  
  // Configure rewrites for API routes
  async rewrites() {
    return [
      {
        source: '/api/:path*',
        destination: '/api/:path*',
      },
    ];
  },
  
  serverRuntimeConfig: {
    // Will only be available on the server side
    DATABASE_PATH: require('path').join(process.cwd(), 'tahsilat_data.db')
  },
  
  publicRuntimeConfig: {
    // Will be available on both server and client
    API_URL: process.env.API_URL
  },
  
  // Webpack configuration to handle dependencies
  webpack: (config, { isServer }) => {
    if (!isServer) {
      config.resolve.fallback = {
        ...config.resolve.fallback,
        fs: false,
        net: false,
        tls: false,
      };
    }
    return config;
  }
};

module.exports = nextConfig;