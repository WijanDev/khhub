import type { User, UserTenant } from '@shared/infrastructure/db/schema';

export interface IUserRepository {
    findAll(): Promise<User[]>;
    findByIdWithTenants(id: string): Promise<(User & { tenants: { tenant: any; role: string }[] }) | null>;
    update(id: string, data: Partial<User>): Promise<User | undefined>;
    delete(id: string): Promise<User | undefined>;
    addTenantMembership(userId: string, tenantId: string, role: string): Promise<UserTenant>;
    updateTenantRole(userId: string, tenantId: string, role: string): Promise<UserTenant | undefined>;
    removeTenantMembership(userId: string, tenantId: string): Promise<UserTenant | undefined>;
}
