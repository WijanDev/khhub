import { createEmailServiceFromEnv } from '@/server/email/service';
import {
  acceptInvitation,
  createInvitation,
  getInvitationContext,
  previewInvitation,
} from '@/server/invitations/invitations';
import { createD1InvitationClient } from '@/server/invitations/sql';
import type { Env } from '@/server/env';
import type { InvitationActor } from './invitations-auth';
import { toJsonSafe } from './serialize';

export async function createInvitationHandler(
  env: Env,
  actor: InvitationActor,
  data: { email: string; tenantId: string; membershipRole?: 'coordinator' | 'member' },
) {
  const invitation = await createInvitation(
    createD1InvitationClient(env.DB),
    createEmailServiceFromEnv(env),
    {
      actor,
      email: data.email,
      tenantId: data.tenantId,
      membershipRole: data.membershipRole,
      webAppUrl: env.WEB_APP_URL || 'http://localhost:3000',
    },
  );
  return toJsonSafe({ invitation });
}

export async function getInvitationContextHandler(env: Env, actor: InvitationActor) {
  const context = await getInvitationContext(createD1InvitationClient(env.DB), actor);
  return toJsonSafe(context);
}

export async function previewInvitationHandler(env: Env, data: { token: string }) {
  const invitation = await previewInvitation(createD1InvitationClient(env.DB), data.token);
  return toJsonSafe({ invitation });
}

export async function acceptInvitationHandler(
  env: Env,
  data: { token: string; name?: string; password?: string },
) {
  const accepted = await acceptInvitation(createD1InvitationClient(env.DB), data);
  return toJsonSafe({ accepted });
}
