import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "export",
  images: {
    unoptimized: true,
  },
  typescript: {
    // This tells Render to ignore TypeScript errors during build
    ignoreBuildErrors: true,
  },
  eslint: {
    // This tells Render to ignore ESLint errors during build
    ignoreDuringBuilds: true,
  },
};

export default nextConfig;
