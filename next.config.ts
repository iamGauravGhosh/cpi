/**
 * Validate env at build/dev time. Use `SKIP_ENV_VALIDATION=1` to skip.
 */
import "./src/lib/env";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  allowedDevOrigins: ["127.0.0.1"],
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "assets.aceternity.com",
      },
    ],
  },
};

export default nextConfig;
