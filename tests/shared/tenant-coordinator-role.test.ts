import { describe, expect, it } from 'vite-plus/test';
import {
  AddUserToTenantSchema,
  UpdateUserRoleSchema,
  UserRoleSchema,
  UserSchema,
} from '../../src/shared';
import {
  GLOBAL_ADMIN_ROLE,
  TENANT_COORDINATOR_ROLE,
  coordinatorManagesTenant,
  isGlobalAdminRole,
  isTenantCoordinatorRole,
} from '../../src/shared/types/roles';

const liveUser = {
  id: 'user-1',
  email: 'member@example.com',
  name: 'Member',
  image: null,
  emailVerified: true,
  role: 'user' as const,
  banned: false,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
};

describe('tenant coordinator role names', () => {
  it('keeps the global application administrator as admin', () => {
    expect(GLOBAL_ADMIN_ROLE).toBe('admin');
    expect(isGlobalAdminRole('admin')).toBe(true);
    expect(isGlobalAdminRole('coordinador')).toBe(false);
    expect(UserSchema.safeParse({ ...liveUser, role: 'admin' }).success).toBe(true);
    expect(UserSchema.safeParse({ ...liveUser, role: 'coordinador' }).success).toBe(false);
  });

  it('stores the tenant management role as coordinador', () => {
    expect(TENANT_COORDINATOR_ROLE).toBe('coordinador');
    expect(isTenantCoordinatorRole('coordinador')).toBe(true);
    expect(UserRoleSchema.safeParse('coordinador').success).toBe(true);
    expect(UpdateUserRoleSchema.safeParse({ role: 'coordinador' }).success).toBe(true);
    expect(
      AddUserToTenantSchema.safeParse({ tenant_id: 'tenant-1', role: 'coordinador' }).success
    ).toBe(true);
  });

  it('rejects tenant role names admin and administrador', () => {
    expect(UserRoleSchema.safeParse('admin').success).toBe(false);
    expect(UserRoleSchema.safeParse('administrador').success).toBe(false);
    expect(UpdateUserRoleSchema.safeParse({ role: 'admin' }).success).toBe(false);
    expect(UpdateUserRoleSchema.safeParse({ role: 'administrador' }).success).toBe(false);
    expect(isTenantCoordinatorRole('admin')).toBe(false);
    expect(isTenantCoordinatorRole('administrador')).toBe(false);
  });

  it('lets a coordinator manage only their own tenant', () => {
    const memberships = [
      { tenantId: 'tenant-a', role: 'coordinador' },
      { tenantId: 'tenant-b', role: 'member' },
    ];

    expect(coordinatorManagesTenant(memberships, 'tenant-a')).toBe(true);
    expect(coordinatorManagesTenant(memberships, 'tenant-b')).toBe(false);
    expect(coordinatorManagesTenant(memberships, 'tenant-c')).toBe(false);
    expect(coordinatorManagesTenant([{ tenantId: 'tenant-a', role: 'admin' }], 'tenant-a')).toBe(
      false
    );
  });
});
