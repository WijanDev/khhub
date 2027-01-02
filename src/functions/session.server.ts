import { getStartAuth } from '@/server/auth/better-auth';
import type { Env } from '@/server/env';

export async function readStartSession(env: Env, request: Request, headers: Headers) {
  const session = await getStartAuth(env, request.url).api.getSession({ headers });
  return session ?? null;
}
