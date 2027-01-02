import {
  createPublisher,
  linkPublisherLogin,
  listPublisherLogins,
  listPublishers,
  markPublisherInactive,
  unlinkPublisherLogin,
  updatePublisher,
  type PublisherActor,
} from '@/server/publishers/publishers';
import { createD1PublisherClient } from '@/server/publishers/sql';
import type { Env } from '@/server/env';
import { toJsonSafe } from './serialize';

export async function listPublishersHandler(
  env: Env,
  actor: PublisherActor,
  data: { tenantId?: string },
) {
  const publishers = await listPublishers(createD1PublisherClient(env.DB), actor, data);
  return toJsonSafe({ publishers });
}

export async function createPublisherHandler(
  env: Env,
  actor: PublisherActor,
  data: {
    tenantId?: string;
    displayName: string;
    email?: string | null;
    phone?: string | null;
    notes?: string | null;
  },
) {
  const publisher = await createPublisher(createD1PublisherClient(env.DB), actor, data);
  return toJsonSafe({ publisher });
}

export async function updatePublisherHandler(
  env: Env,
  actor: PublisherActor,
  data: {
    tenantId?: string;
    id: string;
    displayName?: string;
    email?: string | null;
    phone?: string | null;
    notes?: string | null;
  },
) {
  const publisher = await updatePublisher(createD1PublisherClient(env.DB), actor, data);
  return toJsonSafe({ publisher });
}

export async function markPublisherInactiveHandler(
  env: Env,
  actor: PublisherActor,
  data: { tenantId?: string; id: string },
) {
  const publisher = await markPublisherInactive(createD1PublisherClient(env.DB), actor, data);
  return toJsonSafe({ publisher });
}

export async function linkPublisherLoginHandler(
  env: Env,
  actor: PublisherActor,
  data: { tenantId?: string; publisherId: string; userId: string },
) {
  const publisher = await linkPublisherLogin(createD1PublisherClient(env.DB), actor, data);
  return toJsonSafe({ publisher });
}

export async function unlinkPublisherLoginHandler(
  env: Env,
  actor: PublisherActor,
  data: { tenantId?: string; publisherId: string },
) {
  const publisher = await unlinkPublisherLogin(createD1PublisherClient(env.DB), actor, data);
  return toJsonSafe({ publisher });
}

export async function listPublisherLoginsHandler(
  env: Env,
  actor: PublisherActor,
  data: { tenantId?: string },
) {
  const logins = await listPublisherLogins(createD1PublisherClient(env.DB), actor, data);
  return toJsonSafe({ logins });
}
