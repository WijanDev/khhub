import type { ITenantRepository } from '@tenants/domain/repositories/tenant.repository';
import { CacheKeys, CacheTTL, type CacheManager } from '@cache/infrastructure/kv-cache';
import type { Tenant } from '@shared/infrastructure/db/schema';

export class GetTenantByIdUseCase {
    constructor(
        private readonly tenantRepository: ITenantRepository,
        private readonly cacheManager: CacheManager
    ) { }

    async execute(id: string): Promise<Tenant | undefined> {
        return this.cacheManager.getOrSet(
            CacheKeys.tenant(id),
            async () => this.tenantRepository.findById(id),
            { ttl: CacheTTL.DEFAULT }
        );
    }
}
