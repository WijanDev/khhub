import { getStartAuth } from '@/server/auth/better-auth';
import type { AuthSession, Env } from '@/server/env';

export type StorageSession = {
  user: {
    id: string;
    role?: string | null;
    banned?: boolean | null;
  };
  session?: { id: string };
};

export async function requireStorageSession(env: Env, request: Request): Promise<StorageSession> {
  const session = (await getStartAuth(env, request.url).api.getSession({
    headers: request.headers,
  })) as AuthSession | StorageSession | null;

  if (!session) {
    throw new Error('Unauthorized');
  }

  if (session.user.banned === true) {
    throw new Error('Forbidden: banned');
  }

  return session;
}

export function requireAdminSessionUser(session: StorageSession): void {
  if (session.user.role !== 'admin') {
    throw new Error('Forbidden: admin required');
  }
}

export function requireAvatarWrite(session: StorageSession, userId: string): void {
  if (session.user.role === 'admin' || session.user.id === userId) {
    return;
  }
  throw new Error('Forbidden: owner or admin required');
}

export function authErrorResponse(error: unknown): Response {
  const message = error instanceof Error ? error.message : 'Unauthorized';
  if (message === 'Unauthorized') {
    return Response.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (message.startsWith('Forbidden')) {
    return Response.json({ error: message }, { status: 403 });
  }
  return Response.json({ error: 'Unauthorized' }, { status: 401 });
}
