import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Exposes the public Supabase values to browser code. Never add SUPABASE_SECRET_KEY here.
  env: {
    SUPABASE_URL: process.env.SUPABASE_URL ?? "",
    SUPABASE_PUBLISHABLE_KEY: process.env.SUPABASE_PUBLISHABLE_KEY ?? "",
  },
};

export default nextConfig;
