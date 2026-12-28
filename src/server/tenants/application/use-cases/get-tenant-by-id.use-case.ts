import type { ITenantRepository } from '../../domain/repositories/tenant.repository';
import { CacheKeys, CacheTTL, type CacheManager } from '../../../cache/infrastructure/kv-cache';
import type { Tenant } from '../../../db/schema';
import { omitTenantConnectionStrings } from '../../omit-connection-string';

export class GetTenantByIdUseCase {
    constructor(
        private readonly tenantRepository: ITenantRepository,
        private readonly cacheManager: CacheManager
    ) { }

    async execute(id: string): Promise<Tenant | undefined> {
        return this.cacheManager.getOrSet(
            CacheKeys.tenant(id),
            async () => {
                const tenant = await this.tenantRepository.findById(id);
                if (!tenant) {
                    return tenant;
                }
                return omitTenantConnectionStrings(
                    tenant as typeof tenant & { connections?: Array<{ connectionString?: string }> },
                ) as Tenant;
            },
            { ttl: CacheTTL.DEFAULT }
        );
    }
}
