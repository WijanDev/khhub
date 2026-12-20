import type { ITenantRepository } from '@tenants/domain/repositories/tenant.repository';
import { CacheKeys, CacheTTL, type CacheManager } from '@cache/infrastructure/kv-cache';
import type { TenantConnection } from '@shared/infrastructure/db/schema';

export class GetTenantConnectionsUseCase {
    constructor(
        private readonly tenantRepository: ITenantRepository,
        private readonly cacheManager: CacheManager
    ) { }

    async execute(tenantId: string): Promise<TenantConnection[]> {
        return this.cacheManager.getOrSet(
            CacheKeys.tenantConnections(tenantId),
            async () => this.tenantRepository.findConnections(tenantId),
            { ttl: CacheTTL.LONG }
        );
    }
}
