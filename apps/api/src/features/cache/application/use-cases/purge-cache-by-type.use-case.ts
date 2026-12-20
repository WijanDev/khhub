import type { CacheManager } from '@cache/infrastructure/kv-cache';

export class PurgeCacheByTypeUseCase {
    constructor(private readonly cacheManager: CacheManager) { }

    async execute(type: 'users' | 'tenants' | 'sessions'): Promise<number> {
        return this.cacheManager.purgeByType(type);
    }
}
