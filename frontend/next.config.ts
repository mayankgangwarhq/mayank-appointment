import type { NextConfig } from "next";

const apiUrl =
  process.env.VITE_API_URL?.trim() ||
  process.env.NEXT_PUBLIC_API_URL?.trim() ||
  "";

const nextConfig: NextConfig = {
  output: "export",
  images: {
    unoptimized: true,
  },
  poweredByHeader: false,
  reactStrictMode: true,
  env: {
    VITE_API_URL: apiUrl,
    NEXT_PUBLIC_API_URL: apiUrl,
  },
};

export default nextConfig;
