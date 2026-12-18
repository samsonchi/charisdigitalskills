/** @type {import('next').NextConfig} */
const nextConfig = {
  // Keep shared bootcamp links on the same page as the campaign homepage.
  async rewrites() {
    return [
      { source: '/bootcamp.html', destination: '/index.html' },
      { source: '/bootcamp', destination: '/index.html' },
    ];
  },

  // Enable static generation for catch-all routes
  staticPageGenerationTimeout: 120,
  
  // Configure asset handling
  onDemandEntries: {
    maxInactiveAge: 60 * 1000,
    pagesBufferLength: 5,
  },

  // Suppress warnings about static imports
  webpack: (config, { isServer }) => {
    return config;
  },
};

module.exports = nextConfig;
