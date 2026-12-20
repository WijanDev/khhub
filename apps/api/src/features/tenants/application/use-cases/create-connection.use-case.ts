import type { ITenantRepository } from '@tenants/domain/repositories/tenant.repository';
import { CacheKeys, type CacheManager } from '@cache/infrastructure/kv-cache';
import type { TenantConnection } from '@shared/infrastructure/db/schema';

export class CreateConnectionUseCase {
    constructor(
        private readonly tenantRepository: ITenantRepository,
        private readonly cacheManager: CacheManager
    ) { }

    async execute(data: {
        tenantId: string;
        name: string;
        dbType: string;
        connectionString: string;
        isPrimary: boolean;
    }): Promise<TenantConnection> {
        if (data.isPrimary) {
            await this.tenantRepository.unsetPrimaryConnections(data.tenantId);
        }

        const connection = await this.tenantRepository.createConnection(data);

        await this.cacheManager.delete(CacheKeys.tenantConnections(data.tenantId));

        return connection;
    }
}
