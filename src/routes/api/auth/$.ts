import { env } from 'cloudflare:workers';
import { createFileRoute } from '@tanstack/react-router';
import { getStartAuth } from '@/server/auth/better-auth';
import type { Env } from '@/server/env';

async function handleAuthRequest({ request }: { request: Request }) {
  const auth = getStartAuth(env as unknown as Env, request.url);
  return auth.handler(request);
}

export const Route = createFileRoute('/api/auth/$')({
  server: {
    handlers: {
      GET: handleAuthRequest,
      POST: handleAuthRequest,
    },
  },
});
