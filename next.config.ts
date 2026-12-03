import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Haunt is a live, per-user app (auth, SSE streams, browser runs), so every
  // dashboard route is request-time anyway. Cache Components stays off to keep
  // server code straightforward; see vault/Decisions/ADR-003.
  cacheComponents: false,
  serverExternalPackages: ["playwright", "playwright-core"],
  // The dev badge would show up in ghost screenshots (they noticed it), so keep it off.
  devIndicators: false,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  images: { formats: ["image/avif", "image/webp"] },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
    ];
  },
};

export default nextConfig;
