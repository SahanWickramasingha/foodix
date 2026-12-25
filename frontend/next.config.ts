import type { NextConfig } from "next";

const nextConfig = (phase:string):NextConfig => ({
  distDir: phase === "phase-development-server" ? ".next" : ".next-production",
  reactStrictMode: true,
  async rewrites() {
    const origin = process.env.FOODIX_API_ORIGIN ?? "http://127.0.0.1:8081";
    return [{ source: "/api/:path*", destination: origin + "/api/:path*" }];
  },
});

export default nextConfig;
