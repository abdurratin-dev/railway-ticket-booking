import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // Workspace package consumed as TypeScript source (apps/web imports @railway/contracts).
  transpilePackages: ['@railway/contracts'],
};

export default nextConfig;
