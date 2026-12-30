import { assertLeftoverTenantUpdate } from '@/server/congregations/congregations';
import { getTenantsUseCases } from '@/server/tenants/tenants-use-cases';
import type { Env } from '@/server/env';
import type {
  CreateConnectionInput,
  CreateTenantInput,
  UpdateConnectionInput,
  UpdateTenantInput,
} from '@/shared/validation';
import { omitConnectionString, omitTenantConnectionStrings } from './redact';
import { toJsonSafe } from './serialize';

export async function listTenantsHandler(env: Env) {
  const tenants = await getTenantsUseCases(env).getAllTenants.execute();
  return toJsonSafe({ tenants });
}

export async function getTenantHandler(env: Env, data: { id: string }) {
  const tenant = await getTenantsUseCases(env).getTenantById.execute(data.id);
  if (!tenant) {
    throw new Error('Tenant not found');
  }
  return toJsonSafe({
    tenant: omitTenantConnectionStrings(
      tenant as typeof tenant & { connections?: Array<{ connectionString?: string }> },
    ),
  });
}

export async function createTenantHandler(env: Env, data: CreateTenantInput) {
  const tenant = await getTenantsUseCases(env).createTenant.execute(data);
  return toJsonSafe({ message: 'Tenant created', tenant });
}

export async function updateTenantHandler(
  env: Env,
  data: { id: string; status?: string } & UpdateTenantInput,
) {
  const { id, status, ...update } = data;
  assertLeftoverTenantUpdate({ status });
  const tenant = await getTenantsUseCases(env).updateTenant.execute(id, update);
  if (!tenant) {
    throw new Error('Tenant not found');
  }
  return toJsonSafe({ message: 'Tenant updated', tenant });
}

export function deleteTenantHandler(_env: Env, _data: { id: string }): Promise<never> {
  return Promise.reject(new Error('Congregations are archived, not deleted'));
}

export async function listTenantConnectionsHandler(env: Env, data: { id: string }) {
  const connections = await getTenantsUseCases(env).getConnections.execute(data.id);
  return toJsonSafe({
    connections: connections.map((connection) => omitConnectionString(connection)),
  });
}

export async function createTenantConnectionHandler(
  env: Env,
  data: { id: string } & CreateConnectionInput,
) {
  const connection = await getTenantsUseCases(env).createConnection.execute({
    tenantId: data.id,
    name: data.name,
    dbType: data.db_type,
    connectionString: data.connection_string,
    isPrimary: data.is_primary || false,
  });
  return toJsonSafe({
    message: 'Connection added',
    connection: omitConnectionString(connection),
  });
}

export async function updateTenantConnectionHandler(
  env: Env,
  data: { id: string; connectionId: string } & UpdateConnectionInput,
) {
  const update: Record<string, unknown> = {};
  if (data.name) update.name = data.name;
  if (data.connection_string) update.connectionString = data.connection_string;
  if (data.is_primary !== undefined) update.isPrimary = data.is_primary;
  if (data.status) update.status = data.status;

  const connection = await getTenantsUseCases(env).updateConnection.execute(
    data.id,
    data.connectionId,
    update,
  );
  if (!connection) {
    throw new Error('Connection not found');
  }
  return toJsonSafe({
    message: 'Connection updated',
    connection: omitConnectionString(connection),
  });
}

export async function deleteTenantConnectionHandler(
  env: Env,
  data: { id: string; connectionId: string },
) {
  const connection = await getTenantsUseCases(env).deleteConnection.execute(
    data.id,
    data.connectionId,
  );
  if (!connection) {
    throw new Error('Connection not found');
  }
  return toJsonSafe({
    message: 'Connection deleted',
    connection: omitConnectionString(connection),
  });
}
