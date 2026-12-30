import { CacheKeys, createCacheManager } from '@/server/cache/infrastructure/kv-cache';
import {
  activateCongregation,
  archiveCongregation,
  assignCoordinator,
  createCongregation,
  getCongregationAccess,
  listAdminCongregations,
  listCongregationMembers,
  markCongregationElder,
  replaceCoordinator,
  updateCongregation,
  type CongregationActor,
} from '@/server/congregations/congregations';
import { createD1CongregationClient } from '@/server/congregations/sql';
import type { Env } from '@/server/env';
import { toJsonSafe } from './serialize';

async function invalidateTenantCache(env: Env, tenant?: { id: string; slug: string }) {
  const cache = createCacheManager(env.CACHE);
  await cache.delete(CacheKeys.allTenants());
  if (tenant) {
    await cache.delete(CacheKeys.tenant(tenant.id));
    await cache.delete(CacheKeys.tenantBySlug(tenant.slug));
    await cache.delete(CacheKeys.tenantUsers(tenant.id));
  }
}

export async function listCongregationsHandler(env: Env, actor: CongregationActor) {
  const congregations = await listAdminCongregations(createD1CongregationClient(env.DB), actor);
  return toJsonSafe({ congregations });
}

export async function createCongregationHandler(
  env: Env,
  actor: CongregationActor,
  data: { name: string; slug: string },
) {
  const congregation = await createCongregation(createD1CongregationClient(env.DB), actor, data);
  await invalidateTenantCache(env, congregation);
  return toJsonSafe({ congregation });
}

export async function updateCongregationHandler(
  env: Env,
  actor: CongregationActor,
  data: { id: string; name: string },
) {
  const congregation = await updateCongregation(createD1CongregationClient(env.DB), actor, data);
  await invalidateTenantCache(env, congregation);
  return toJsonSafe({ congregation });
}

export async function archiveCongregationHandler(
  env: Env,
  actor: CongregationActor,
  data: { id: string },
) {
  const congregation = await archiveCongregation(createD1CongregationClient(env.DB), actor, data);
  await invalidateTenantCache(env, congregation);
  return toJsonSafe({ congregation });
}

export async function activateCongregationHandler(
  env: Env,
  actor: CongregationActor,
  data: { tenantId: string },
) {
  const congregation = await activateCongregation(createD1CongregationClient(env.DB), actor, data);
  await invalidateTenantCache(env, congregation);
  return toJsonSafe({ congregation });
}

export async function markCongregationElderHandler(
  env: Env,
  actor: CongregationActor,
  data: { tenantId: string; userId: string },
) {
  const member = await markCongregationElder(createD1CongregationClient(env.DB), actor, data);
  await invalidateTenantCache(env, { id: data.tenantId, slug: '' });
  return toJsonSafe({ member });
}

export async function assignCoordinatorHandler(
  env: Env,
  actor: CongregationActor,
  data: { tenantId: string; userId: string },
) {
  const member = await assignCoordinator(createD1CongregationClient(env.DB), actor, data);
  await invalidateTenantCache(env, { id: data.tenantId, slug: '' });
  return toJsonSafe({ member });
}

export async function replaceCoordinatorHandler(
  env: Env,
  actor: CongregationActor,
  data: { tenantId: string; successorUserId: string },
) {
  const member = await replaceCoordinator(createD1CongregationClient(env.DB), actor, data);
  await invalidateTenantCache(env, { id: data.tenantId, slug: '' });
  return toJsonSafe({ member });
}

export async function getCongregationAccessHandler(env: Env, actor: CongregationActor) {
  const access = await getCongregationAccess(createD1CongregationClient(env.DB), actor);
  return toJsonSafe(access);
}

export async function listCongregationMembersHandler(
  env: Env,
  actor: CongregationActor,
  data: { tenantId: string },
) {
  const members = await listCongregationMembers(createD1CongregationClient(env.DB), actor, data);
  return toJsonSafe({ members });
}
