import type { NextConfig } from "next";

/**
 * Static export for GitHub Pages: `npm run build` writes plain files to ./out.
 * NEXT_PUBLIC_BASE_PATH is the repo name when served from user.github.io/<repo>
 * (the deploy workflow sets it); leave it empty for local dev or a custom domain.
 */
const basePath = process.env.NEXT_PUBLIC_BASE_PATH || undefined;

const nextConfig: NextConfig = {
  output: "export",
  basePath,
  trailingSlash: true,
  images: { unoptimized: true },
  allowedDevOrigins: ["192.168.*.*", "10.*.*.*", "*.local"],
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
