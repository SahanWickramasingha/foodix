import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  async rewrites() {
    const configuredOrigin = process.env.FOODIX_API_ORIGIN?.trim();
    if (!configuredOrigin && process.env.NODE_ENV === "production") {
      throw new Error("FOODIX_API_ORIGIN must be set to the public backend URL for production builds.");
    }
    const origin = (configuredOrigin ?? "http://127.0.0.1:8081").replace(/\/+$/, "");
    return [{ source: "/api/:path*", destination: `${origin}/api/:path*` }];
  },
};

export default nextConfig;
