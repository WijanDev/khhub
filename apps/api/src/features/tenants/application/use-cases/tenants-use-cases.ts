import { UpdateConnectionUseCase } from "@tenants/application/use-cases/update-connection.use-case";
import { createDb } from "@shared/infrastructure/db";
import { createCacheManager } from "@cache/infrastructure/kv-cache";
import { DrizzleTenantRepository } from "@tenants/infrastructure/persistence/tenant.repository";
import { GetAllTenantsUseCase } from "@tenants/application/use-cases/get-all-tenants.use-case";
import { GetTenantByIdUseCase } from "@tenants/application/use-cases/get-tenant-by-id.use-case";
import { CreateTenantUseCase } from "@tenants/application/use-cases/create-tenant.use-case";
import { UpdateTenantUseCase } from "@tenants/application/use-cases/update-tenant.use-case";
import { DeleteTenantUseCase } from "@tenants/application/use-cases/delete-tenant.use-case";
import { GetTenantConnectionsUseCase } from "@tenants/application/use-cases/get-tenant-connections.use-case";
import { CreateConnectionUseCase } from "@tenants/application/use-cases/create-connection.use-case";
import { DeleteConnectionUseCase } from "@tenants/application/use-cases/delete-connection.use-case";

// Factory function to create use cases per request
export const getUseCases = (c: any) => {
    const db = createDb(c.env.DB);
    const cacheManager = createCacheManager(c.env.CACHE);
    const tenantRepository = new DrizzleTenantRepository(db);

    return {
        getAllTenants: new GetAllTenantsUseCase(tenantRepository, cacheManager),
        getTenantById: new GetTenantByIdUseCase(tenantRepository, cacheManager),
        createTenant: new CreateTenantUseCase(tenantRepository, cacheManager),
        updateTenant: new UpdateTenantUseCase(tenantRepository, cacheManager),
        deleteTenant: new DeleteTenantUseCase(tenantRepository, cacheManager),
        getConnections: new GetTenantConnectionsUseCase(tenantRepository, cacheManager),
        createConnection: new CreateConnectionUseCase(tenantRepository, cacheManager),
        updateConnection: new UpdateConnectionUseCase(tenantRepository, cacheManager),
        deleteConnection: new DeleteConnectionUseCase(tenantRepository, cacheManager),
    };
};