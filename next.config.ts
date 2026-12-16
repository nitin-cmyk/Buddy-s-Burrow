import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The certificate route reads these from disk at runtime; make sure they're
  // shipped with the serverless function.
  outputFileTracingIncludes: {
    "/api/certificates/[courseId]": [
      "./src/assets/fonts/Spectral-Regular.ttf",
      "./public/certificate-template.png",
    ],
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "yilyextczirtxzslnuhx.supabase.co",
      },
    ],
  },
};

export default nextConfig;