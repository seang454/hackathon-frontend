import type { NextConfig } from 'next';
import path from 'node:path';

const nextConfig: NextConfig = {
  output: 'standalone',
  // The repo root has its own package-lock.json (run-both scripts); keep Next scoped to this folder.
  outputFileTracingRoot: path.join(__dirname),
};

export default nextConfig;
