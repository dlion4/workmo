import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Arena previews are served from a different host than the development server.
  allowedDevOrigins: ["*.e2b.app"],
};

export default nextConfig;
