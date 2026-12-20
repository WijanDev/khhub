import type { ITenantRepository } from '@tenants/domain/repositories/tenant.repository';
import { CacheKeys, type CacheManager } from '@cache/infrastructure/kv-cache';
import type { Tenant } from '@shared/infrastructure/db/schema';

export class CreateTenantUseCase {
    constructor(
        private readonly tenantRepository: ITenantRepository,
        private readonly cacheManager: CacheManager
    ) { }

    async execute(data: { name: string; slug: string }): Promise<Tenant> {
        const tenant = await this.tenantRepository.create(data);

        // Invalidate cache
        await this.cacheManager.delete(CacheKeys.allTenants());

        return tenant;
    }
}
