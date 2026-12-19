import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Site analytics is sent through our own domain (see public/app-track.js).
  skipTrailingSlashRedirect: true,
  async rewrites() {
    return [
      {
        source: "/t-relay/static/:path*",
        destination: "https://us-assets.i.posthog.com/static/:path*",
      },
      {
        source: "/t-relay/:path*",
        destination: "https://us.i.posthog.com/:path*",
      },
    ];
  },
};

export default nextConfig;
