import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  agentRules: false,
  devIndicators: false,
  async headers() {
    return [
      "/invite/:path*",
      "/auth/:path*",
      "/login/:path*",
      "/operator/:path*",
      "/onboarding/:path*",
      "/home",
      "/clients/:path*",
    ].map((source) => ({
      source,
      headers: [
        { key: "Referrer-Policy", value: "strict-origin" },
        { key: "Cache-Control", value: "private, no-store" },
        { key: "X-Robots-Tag", value: "noindex, nofollow" },
      ],
    }));
  },
};

export default nextConfig;
