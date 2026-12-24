import type { NextConfig } from "next";

/** iPhones and Android phones; tablets and computers keep the wide page. */
const PHONE = { type: "header" as const, key: "user-agent", value: ".*(?:iPhone|iPod|Android.*Mobile).*" };

const nextConfig: NextConfig = {
  /** The same address, another page: phones are given /m. */
  async rewrites() {
    return {
      beforeFiles: ["/", "/scroll"].map((source) => ({ source, has: [PHONE], destination: "/m" })),
      afterFiles: [],
      fallback: [],
    };
  },
  async headers() {
    return [
      {
        source: "/media/images/:path*.avif",
        headers: [{ key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800" }],
      },
      {
        source: "/media/generated/:path*.avif",
        headers: [{ key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800" }],
      },
    ];
  },
};

export default nextConfig;
