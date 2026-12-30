import { isGlobalAdminRole, isTenantCoordinatorRole } from '../../shared/types/roles';
import type { CongregationSqlClient } from '../congregations/sql';

export interface TenantActor {
  id: string;
  role: string | null;
  banned: boolean;
}

export interface CurrentTenantRecord {
  id: string;
  name: string;
  slug: string;
  status: string;
}

export interface CurrentMembership {
  tenantId: string;
  role: string;
  isElder: boolean;
}

export interface CurrentTenantContext {
  actor: TenantActor;
  isAdmin: boolean;
  tenant: CurrentTenantRecord | null;
  membership: CurrentMembership | null;
}

export async function resolveCurrentTenant(
  client: CongregationSqlClient,
  actor: TenantActor | null
): Promise<CurrentTenantContext> {
  const signedIn = requireActor(actor);
  if (isGlobalAdminRole(signedIn.role)) {
    return {
      actor: signedIn,
      isAdmin: true,
      tenant: null,
      membership: null,
    };
  }

  const result = await client.execute({
    sql: `SELECT ut.role, ut.is_elder, t.id, t.name, t.slug, t.status
          FROM user_tenants ut
          JOIN tenants t ON t.id = ut.tenant_id
          WHERE ut.user_id = ?
          LIMIT 1`,
    args: [signedIn.id],
  });
  const row = result.rows[0];
  if (!row?.id) {
    return {
      actor: signedIn,
      isAdmin: false,
      tenant: null,
      membership: null,
    };
  }

  return {
    actor: signedIn,
    isAdmin: false,
    tenant: {
      id: asText(row.id),
      name: asText(row.name),
      slug: asText(row.slug),
      status: asText(row.status, 'inactive'),
    },
    membership: {
      tenantId: asText(row.id),
      role: asText(row.role),
      isElder: isElderMark(row.is_elder),
    },
  };
}

export function requireTenantMembership(context: CurrentTenantContext, tenantId: string): void {
  if (context.isAdmin) {
    return;
  }
  if (context.membership?.tenantId === tenantId) {
    return;
  }
  throw new Error('Forbidden: membership required');
}

export function requireTenantMutation(context: CurrentTenantContext, tenantId: string): void {
  if (context.isAdmin) {
    return;
  }
  if (
    context.membership?.tenantId === tenantId &&
    isTenantCoordinatorRole(context.membership.role)
  ) {
    if (congregationAllowsCoordinatorFiles(context, tenantId)) {
      return;
    }
    throw new Error('Forbidden: congregation is not active');
  }
  throw new Error('Forbidden: coordinator required');
}

export function requireActiveTenantMembership(
  context: CurrentTenantContext,
  tenantId: string
): void {
  requireTenantMembership(context, tenantId);
  if (context.isAdmin) {
    return;
  }
  if (context.tenant?.id === tenantId && context.tenant.status === 'active') {
    return;
  }
  if (
    context.membership?.tenantId === tenantId &&
    isTenantCoordinatorRole(context.membership.role) &&
    congregationAllowsCoordinatorFiles(context, tenantId)
  ) {
    return;
  }
  throw new Error('Forbidden: congregation is not active');
}

function congregationAllowsCoordinatorFiles(
  context: CurrentTenantContext,
  tenantId: string
): boolean {
  return (
    context.tenant?.id === tenantId &&
    (context.tenant.status === 'active' || context.tenant.status === 'inactive')
  );
}

function requireActor(actor: TenantActor | null): TenantActor {
  if (!actor) {
    throw new Error('Unauthorized');
  }
  if (actor.banned) {
    throw new Error('Forbidden: banned');
  }
  return actor;
}

function isElderMark(value: unknown): boolean {
  return value === true || value === 1 || value === '1';
}

function asText(value: unknown, fallback = ''): string {
  if (typeof value === 'string') {
    return value;
  }
  if (typeof value === 'number' || typeof value === 'boolean') {
    return String(value);
  }
  return fallback;
}
