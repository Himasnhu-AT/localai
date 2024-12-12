import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  webpack: (config) => {
    config.resolve.alias["pdfjs-dist/build/pdf"] = "pdfjs-dist/build/pdf.js";
    return config;
  },
};

export default nextConfig;
