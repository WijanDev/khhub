import { UpdateConnectionUseCase } from './application/use-cases/update-connection.use-case';
import { createDb } from '../db';
import { createCacheManager } from '../cache/infrastructure/kv-cache';
import { DrizzleTenantRepository } from './infrastructure/persistence/tenant.repository';
import { GetAllTenantsUseCase } from './application/use-cases/get-all-tenants.use-case';
import { GetTenantByIdUseCase } from './application/use-cases/get-tenant-by-id.use-case';
import { CreateTenantUseCase } from './application/use-cases/create-tenant.use-case';
import { UpdateTenantUseCase } from './application/use-cases/update-tenant.use-case';
import { DeleteTenantUseCase } from './application/use-cases/delete-tenant.use-case';
import { GetTenantConnectionsUseCase } from './application/use-cases/get-tenant-connections.use-case';
import { CreateConnectionUseCase } from './application/use-cases/create-connection.use-case';
import { DeleteConnectionUseCase } from './application/use-cases/delete-connection.use-case';
import type { Env } from '../env';

export const getTenantsUseCases = (env: Env) => {
    const db = createDb(env.DB);
    const cacheManager = createCacheManager(env.CACHE);
    const tenantRepository = new DrizzleTenantRepository(db, env.AUTH_SECRET);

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
