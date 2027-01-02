import { isGlobalAdminRole, isTenantCoordinatorRole } from '../../shared/types/roles';
import { isValidEmail, sqlText } from '../sql-text';
import { resolveCurrentTenant } from '../tenancy/current-tenant';
import { createTenantScopedData } from '../tenancy/tenant-data';
import type { PublisherSqlClient } from './sql';

export type PublisherStatus = 'active' | 'inactive';

export interface PublisherActor {
  id: string;
  role: string | null;
  banned: boolean;
}

export interface PublisherRecord {
  id: string;
  tenantId: string;
  displayName: string;
  email: string | null;
  phone: string | null;
  notes: string | null;
  linkedUserId: string | null;
  status: PublisherStatus;
  createdAt: string;
  updatedAt: string;
}

export interface PublisherLoginOption {
  userId: string;
  name: string;
  email: string;
}

const PUBLISHER_COLUMNS = [
  'id',
  'tenant_id',
  'display_name',
  'email',
  'phone',
  'notes',
  'linked_user_id',
  'status',
  'created_at',
  'updated_at',
];

export async function listPublishers(
  client: PublisherSqlClient,
  actor: PublisherActor | null,
  input: { tenantId?: string } = {},
): Promise<PublisherRecord[]> {
  const tenantId = await requirePublisherMaintainer(client, actor, input.tenantId);
  const result = await createTenantScopedData(client, tenantId).select({
    table: 'publishers',
    columns: PUBLISHER_COLUMNS,
  });
  return result.rows.map(toPublisher).sort((left, right) => left.displayName.localeCompare(right.displayName));
}

export async function createPublisher(
  client: PublisherSqlClient,
  actor: PublisherActor | null,
  input: {
    tenantId?: string;
    displayName: string;
    email?: string | null;
    phone?: string | null;
    notes?: string | null;
  },
): Promise<PublisherRecord> {
  const tenantId = await requirePublisherMaintainer(client, actor, input.tenantId);
  const displayName = requireDisplayName(input.displayName);
  const email = optionalEmail(input.email);
  const phone = optionalText(input.phone);
  const notes = optionalText(input.notes);
  const id = crypto.randomUUID();

  await createTenantScopedData(client, tenantId).insert({
    table: 'publishers',
    values: {
      id,
      display_name: displayName,
      email,
      phone,
      notes,
      linked_user_id: null,
      status: 'active',
      created_at: { now: true },
      updated_at: { now: true },
    },
  });

  return loadPublisher(client, tenantId, id);
}

export async function updatePublisher(
  client: PublisherSqlClient,
  actor: PublisherActor | null,
  input: {
    tenantId?: string;
    id: string;
    displayName?: string;
    email?: string | null;
    phone?: string | null;
    notes?: string | null;
  },
): Promise<PublisherRecord> {
  const tenantId = await requirePublisherMaintainer(client, actor, input.tenantId);
  await loadPublisher(client, tenantId, input.id);

  const set: Record<string, string | null | { now: true }> = { updated_at: { now: true } };
  if (input.displayName !== undefined) {
    set.display_name = requireDisplayName(input.displayName);
  }
  if (input.email !== undefined) {
    set.email = optionalEmail(input.email);
  }
  if (input.phone !== undefined) {
    set.phone = optionalText(input.phone);
  }
  if (input.notes !== undefined) {
    set.notes = optionalText(input.notes);
  }

  await createTenantScopedData(client, tenantId).update({
    table: 'publishers',
    set,
    where: { id: input.id },
  });
  return loadPublisher(client, tenantId, input.id);
}

export async function markPublisherInactive(
  client: PublisherSqlClient,
  actor: PublisherActor | null,
  input: { tenantId?: string; id: string },
): Promise<PublisherRecord> {
  const tenantId = await requirePublisherMaintainer(client, actor, input.tenantId);
  await loadPublisher(client, tenantId, input.id);
  await createTenantScopedData(client, tenantId).update({
    table: 'publishers',
    set: { status: 'inactive', updated_at: { now: true } },
    where: { id: input.id },
  });
  return loadPublisher(client, tenantId, input.id);
}

export async function linkPublisherLogin(
  client: PublisherSqlClient,
  actor: PublisherActor | null,
  input: { tenantId?: string; publisherId: string; userId: string },
): Promise<PublisherRecord> {
  const tenantId = await requirePublisherMaintainer(client, actor, input.tenantId);
  const publisher = await loadPublisher(client, tenantId, input.publisherId);
  const userId = input.userId.trim();
  if (!userId) {
    throw new Error('Login is required');
  }

  const membership = await createTenantScopedData(client, tenantId).select({
    table: 'user_tenants',
    columns: ['user_id', 'tenant_id'],
    where: { user_id: userId },
    limit: 1,
  });
  if (!membership.rows[0]?.user_id) {
    throw new Error('Login does not belong to the publisher congregation');
  }

  if (publisher.linkedUserId && publisher.linkedUserId !== userId) {
    throw new Error('Publisher already has a linked login');
  }

  const existing = await createTenantScopedData(client, tenantId).select({
    table: 'publishers',
    columns: ['id', 'tenant_id'],
    where: { linked_user_id: userId },
    limit: 1,
  });
  if (existing.rows[0]?.id && sqlText(existing.rows[0].id) !== publisher.id) {
    throw new Error('Login is already linked to another publisher');
  }

  await createTenantScopedData(client, tenantId).update({
    table: 'publishers',
    set: { linked_user_id: userId, updated_at: { now: true } },
    where: { id: publisher.id },
  });
  return loadPublisher(client, tenantId, publisher.id);
}

export async function unlinkPublisherLogin(
  client: PublisherSqlClient,
  actor: PublisherActor | null,
  input: { tenantId?: string; publisherId: string },
): Promise<PublisherRecord> {
  const tenantId = await requirePublisherMaintainer(client, actor, input.tenantId);
  await loadPublisher(client, tenantId, input.publisherId);
  await createTenantScopedData(client, tenantId).update({
    table: 'publishers',
    set: { linked_user_id: null, updated_at: { now: true } },
    where: { id: input.publisherId },
  });
  return loadPublisher(client, tenantId, input.publisherId);
}

export async function listPublisherLogins(
  client: PublisherSqlClient,
  actor: PublisherActor | null,
  input: { tenantId?: string } = {},
): Promise<PublisherLoginOption[]> {
  const tenantId = await requirePublisherMaintainer(client, actor, input.tenantId);
  const result = await createTenantScopedData(client, tenantId).select({
    table: 'user_tenants',
    columns: ['user_id', 'tenant_id'],
    joinUser: true,
    orderByUserName: true,
  });
  return result.rows.map((row) => ({
    userId: sqlText(row.user_id),
    name: sqlText(row.name),
    email: sqlText(row.email),
  }));
}

async function requirePublisherMaintainer(
  client: PublisherSqlClient,
  actor: PublisherActor | null,
  requestedTenantId?: string,
): Promise<string> {
  const signedIn = requireActor(actor);
  const tenantId = await resolvePublisherTenantId(client, signedIn, requestedTenantId);
  const tenant = await loadCongregation(client, tenantId);

  if (isGlobalAdminRole(signedIn.role)) {
    return tenant.id;
  }

  const membership = await createTenantScopedData(client, tenant.id).select({
    table: 'user_tenants',
    columns: ['user_id', 'role', 'tenant_id'],
    where: { user_id: signedIn.id },
    limit: 1,
  });
  const role = sqlText(membership.rows[0]?.role);
  if (!membership.rows[0]?.user_id || !isTenantCoordinatorRole(role)) {
    throw new Error('Forbidden: coordinator required');
  }
  if (tenant.status === 'archived' || tenant.status === 'suspended') {
    throw new Error('Forbidden: congregation is closed');
  }
  if (tenant.status !== 'active' && tenant.status !== 'inactive') {
    throw new Error('Forbidden: congregation is closed');
  }
  return tenant.id;
}

async function resolvePublisherTenantId(
  client: PublisherSqlClient,
  actor: PublisherActor,
  requestedTenantId?: string,
): Promise<string> {
  const requested = requestedTenantId?.trim() ?? '';
  if (requested) {
    return requested;
  }
  const current = await resolveCurrentTenant(client, actor);
  if (current.tenant?.id) {
    return current.tenant.id;
  }
  throw new Error('Tenant is required');
}

async function loadCongregation(
  client: PublisherSqlClient,
  tenantId: string,
): Promise<{ id: string; status: string }> {
  const result = await client.execute({
    sql: 'SELECT id, status FROM tenants WHERE id = ? LIMIT 1',
    args: [tenantId],
  });
  const row = result.rows[0];
  if (!row?.id) {
    throw new Error('Congregation not found');
  }
  return { id: sqlText(row.id), status: sqlText(row.status, 'inactive') };
}

async function loadPublisher(
  client: PublisherSqlClient,
  tenantId: string,
  id: string,
): Promise<PublisherRecord> {
  const result = await createTenantScopedData(client, tenantId).select({
    table: 'publishers',
    columns: PUBLISHER_COLUMNS,
    where: { id },
    limit: 1,
  });
  const row = result.rows[0];
  if (!row?.id) {
    throw new Error('Publisher not found');
  }
  return toPublisher(row);
}

function requireActor(actor: PublisherActor | null): PublisherActor {
  if (!actor) {
    throw new Error('Unauthorized');
  }
  if (actor.banned) {
    throw new Error('Forbidden: banned');
  }
  return actor;
}

function requireDisplayName(value: string): string {
  const displayName = value.trim();
  if (!displayName) {
    throw new Error('Display name is required');
  }
  if (displayName.length > 100) {
    throw new Error('Display name cannot exceed 100 characters');
  }
  return displayName;
}

function optionalEmail(value: string | null | undefined): string | null {
  const email = optionalText(value);
  if (!email) {
    return null;
  }
  if (!isValidEmail(email)) {
    throw new Error('Email is invalid');
  }
  return email;
}

function optionalText(value: string | null | undefined): string | null {
  const text = value?.trim() ?? '';
  return text ? text : null;
}

function toPublisher(row: Record<string, unknown>): PublisherRecord {
  const status = sqlText(row.status, 'active');
  return {
    id: sqlText(row.id),
    tenantId: sqlText(row.tenant_id),
    displayName: sqlText(row.display_name),
    email: optionalStored(row.email),
    phone: optionalStored(row.phone),
    notes: optionalStored(row.notes),
    linkedUserId: optionalStored(row.linked_user_id),
    status: status === 'inactive' ? 'inactive' : 'active',
    createdAt: sqlText(row.created_at),
    updatedAt: sqlText(row.updated_at),
  };
}

function optionalStored(value: unknown): string | null {
  const text = sqlText(value);
  return text ? text : null;
}
