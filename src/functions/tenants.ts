import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import {
  CreateConnectionSchema,
  CreateTenantSchema,
  UpdateConnectionSchema,
  UpdateTenantSchema,
} from '@/shared/validation';
import { adminMiddleware } from './middleware';
import { getWorkerEnv } from './worker-env';
import {
  createTenantConnectionHandler,
  createTenantHandler,
  deleteTenantConnectionHandler,
  deleteTenantHandler,
  getTenantHandler,
  listTenantConnectionsHandler,
  listTenantsHandler,
  updateTenantConnectionHandler,
  updateTenantHandler,
} from './tenants.server';

const IdSchema = z.object({
  id: z.string().min(1),
});

const ConnectionIdSchema = z.object({
  id: z.string().min(1),
  connectionId: z.string().min(1),
});

export const listTenants = createServerFn({ method: 'GET' })
  .middleware([adminMiddleware])
  .handler(async () => listTenantsHandler(getWorkerEnv()));

export const getTenant = createServerFn({ method: 'GET' })
  .validator(IdSchema)
  .middleware([adminMiddleware])
  .handler(async ({ data }) => getTenantHandler(getWorkerEnv(), data));

export const createTenant = createServerFn({ method: 'POST' })
  .validator(CreateTenantSchema)
  .middleware([adminMiddleware])
  .handler(async ({ data }) => createTenantHandler(getWorkerEnv(), data));

export const updateTenant = createServerFn({ method: 'POST' })
  .validator(z.strictObject({ ...IdSchema.shape, ...UpdateTenantSchema.shape }))
  .middleware([adminMiddleware])
  .handler(async ({ data }) => updateTenantHandler(getWorkerEnv(), data));

export const deleteTenant = createServerFn({ method: 'POST' })
  .validator(IdSchema)
  .middleware([adminMiddleware])
  .handler(async ({ data }) => deleteTenantHandler(getWorkerEnv(), data));

export const listTenantConnections = createServerFn({ method: 'GET' })
  .validator(IdSchema)
  .middleware([adminMiddleware])
  .handler(async ({ data }) => listTenantConnectionsHandler(getWorkerEnv(), data));

export const createTenantConnection = createServerFn({ method: 'POST' })
  .validator(IdSchema.extend(CreateConnectionSchema.shape))
  .middleware([adminMiddleware])
  .handler(async ({ data }) => createTenantConnectionHandler(getWorkerEnv(), data));

export const updateTenantConnection = createServerFn({ method: 'POST' })
  .validator(ConnectionIdSchema.extend(UpdateConnectionSchema.shape))
  .middleware([adminMiddleware])
  .handler(async ({ data }) => updateTenantConnectionHandler(getWorkerEnv(), data));

export const deleteTenantConnection = createServerFn({ method: 'POST' })
  .validator(ConnectionIdSchema)
  .middleware([adminMiddleware])
  .handler(async ({ data }) => deleteTenantConnectionHandler(getWorkerEnv(), data));
