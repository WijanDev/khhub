import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import {
  AddUserToTenantSchema,
  UpdateUserRoleSchema,
  UpdateUserSchema,
} from '@/shared/validation';
import { adminMiddleware } from './middleware';
import { getWorkerEnv } from './worker-env';
import {
  addUserToTenantHandler,
  deleteUserHandler,
  getUserHandler,
  listUsersHandler,
  purgeUsersCacheHandler,
  removeUserFromTenantHandler,
  updateUserHandler,
  updateUserRoleHandler,
} from './users.server';

const IdSchema = z.object({
  id: z.string().min(1),
});

const UserTenantSchema = z.object({
  id: z.string().min(1),
  tenantId: z.string().min(1),
});

export const listUsers = createServerFn({ method: 'GET' })
  .middleware([adminMiddleware])
  .handler(async () => listUsersHandler(getWorkerEnv()));

export const getUser = createServerFn({ method: 'GET' })
  .inputValidator(IdSchema)
  .middleware([adminMiddleware])
  .handler(async ({ data }) => getUserHandler(getWorkerEnv(), data));

export const updateUser = createServerFn({ method: 'POST' })
  .inputValidator(IdSchema.merge(UpdateUserSchema))
  .middleware([adminMiddleware])
  .handler(async ({ data }) => updateUserHandler(getWorkerEnv(), data));

export const deleteUser = createServerFn({ method: 'POST' })
  .inputValidator(IdSchema)
  .middleware([adminMiddleware])
  .handler(async ({ data }) => deleteUserHandler(getWorkerEnv(), data));

export const addUserToTenant = createServerFn({ method: 'POST' })
  .inputValidator(IdSchema.merge(AddUserToTenantSchema))
  .middleware([adminMiddleware])
  .handler(async ({ data }) => addUserToTenantHandler(getWorkerEnv(), data));

export const updateUserRole = createServerFn({ method: 'POST' })
  .inputValidator(UserTenantSchema.merge(UpdateUserRoleSchema))
  .middleware([adminMiddleware])
  .handler(async ({ data }) => updateUserRoleHandler(getWorkerEnv(), data));

export const removeUserFromTenant = createServerFn({ method: 'POST' })
  .inputValidator(UserTenantSchema)
  .middleware([adminMiddleware])
  .handler(async ({ data }) => removeUserFromTenantHandler(getWorkerEnv(), data));

export const purgeUsersCache = createServerFn({ method: 'POST' })
  .middleware([adminMiddleware])
  .handler(async () => purgeUsersCacheHandler(getWorkerEnv()));
