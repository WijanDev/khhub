import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { invitationMiddleware } from './middleware';
import { getWorkerEnv } from './worker-env';
import {
  acceptInvitationHandler,
  createInvitationHandler,
  getInvitationContextHandler,
  previewInvitationHandler,
} from './invitations.server';

const CreateInvitationSchema = z.object({
  email: z.email(),
  tenantId: z.string().min(1),
  membershipRole: z.enum(['coordinator', 'member']).optional(),
});

const TokenSchema = z.object({
  token: z.string().min(1),
});

const AcceptInvitationSchema = z.object({
  token: z.string().min(1),
  name: z.string().min(2).max(100).optional(),
  password: z.string().min(8).max(128).optional(),
});

export const createInvitationFn = createServerFn({ method: 'POST' })
  .middleware([invitationMiddleware])
  .validator(CreateInvitationSchema)
  .handler(async ({ data, context }) => {
    return createInvitationHandler(getWorkerEnv(), context.actor, data);
  });

export const getInvitationContextFn = createServerFn({ method: 'GET' })
  .middleware([invitationMiddleware])
  .handler(async ({ context }) => {
    return getInvitationContextHandler(getWorkerEnv(), context.actor);
  });

export const previewInvitationFn = createServerFn({ method: 'GET' })
  .validator(TokenSchema)
  .handler(async ({ data }) => previewInvitationHandler(getWorkerEnv(), data));

export const acceptInvitationFn = createServerFn({ method: 'POST' })
  .validator(AcceptInvitationSchema)
  .handler(async ({ data }) => acceptInvitationHandler(getWorkerEnv(), data));
