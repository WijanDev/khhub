import { getStartAuth } from '@/server/auth/better-auth';
import type { Env } from '@/server/env';
import { isGlobalAdminRole } from '@/shared/types/roles';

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

  if (!isGlobalAdminRole(session.user.role)) {
    throw new Error('Forbidden: admin required');
  }

  return session;
}
