import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // A integração de IA usa dependências opcionais resolvidas pelo Node.
  serverExternalPackages: ["@langchain/core", "@langchain/google", "@langchain/groq", "langsmith"],
  cacheComponents: true,
  partialPrefetching: true,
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
