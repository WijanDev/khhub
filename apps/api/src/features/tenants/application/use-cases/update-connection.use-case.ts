import type { ITenantRepository } from '@tenants/domain/repositories/tenant.repository';
import { CacheKeys, type CacheManager } from '@cache/infrastructure/kv-cache';
import type { TenantConnection } from '@shared/infrastructure/db/schema';

export class UpdateConnectionUseCase {
    constructor(
        private readonly tenantRepository: ITenantRepository,
        private readonly cacheManager: CacheManager
    ) { }

    async execute(
        tenantId: string,
        connectionId: string,
        data: Partial<TenantConnection>
    ): Promise<TenantConnection | undefined> {
        if (data.isPrimary) {
            await this.tenantRepository.unsetPrimaryConnections(tenantId);
        }

        const connection = await this.tenantRepository.updateConnection(connectionId, data);

        if (connection) {
            await this.cacheManager.delete(CacheKeys.tenantConnections(tenantId));
        }

        return connection;
    }
}
