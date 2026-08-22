/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'api-rathorebuildmart-backend.shreekakajimasale.com',
        pathname: '/public/uploads/**',
      },
      {
        protocol: 'https',
        hostname: 'cdn.example.com',
        pathname: '/images/**',
      },
    ],
  },
  typescript: {
    // 👇 Ignore TypeScript errors during `next build`
    ignoreBuildErrors: true,
  },
  reactStrictMode: false,
};

export default nextConfig;
