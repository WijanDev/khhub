import { createD1CongregationClient } from '@/server/congregations/sql';
import type { Env } from '@/server/env';
import { resolveCurrentTenant, type TenantActor } from '@/server/tenancy/current-tenant';
import { toJsonSafe } from './serialize';

export async function getCurrentTenantHandler(env: Env, actor: TenantActor) {
  const current = await resolveCurrentTenant(createD1CongregationClient(env.DB), actor);
  return toJsonSafe({
    isAdmin: current.isAdmin,
    tenant: current.tenant,
    membership: current.membership,
  });
}
