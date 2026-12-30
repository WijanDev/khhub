import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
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
  roleLabelKey,
} from '../../src/shared/types/roles';

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');

function readLocale(language: 'es' | 'en' | 'ca'): {
  roles: Record<string, string>;
} {
  return JSON.parse(
    readFileSync(join(repoRoot, `src/shared/infrastructure/i18n/locales/${language}.json`), 'utf8'),
  ) as { roles: Record<string, string> };
}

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
    expect(isGlobalAdminRole('coordinator')).toBe(false);
    expect(isGlobalAdminRole('coordinador')).toBe(false);
    expect(UserSchema.safeParse({ ...liveUser, role: 'admin' }).success).toBe(true);
    expect(UserSchema.safeParse({ ...liveUser, role: 'coordinator' }).success).toBe(false);
  });

  it('stores the tenant management role as coordinator', () => {
    expect(TENANT_COORDINATOR_ROLE).toBe('coordinator');
    expect(isTenantCoordinatorRole('coordinator')).toBe(true);
    expect(UserRoleSchema.safeParse('coordinator').success).toBe(true);
    expect(UpdateUserRoleSchema.safeParse({ role: 'coordinator' }).success).toBe(true);
    expect(
      AddUserToTenantSchema.safeParse({ tenant_id: 'tenant-1', role: 'coordinator' }).success,
    ).toBe(true);
  });

  it('rejects stored tenant role names admin, administrador, and coordinador', () => {
    expect(UserRoleSchema.safeParse('admin').success).toBe(false);
    expect(UserRoleSchema.safeParse('administrador').success).toBe(false);
    expect(UserRoleSchema.safeParse('coordinador').success).toBe(false);
    expect(UpdateUserRoleSchema.safeParse({ role: 'admin' }).success).toBe(false);
    expect(UpdateUserRoleSchema.safeParse({ role: 'coordinador' }).success).toBe(false);
    expect(isTenantCoordinatorRole('admin')).toBe(false);
    expect(isTenantCoordinatorRole('coordinador')).toBe(false);
  });

  it('translates the coordinator role for Spanish and English', () => {
    expect(roleLabelKey('coordinator')).toBe('roles.coordinator');
    expect(roleLabelKey('admin')).toBe('roles.admin');
    expect(roleLabelKey('user')).toBe('roles.user');
    expect(roleLabelKey(null)).toBe('roles.user');
    expect(roleLabelKey('coordinador')).toBeNull();
    expect(readLocale('es').roles.coordinator).toBe('coordinador');
    expect(readLocale('en').roles.coordinator).toBe('coordinator');
    expect(readLocale('ca').roles.coordinator).toBe('coordinador');
    expect(readLocale('es').roles.admin).toBe('administrador');
    expect(readLocale('en').roles.admin).toBe('admin');
  });

  it('lets a coordinator manage only their own tenant', () => {
    const memberships = [
      { tenantId: 'tenant-a', role: 'coordinator' },
      { tenantId: 'tenant-b', role: 'member' },
    ];

    expect(coordinatorManagesTenant(memberships, 'tenant-a')).toBe(true);
    expect(coordinatorManagesTenant(memberships, 'tenant-b')).toBe(false);
    expect(coordinatorManagesTenant(memberships, 'tenant-c')).toBe(false);
    expect(coordinatorManagesTenant([{ tenantId: 'tenant-a', role: 'admin' }], 'tenant-a')).toBe(
      false,
    );
    expect(
      coordinatorManagesTenant([{ tenantId: 'tenant-a', role: 'coordinador' }], 'tenant-a'),
    ).toBe(false);
  });
});
