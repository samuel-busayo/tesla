import type { NextConfig } from "next";
import path from "path";

const nextConfig: NextConfig = {
  turbopack: {
    root: path.resolve(__dirname, "../.."),
  },
  experimental: {
    externalDir: true,
  },
  async rewrites() {
    const upstream = process.env.API_UPSTREAM_URL?.replace(/\/+$/, "");
    if (!upstream) return [];

    return [
      {
        source: "/api/v1/:path*",
        destination: `${upstream}/api/v1/:path*`,
      },
      {
        source: "/health",
        destination: `${upstream}/health`,
      },
      {
        source: "/health/:path*",
        destination: `${upstream}/health/:path*`,
      },
    ];
  },
};

export default nextConfig;
