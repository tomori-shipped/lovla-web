import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["@napi-rs/canvas"],
  // The print step draws pages on the server, so it needs the book fonts and stickers next to it.
  outputFileTracingIncludes: { "/api/shop/**": ["./public/shop/fonts/*", "./public/shop/stickers/*"] },
};

export default nextConfig;
