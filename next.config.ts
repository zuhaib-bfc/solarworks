import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // Only the Docker image uses the standalone server; `pnpm start` needs the normal build.
  output: process.env.BUILD_STANDALONE ? "standalone" : undefined,
};

export default nextConfig;
