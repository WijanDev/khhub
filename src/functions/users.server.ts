import {
  assertLeftoverMembershipAdd,
  assertLeftoverMembershipRemove,
  assertLeftoverMembershipRoleChange,
  assertLeftoverUserDelete,
} from '@/server/congregations/congregations';
import { createD1CongregationClient } from '@/server/congregations/sql';
import { getUsersUseCases } from '@/server/users/users-use-cases';
import type { Env } from '@/server/env';
import type { UpdateUserInput, AddUserToTenantInput, UpdateUserRoleInput } from '@/shared/validation';
import { toJsonSafe } from './serialize';

export async function listUsersHandler(env: Env) {
  const users = await getUsersUseCases(env).getAllUsers.execute();
  return toJsonSafe({ users });
}

export async function getUserHandler(env: Env, data: { id: string }) {
  const user = await getUsersUseCases(env).getUserById.execute(data.id);
  if (!user) {
    throw new Error('User not found');
  }
  return toJsonSafe({ user });
}

export async function updateUserHandler(
  env: Env,
  data: { id: string } & UpdateUserInput,
) {
  const updateData: Record<string, unknown> = {};
  if (data.name) updateData.name = data.name;
  if (data.image !== undefined) updateData.image = data.image;
  if (data.role) updateData.role = data.role;
  if (data.banned !== undefined) updateData.banned = data.banned;

  const user = await getUsersUseCases(env).updateUser.execute(data.id, updateData);
  if (!user) {
    throw new Error('User not found');
  }
  return toJsonSafe({ message: 'User updated', user });
}

export async function deleteUserHandler(env: Env, data: { id: string }) {
  await assertLeftoverUserDelete(createD1CongregationClient(env.DB), data.id);
  const user = await getUsersUseCases(env).deleteUser.execute(data.id);
  if (!user) {
    throw new Error('User not found');
  }
  return toJsonSafe({
    message: 'User deleted',
    user: { id: user.id, email: user.email, name: user.name },
  });
}

export async function addUserToTenantHandler(
  env: Env,
  data: { id: string } & AddUserToTenantInput,
) {
  await assertLeftoverMembershipAdd({
    role: data.role ?? 'member',
  });
  const membership = await getUsersUseCases(env).addUserToTenant.execute(
    data.id,
    data.tenant_id,
    data.role ?? 'member',
  );
  return toJsonSafe({ message: 'User added to tenant', membership });
}

export async function updateUserRoleHandler(
  env: Env,
  data: { id: string; tenantId: string } & UpdateUserRoleInput,
) {
  await assertLeftoverMembershipRoleChange(createD1CongregationClient(env.DB), {
    userId: data.id,
    tenantId: data.tenantId,
    role: data.role,
  });
  const membership = await getUsersUseCases(env).updateUserRole.execute(
    data.id,
    data.tenantId,
    data.role,
  );
  if (!membership) {
    throw new Error('Membership not found');
  }
  return toJsonSafe({ message: 'Role updated', membership });
}

export async function removeUserFromTenantHandler(
  env: Env,
  data: { id: string; tenantId: string },
) {
  await assertLeftoverMembershipRemove(createD1CongregationClient(env.DB), {
    userId: data.id,
    tenantId: data.tenantId,
  });
  const membership = await getUsersUseCases(env).removeUserFromTenant.execute(
    data.id,
    data.tenantId,
  );
  if (!membership) {
    throw new Error('Membership not found');
  }
  return toJsonSafe({ message: 'User removed from tenant', membership });
}

export async function purgeUsersCacheHandler(env: Env) {
  const deletedCount = await getUsersUseCases(env).purgeUsersCache.execute();
  return {
    message: 'Users cache purged successfully',
    deletedCount,
  };
}
