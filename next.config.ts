import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "export",
  images: { unoptimized: true },
  trailingSlash: true,
  experimental: {
    // Keep agent security-upgrade nudges scoped; same-major patch only.
    agentUpgrade: "security",
  },
};

export default nextConfig;
