import type { NextRequest } from 'next/server';

const BACKEND_ORIGIN = (process.env.BACKEND_ORIGIN ?? 'https://backend-weather.seang.shop').replace(/\/$/, '');

export const dynamic = 'force-dynamic';

async function proxy(request: NextRequest, context: { params: Promise<{ path: string[] }> }) {
  const { path } = await context.params;
  const search = request.nextUrl.search;
  const targetUrl = `${BACKEND_ORIGIN}/api/v1/${path.join('/')}${search}`;

  const headers = new Headers();
  for (const key of ['accept', 'authorization', 'content-type', 'accept-language']) {
    const val = request.headers.get(key);
    if (val) headers.set(key, val);
  }

  const init: RequestInit & { duplex?: 'half' } = {
    method: request.method,
    headers,
    cache: 'no-store',
  };

  if (request.method !== 'GET' && request.method !== 'HEAD') {
    init.body = request.body;
    init.duplex = 'half';
  }

  const upstream = await fetch(targetUrl, init);

  const responseHeaders = new Headers();
  for (const key of ['content-type', 'content-disposition', 'cache-control', 'x-accel-buffering']) {
    const val = upstream.headers.get(key);
    if (val) responseHeaders.set(key, val);
  }

  return new Response(upstream.body, {
    status: upstream.status,
    statusText: upstream.statusText,
    headers: responseHeaders,
  });
}

export const GET = proxy;
export const POST = proxy;
export const PUT = proxy;
export const PATCH = proxy;
export const DELETE = proxy;
