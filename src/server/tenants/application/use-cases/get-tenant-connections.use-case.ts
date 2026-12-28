import type { ITenantRepository } from '../../domain/repositories/tenant.repository';
import { CacheKeys, CacheTTL, type CacheManager } from '../../../cache/infrastructure/kv-cache';
import type { TenantConnection } from '../../../db/schema';
import { omitConnectionString } from '../../omit-connection-string';

export class GetTenantConnectionsUseCase {
    constructor(
        private readonly tenantRepository: ITenantRepository,
        private readonly cacheManager: CacheManager
    ) { }

    async execute(tenantId: string): Promise<Array<Omit<TenantConnection, 'connectionString'>>> {
        return this.cacheManager.getOrSet(
            CacheKeys.tenantConnections(tenantId),
            async () => {
                const connections = await this.tenantRepository.findConnections(tenantId);
                return connections.map((connection) => omitConnectionString(connection));
            },
            { ttl: CacheTTL.LONG }
        );
    }
}
