import { getStartAuth } from '@/server/auth/better-auth';
import type { Env } from '@/server/env';

export interface InvitationActor {
  id: string;
  role: string | null;
  banned: boolean;
}

export async function requireInvitationActor(
  env: Env,
  request: Request,
): Promise<InvitationActor> {
  const session = await getStartAuth(env, request.url).api.getSession({
    headers: request.headers,
  });

  if (!session) {
    throw new Error('Unauthorized');
  }

  if (session.user.banned === true) {
    throw new Error('Forbidden: banned');
  }

  return {
    id: session.user.id,
    role: session.user.role ?? null,
    banned: false,
  };
}
