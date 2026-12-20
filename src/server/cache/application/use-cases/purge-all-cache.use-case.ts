import type { CacheManager } from '../../infrastructure/kv-cache';

export class PurgeAllCacheUseCase {
    constructor(private readonly cacheManager: CacheManager) { }

    async execute(): Promise<number> {
        return this.cacheManager.purgeAll();
    }
}
