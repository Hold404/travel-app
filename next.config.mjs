import path from "node:path";

/** @type {import('next').NextConfig} */
const nextConfig = {
  allowedDevOrigins: ["127.0.0.1"],
  reactStrictMode: true,
  outputFileTracingRoot: path.resolve(".")
};

export default nextConfig;
