import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  images: {
    unoptimized: true,
  },
  outputFileTracingIncludes: {
    "/api/**": ["./data/**/*"],
    "/": ["./data/**/*"],
  },
};

export default nextConfig;

