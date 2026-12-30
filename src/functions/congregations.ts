import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { CreateTenantSchema } from '@/shared/validation';
import { adminMiddleware, invitationMiddleware } from './middleware';
import { getWorkerEnv } from './worker-env';
import {
  activateCongregationHandler,
  archiveCongregationHandler,
  assignCoordinatorHandler,
  createCongregationHandler,
  getCongregationAccessHandler,
  listCongregationMembersHandler,
  listCongregationsHandler,
  markCongregationElderHandler,
  replaceCoordinatorHandler,
  updateCongregationHandler,
} from './congregations.server';

const IdSchema = z.object({
  id: z.string().min(1),
});

const TenantIdSchema = z.object({
  tenantId: z.string().min(1),
});

const UpdateCongregationSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(2).max(100),
});

const AssignCoordinatorSchema = z.object({
  tenantId: z.string().min(1),
  userId: z.string().min(1),
});

const ReplaceCoordinatorSchema = z.object({
  tenantId: z.string().min(1),
  successorUserId: z.string().min(1),
});

export const listCongregationsFn = createServerFn({ method: 'GET' })
  .middleware([adminMiddleware])
  .handler(async ({ context }) =>
    listCongregationsHandler(getWorkerEnv(), {
      id: context.session.user.id,
      role: context.session.user.role ?? null,
      banned: false,
    }),
  );

export const createCongregationFn = createServerFn({ method: 'POST' })
  .middleware([adminMiddleware])
  .validator(CreateTenantSchema)
  .handler(async ({ data, context }) =>
    createCongregationHandler(
      getWorkerEnv(),
      {
        id: context.session.user.id,
        role: context.session.user.role ?? null,
        banned: false,
      },
      data,
    ),
  );

export const updateCongregationFn = createServerFn({ method: 'POST' })
  .middleware([adminMiddleware])
  .validator(UpdateCongregationSchema)
  .handler(async ({ data, context }) =>
    updateCongregationHandler(
      getWorkerEnv(),
      {
        id: context.session.user.id,
        role: context.session.user.role ?? null,
        banned: false,
      },
      data,
    ),
  );

export const archiveCongregationFn = createServerFn({ method: 'POST' })
  .middleware([adminMiddleware])
  .validator(IdSchema)
  .handler(async ({ data, context }) =>
    archiveCongregationHandler(
      getWorkerEnv(),
      {
        id: context.session.user.id,
        role: context.session.user.role ?? null,
        banned: false,
      },
      data,
    ),
  );

export const markCongregationElderFn = createServerFn({ method: 'POST' })
  .middleware([adminMiddleware])
  .validator(AssignCoordinatorSchema)
  .handler(async ({ data, context }) =>
    markCongregationElderHandler(
      getWorkerEnv(),
      {
        id: context.session.user.id,
        role: context.session.user.role ?? null,
        banned: false,
      },
      data,
    ),
  );

export const assignCoordinatorFn = createServerFn({ method: 'POST' })
  .middleware([adminMiddleware])
  .validator(AssignCoordinatorSchema)
  .handler(async ({ data, context }) =>
    assignCoordinatorHandler(
      getWorkerEnv(),
      {
        id: context.session.user.id,
        role: context.session.user.role ?? null,
        banned: false,
      },
      data,
    ),
  );

export const listCongregationMembersFn = createServerFn({ method: 'GET' })
  .middleware([adminMiddleware])
  .validator(TenantIdSchema)
  .handler(async ({ data, context }) =>
    listCongregationMembersHandler(
      getWorkerEnv(),
      {
        id: context.session.user.id,
        role: context.session.user.role ?? null,
        banned: false,
      },
      data,
    ),
  );

export const activateCongregationFn = createServerFn({ method: 'POST' })
  .middleware([invitationMiddleware])
  .validator(TenantIdSchema)
  .handler(async ({ data, context }) =>
    activateCongregationHandler(getWorkerEnv(), context.actor, data),
  );

export const replaceCoordinatorFn = createServerFn({ method: 'POST' })
  .middleware([invitationMiddleware])
  .validator(ReplaceCoordinatorSchema)
  .handler(async ({ data, context }) =>
    replaceCoordinatorHandler(getWorkerEnv(), context.actor, data),
  );

export const getCongregationAccessFn = createServerFn({ method: 'GET' })
  .middleware([invitationMiddleware])
  .handler(async ({ context }) => getCongregationAccessHandler(getWorkerEnv(), context.actor));

export const listOwnCongregationMembersFn = createServerFn({ method: 'GET' })
  .middleware([invitationMiddleware])
  .validator(TenantIdSchema)
  .handler(async ({ data, context }) =>
    listCongregationMembersHandler(getWorkerEnv(), context.actor, data),
  );
