import { getStartAuth } from '@/server/auth/better-auth';
import type { Env } from '@/server/env';

export async function requireAdminSession(env: Env, request: Request) {
  const session = await getStartAuth(env, request.url).api.getSession({
    headers: request.headers,
  });

  if (!session) {
    throw new Error('Unauthorized');
  }

  if (session.user.banned === true) {
    throw new Error('Forbidden: banned');
  }

  if (session.user.role !== 'admin') {
    throw new Error('Forbidden: admin required');
  }

  return session;
}
