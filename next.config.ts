import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // App 100% dinámica (sesiones y agenda en tiempo real): no usamos Cache Components.
  cacheComponents: false,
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
