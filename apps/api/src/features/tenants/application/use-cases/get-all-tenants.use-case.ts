import type { ITenantRepository } from '@tenants/domain/repositories/tenant.repository';
import { CacheKeys, CacheTTL, type CacheManager } from '@cache/infrastructure/kv-cache';
import type { Tenant } from '@shared/infrastructure/db/schema';

export class GetAllTenantsUseCase {
    constructor(
        private readonly tenantRepository: ITenantRepository,
        private readonly cacheManager: CacheManager
    ) { }

    async execute(): Promise<Tenant[]> {
        return this.cacheManager.getOrSet(
            CacheKeys.allTenants(),
            async () => this.tenantRepository.findAll(),
            { ttl: CacheTTL.MEDIUM }
        );
    }
}
