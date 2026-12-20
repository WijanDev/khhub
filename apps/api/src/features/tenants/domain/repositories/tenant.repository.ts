import type { Tenant, TenantConnection } from '@shared/infrastructure/db/schema';

export interface ITenantRepository {
    findAll(): Promise<Tenant[]>;
    findById(id: string): Promise<Tenant | undefined>;
    findBySlug(slug: string): Promise<Tenant | undefined>;
    create(data: { name: string; slug: string }): Promise<Tenant>;
    update(id: string, data: Partial<Tenant>): Promise<Tenant | undefined>;
    delete(id: string): Promise<Tenant | undefined>;

    // Connections
    findConnections(tenantId: string): Promise<TenantConnection[]>;
    createConnection(data: {
        tenantId: string;
        name: string;
        dbType: string;
        connectionString: string;
        isPrimary: boolean;
    }): Promise<TenantConnection>;
    updateConnection(id: string, data: Partial<TenantConnection>): Promise<TenantConnection | undefined>;
    deleteConnection(id: string): Promise<TenantConnection | undefined>;
    unsetPrimaryConnections(tenantId: string): Promise<void>;
}
