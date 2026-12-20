import type { ITenantRepository } from '../../domain/repositories/tenant.repository';
import { CacheKeys, type CacheManager } from '../../../cache/infrastructure/kv-cache';
import type { TenantConnection } from '../../../db/schema';

export class DeleteConnectionUseCase {
    constructor(
        private readonly tenantRepository: ITenantRepository,
        private readonly cacheManager: CacheManager
    ) { }

    async execute(tenantId: string, connectionId: string): Promise<TenantConnection | undefined> {
        const connection = await this.tenantRepository.deleteConnection(connectionId);

        if (connection) {
            await Promise.all([
                this.cacheManager.delete(CacheKeys.tenantConnections(tenantId)),
                this.cacheManager.delete(CacheKeys.tenant(tenantId)),
            ]);
        }

        return connection;
    }
}
