import { isGlobalAdminRole, isTenantCoordinatorRole } from '../../shared/types/roles';
import { sqlText } from '../sql-text';
import { createTenantScopedData } from '../tenancy/tenant-data';
import type { CongregationSqlClient } from './sql';

export type CongregationStatus = 'active' | 'inactive' | 'suspended' | 'archived';

export interface CongregationActor {
  id: string;
  role: string | null;
  banned: boolean;
}

export interface CongregationRecord {
  id: string;
  name: string;
  slug: string;
  status: CongregationStatus;
}

export interface CongregationMember {
  userId: string;
  name: string;
  email: string;
  role: string;
  isElder: boolean;
}

export interface CongregationAccess {
  kind: 'admin' | 'waiting' | 'active' | 'archived' | 'none';
  registrationComplete: boolean;
  congregationActive: boolean;
  isCoordinator: boolean;
  tenant: CongregationRecord | null;
}

const SLUG_PATTERN = /^[a-z0-9-]+$/;

export async function createCongregation(
  client: CongregationSqlClient,
  actor: CongregationActor | null,
  input: { name: string; slug: string },
): Promise<CongregationRecord> {
  requireAdmin(actor);
  const name = input.name.trim();
  const slug = input.slug.trim();
  assertCongregationData(name, slug);

  const existing = await client.execute({
    sql: 'SELECT id FROM tenants WHERE slug = ? LIMIT 1',
    args: [slug],
  });
  if (existing.rows[0]?.id) {
    throw new Error('Congregation slug already exists');
  }

  const id = crypto.randomUUID();
  await client.execute({
    sql: `INSERT INTO tenants (id, name, slug, status) VALUES (?, ?, ?, 'inactive')`,
    args: [id, name, slug],
  });

  return loadCongregation(client, id);
}

export async function updateCongregation(
  client: CongregationSqlClient,
  actor: CongregationActor | null,
  input: { id: string; name: string },
): Promise<CongregationRecord> {
  requireAdmin(actor);
  const name = input.name.trim();
  if (name.length < 2 || name.length > 100) {
    throw new Error('Congregation name must be 2 to 100 characters');
  }

  const current = await loadCongregation(client, input.id);
  await client.execute({
    sql: `UPDATE tenants SET name = ?, updated_at = datetime('now') WHERE id = ?`,
    args: [name, current.id],
  });
  return loadCongregation(client, current.id);
}

export async function archiveCongregation(
  client: CongregationSqlClient,
  actor: CongregationActor | null,
  input: { id: string },
): Promise<CongregationRecord> {
  requireAdmin(actor);
  const current = await loadCongregation(client, input.id);
  await client.execute({
    sql: `UPDATE tenants SET status = 'archived', updated_at = datetime('now') WHERE id = ?`,
    args: [current.id],
  });
  return loadCongregation(client, current.id);
}

export async function assignCoordinator(
  client: CongregationSqlClient,
  actor: CongregationActor | null,
  input: { tenantId: string; userId: string },
): Promise<CongregationMember> {
  requireAdmin(actor);
  const tenant = await loadCongregation(client, input.tenantId);
  assertNotArchived(tenant);
  assertAdminDoesNotAppointSelf(actor, input.userId);
  const existing = await loadCoordinator(client, tenant.id);
  if (existing) {
    throw new Error('A congregation has exactly one coordinator');
  }

  const member = await loadMember(client, tenant.id, input.userId);
  assertElder(member);
  await createTenantScopedData(client, tenant.id).execute({
    sql: `UPDATE user_tenants SET role = 'coordinator', is_elder = 1, updated_at = datetime('now')
          WHERE tenant_id = ? AND user_id = ?`,
    args: [tenant.id, member.userId],
  });
  return { ...member, role: 'coordinator', isElder: true };
}

export async function markCongregationElder(
  client: CongregationSqlClient,
  actor: CongregationActor | null,
  input: { tenantId: string; userId: string },
): Promise<CongregationMember> {
  requireAdmin(actor);
  const tenant = await loadCongregation(client, input.tenantId);
  assertNotArchived(tenant);
  assertAdminDoesNotAppointSelf(actor, input.userId);
  const member = await loadMember(client, tenant.id, input.userId);
  await createTenantScopedData(client, tenant.id).execute({
    sql: `UPDATE user_tenants SET is_elder = 1, updated_at = datetime('now')
          WHERE tenant_id = ? AND user_id = ?`,
    args: [tenant.id, member.userId],
  });
  return { ...member, isElder: true };
}

export async function replaceCoordinator(
  client: CongregationSqlClient,
  actor: CongregationActor | null,
  input: { tenantId: string; successorUserId: string },
): Promise<CongregationMember> {
  const signedIn = requireActor(actor);
  const tenant = await loadCongregation(client, input.tenantId);
  assertNotArchived(tenant);
  const current = await loadCoordinator(client, tenant.id);
  if (!current) {
    throw new Error('Congregation has no coordinator to replace');
  }

  const canChange =
    isGlobalAdminRole(signedIn.role) ||
    (current.userId === signedIn.id && isTenantCoordinatorRole(current.role));
  if (!canChange) {
    throw new Error('Forbidden: coordinator change not allowed');
  }
  if (input.successorUserId === current.userId) {
    throw new Error('Choose another congregation member as coordinator');
  }
  assertAdminDoesNotAppointSelf(signedIn, input.successorUserId);

  const successor = await loadMember(client, tenant.id, input.successorUserId);
  assertElder(successor);
  await replaceCoordinatorMembership(client, tenant.id, current.userId, successor.userId);

  const remaining = await createTenantScopedData(client, tenant.id).execute({
    sql: `SELECT user_id FROM user_tenants WHERE tenant_id = ? AND role = 'coordinator'`,
    args: [tenant.id],
  });
  if (remaining.rows.length !== 1) {
    throw new Error('A congregation has exactly one coordinator');
  }

  return { ...successor, role: 'coordinator', isElder: true };
}

export async function activateCongregation(
  client: CongregationSqlClient,
  actor: CongregationActor | null,
  input: { tenantId: string },
): Promise<CongregationRecord> {
  const signedIn = requireActor(actor);
  const tenant = await loadCongregation(client, input.tenantId);
  if (tenant.status === 'archived') {
    throw new Error('Archived congregations cannot be activated');
  }
  if (tenant.status === 'active') {
    return tenant;
  }

  const coordinator = await loadCoordinator(client, tenant.id);
  if (!coordinator) {
    throw new Error('Congregation cannot activate until a coordinator is assigned');
  }

  const isAdmin = isGlobalAdminRole(signedIn.role);
  const isCoordinator = coordinator.userId === signedIn.id;
  if (!isAdmin && !isCoordinator) {
    throw new Error('Forbidden: activation not allowed');
  }

  await client.execute({
    sql: `UPDATE tenants SET status = 'active', updated_at = datetime('now') WHERE id = ?`,
    args: [tenant.id],
  });
  return loadCongregation(client, tenant.id);
}

export async function getCongregationAccess(
  client: CongregationSqlClient,
  actor: CongregationActor | null,
): Promise<CongregationAccess> {
  const signedIn = requireActor(actor);
  const isAdmin = isGlobalAdminRole(signedIn.role);

  const membership = await client.execute({
    sql: `SELECT ut.role, t.id, t.name, t.slug, t.status
          FROM user_tenants ut
          JOIN tenants t ON t.id = ut.tenant_id
          WHERE ut.user_id = ?
          LIMIT 1`,
    args: [signedIn.id],
  });
  const row = membership.rows[0];
  if (!row) {
    if (isAdmin) {
      return {
        kind: 'admin',
        registrationComplete: true,
        congregationActive: true,
        isCoordinator: false,
        tenant: null,
      };
    }
    return {
      kind: 'none',
      registrationComplete: false,
      congregationActive: false,
      isCoordinator: false,
      tenant: null,
    };
  }

  const tenant = toCongregation(row);
  const isCoordinator = isTenantCoordinatorRole(String(row.role));
  if (tenant.status === 'archived') {
    return {
      kind: 'archived',
      registrationComplete: true,
      congregationActive: false,
      isCoordinator,
      tenant,
    };
  }
  if (tenant.status !== 'active') {
    if (isAdmin) {
      return {
        kind: 'active',
        registrationComplete: true,
        congregationActive: false,
        isCoordinator,
        tenant,
      };
    }
    return {
      kind: 'waiting',
      registrationComplete: true,
      congregationActive: false,
      isCoordinator,
      tenant,
    };
  }

  return {
    kind: 'active',
    registrationComplete: true,
    congregationActive: true,
    isCoordinator,
    tenant,
  };
}

export async function listCongregationMembers(
  client: CongregationSqlClient,
  actor: CongregationActor | null,
  input: { tenantId: string },
): Promise<CongregationMember[]> {
  const signedIn = requireActor(actor);
  await loadCongregation(client, input.tenantId);
  if (!isGlobalAdminRole(signedIn.role)) {
    const coordinator = await loadCoordinator(client, input.tenantId);
    if (coordinator?.userId !== signedIn.id) {
      throw new Error('Forbidden: coordinator member list not allowed');
    }
  }
  const result = await createTenantScopedData(client, input.tenantId).execute({
    sql: `SELECT ut.user_id, ut.role, ut.is_elder, u.name, u.email
          FROM user_tenants ut
          JOIN user u ON u.id = ut.user_id
          WHERE ut.tenant_id = ?
          ORDER BY u.name`,
    args: [input.tenantId],
  });
  return result.rows.map((row) => ({
    userId: String(row.user_id),
    name: String(row.name),
    email: String(row.email),
    role: String(row.role),
    isElder: isElderMark(row.is_elder),
  }));
}

export async function listAdminCongregations(
  client: CongregationSqlClient,
  actor: CongregationActor | null,
): Promise<CongregationRecord[]> {
  requireAdmin(actor);
  const result = await client.execute('SELECT id, name, slug, status FROM tenants ORDER BY name');
  return result.rows.map((row) => toCongregation(row));
}

function requireActor(actor: CongregationActor | null): CongregationActor {
  if (!actor) {
    throw new Error('Unauthorized');
  }
  if (actor.banned) {
    throw new Error('Forbidden: banned');
  }
  return actor;
}

export function assertLeftoverTenantUpdate(input: { status?: unknown }): void {
  if (input.status !== undefined) {
    throw new Error('Congregation status changes go through activation or archive');
  }
}

export function assertLeftoverMembershipAdd(input: { role?: string }): void {
  if (input.role === 'coordinator') {
    throw new Error('Assign or replace the coordinator through the congregation coordinator operation');
  }
}

export async function assertLeftoverMembershipRoleChange(
  client: CongregationSqlClient,
  input: { userId: string; tenantId: string; role: string },
): Promise<void> {
  if (input.role === 'coordinator') {
    throw new Error('Assign or replace the coordinator through the congregation coordinator operation');
  }
  const coordinator = await loadCoordinator(client, input.tenantId);
  if (coordinator?.userId === input.userId) {
    throw new Error('Replace the coordinator and assign another congregation member in the same operation');
  }
}

export async function assertLeftoverMembershipRemove(
  client: CongregationSqlClient,
  input: { userId: string; tenantId: string },
): Promise<void> {
  const coordinator = await loadCoordinator(client, input.tenantId);
  if (coordinator?.userId === input.userId) {
    throw new Error('Replace the coordinator and assign another congregation member in the same operation');
  }
}

export async function assertLeftoverUserDelete(
  client: CongregationSqlClient,
  userId: string,
): Promise<void> {
  const result = await client.execute({
    sql: `SELECT tenant_id FROM user_tenants WHERE user_id = ? AND role = 'coordinator' LIMIT 1`,
    args: [userId],
  });
  if (result.rows[0]?.tenant_id) {
    throw new Error('Replace the coordinator and assign another congregation member in the same operation');
  }
}

async function replaceCoordinatorMembership(
  client: CongregationSqlClient,
  tenantId: string,
  currentUserId: string,
  successorUserId: string,
): Promise<void> {
  const demote = {
    sql: `UPDATE user_tenants SET role = 'member', updated_at = datetime('now')
          WHERE tenant_id = ? AND user_id = ?`,
    args: [tenantId, currentUserId],
  };
  const promote = {
    sql: `UPDATE user_tenants SET role = 'coordinator', is_elder = 1, updated_at = datetime('now')
          WHERE tenant_id = ? AND user_id = ?`,
    args: [tenantId, successorUserId],
  };
  const restore = {
    sql: `UPDATE user_tenants SET role = 'coordinator', is_elder = 1, updated_at = datetime('now')
          WHERE tenant_id = ? AND user_id = ?`,
    args: [tenantId, currentUserId],
  };

  const scoped = createTenantScopedData(client, tenantId);
  try {
    if (scoped.batch) {
      await scoped.batch([demote, promote]);
    } else {
      await scoped.execute(demote);
      await scoped.execute(promote);
    }
  } catch (error) {
    const remaining = await loadCoordinator(client, tenantId);
    if (!remaining) {
      await scoped.execute(restore);
    }
    throw error;
  }

  const remaining = await loadCoordinator(client, tenantId);
  if (remaining?.userId !== successorUserId) {
    if (!remaining) {
      await scoped.execute(restore);
    }
    throw new Error('A congregation has exactly one coordinator');
  }
}

function requireAdmin(actor: CongregationActor | null): CongregationActor {
  const signedIn = requireActor(actor);
  if (!isGlobalAdminRole(signedIn.role)) {
    throw new Error('Forbidden: admin required');
  }
  return signedIn;
}

function assertAdminDoesNotAppointSelf(
  actor: CongregationActor | null,
  targetUserId: string,
): void {
  if (actor && isGlobalAdminRole(actor.role) && actor.id === targetUserId) {
    throw new Error('Admin cannot appoint themselves');
  }
}

function assertCongregationData(name: string, slug: string): void {
  if (name.length < 2 || name.length > 100) {
    throw new Error('Congregation name must be 2 to 100 characters');
  }
  if (slug.length < 2 || slug.length > 50 || !SLUG_PATTERN.test(slug)) {
    throw new Error('Congregation slug is invalid');
  }
}

function assertNotArchived(tenant: CongregationRecord): void {
  if (tenant.status === 'archived') {
    throw new Error('Archived congregations cannot change coordinator');
  }
}

function assertElder(member: CongregationMember): void {
  if (!member.isElder) {
    throw new Error('Coordinator must be an elder');
  }
}

function isElderMark(value: unknown): boolean {
  return value === true || value === 1 || value === '1';
}

async function loadCongregation(
  client: CongregationSqlClient,
  id: string,
): Promise<CongregationRecord> {
  const result = await client.execute({
    sql: 'SELECT id, name, slug, status FROM tenants WHERE id = ? LIMIT 1',
    args: [id],
  });
  const row = result.rows[0];
  if (!row?.id) {
    throw new Error('Congregation not found');
  }
  return toCongregation(row);
}

async function loadCoordinator(
  client: CongregationSqlClient,
  tenantId: string,
): Promise<CongregationMember | null> {
  const result = await createTenantScopedData(client, tenantId).execute({
    sql: `SELECT ut.user_id, ut.role, ut.is_elder, u.name, u.email
          FROM user_tenants ut
          JOIN user u ON u.id = ut.user_id
          WHERE ut.tenant_id = ? AND ut.role = 'coordinator'
          LIMIT 1`,
    args: [tenantId],
  });
  const row = result.rows[0];
  if (!row) {
    return null;
  }
  return {
    userId: String(row.user_id),
    name: String(row.name),
    email: String(row.email),
    role: String(row.role),
    isElder: isElderMark(row.is_elder),
  };
}

async function loadMember(
  client: CongregationSqlClient,
  tenantId: string,
  userId: string,
): Promise<CongregationMember> {
  const result = await createTenantScopedData(client, tenantId).execute({
    sql: `SELECT ut.user_id, ut.role, ut.is_elder, u.name, u.email
          FROM user_tenants ut
          JOIN user u ON u.id = ut.user_id
          WHERE ut.tenant_id = ? AND ut.user_id = ?
          LIMIT 1`,
    args: [tenantId, userId],
  });
  const row = result.rows[0];
  if (!row) {
    throw new Error('Coordinator must be a member of the same congregation');
  }
  return {
    userId: String(row.user_id),
    name: String(row.name),
    email: String(row.email),
    role: String(row.role),
    isElder: isElderMark(row.is_elder),
  };
}

function toCongregation(row: Record<string, unknown>): CongregationRecord {
  const status = sqlText(row.status, 'inactive');
  return {
    id: String(row.id),
    name: String(row.name),
    slug: String(row.slug),
    status: isCongregationStatus(status) ? status : 'inactive',
  };
}

function isCongregationStatus(status: string): status is CongregationStatus {
  return status === 'active' || status === 'inactive' || status === 'suspended' || status === 'archived';
}
