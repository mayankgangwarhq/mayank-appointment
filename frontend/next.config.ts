import type { NextConfig } from "next";

const PRODUCTION_API_URL = "https://mayank-appointment.onrender.com";

const configuredApiUrl =
  process.env.NEXT_PUBLIC_API_URL?.trim() ||
  process.env.VITE_API_URL?.trim() ||
  "";

const resolvedApiUrl =
  configuredApiUrl ||
  (process.env.NODE_ENV === "production" ? PRODUCTION_API_URL : "");

const nextConfig: NextConfig = {
  output: "export",
  images: {
    unoptimized: true,
  },
  poweredByHeader: false,
  reactStrictMode: true,
  env: {
    NEXT_PUBLIC_API_URL: resolvedApiUrl,
    VITE_API_URL: resolvedApiUrl,
  },
};

export default nextConfig;
