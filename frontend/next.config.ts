import type { NextConfig } from 'next';
import path from 'node:path';

const nextConfig: NextConfig = {
  // The repo root has its own package-lock.json (run-both scripts); keep Next scoped to this folder.
  outputFileTracingRoot: path.join(__dirname),
  // Next's "N" button (development only) goes bottom-right, where the phone tab bar leaves it a gap (see AppShell).
  devIndicators: { position: 'bottom-right' },
  async rewrites() {
    const apiUrl = (process.env.WFC_AUTH_API_URL ?? process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000/api/v1').replace(/\/$/, '');
    return [
      { source: '/auth-api/session', destination: `${apiUrl}/auth/session` },
      { source: '/auth-api/telegram', destination: `${apiUrl}/auth/telegram` },
      { source: '/auth-api/logout', destination: `${apiUrl}/auth/logout` },
    ];
  },
};

export default nextConfig;
