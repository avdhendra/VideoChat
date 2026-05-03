import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */

  async redirects() {
    return [
      {
        source: "/",         // when user visits root URL
        destination: "/login", // redirect to sign-in page
        permanent: false,    // false = 307 redirect, change to true for SEO
        
      },
    ];
  },
};

export default nextConfig;
