/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  typescript: { ignoreBuildErrors: false },
  // Lets CI or a local check build into a separate folder without touching a running dev server.
  distDir: process.env.NEXT_DIST_DIR || '.next',
};

module.exports = nextConfig;
