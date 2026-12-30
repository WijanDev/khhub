export const GLOBAL_ADMIN_ROLE = 'admin' as const;
export const TENANT_COORDINATOR_ROLE = 'coordinator' as const;

export const GLOBAL_USER_ROLES = ['user', 'admin'] as const;
export const TENANT_MEMBERSHIP_ROLES = ['owner', 'coordinator', 'member', 'viewer'] as const;

export type GlobalUserRole = (typeof GLOBAL_USER_ROLES)[number];
export type TenantMembershipRole = (typeof TENANT_MEMBERSHIP_ROLES)[number];
export type DisplayRole = GlobalUserRole | TenantMembershipRole;

export type TenantMembership = {
  tenantId: string;
  role: string;
};

export function isGlobalAdminRole(role: string | null | undefined): boolean {
  return role === GLOBAL_ADMIN_ROLE;
}

export function isTenantCoordinatorRole(role: string | null | undefined): boolean {
  return role === TENANT_COORDINATOR_ROLE;
}

export function coordinatorManagesTenant(
  memberships: TenantMembership[],
  tenantId: string,
): boolean {
  return memberships.some(
    (membership) => membership.tenantId === tenantId && isTenantCoordinatorRole(membership.role),
  );
}

export function isDisplayRole(role: string | null | undefined): role is DisplayRole {
  return (
    GLOBAL_USER_ROLES.includes(role as GlobalUserRole) ||
    TENANT_MEMBERSHIP_ROLES.includes(role as TenantMembershipRole)
  );
}

export function roleLabelKey(
  role: string | null | undefined = 'user',
): `roles.${DisplayRole}` | null {
  const value = role || 'user';
  return isDisplayRole(value) ? `roles.${value}` : null;
}
