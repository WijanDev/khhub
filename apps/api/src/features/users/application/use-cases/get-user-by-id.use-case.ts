import type { IUserRepository } from '@users/domain/repositories/user.repository';
import { CacheKeys, CacheTTL, type CacheManager } from '@cache/infrastructure/kv-cache';
import type { User } from '@shared/infrastructure/db/schema';

export class GetUserByIdUseCase {
    constructor(
        private readonly userRepository: IUserRepository,
        private readonly cacheManager: CacheManager
    ) { }

    async execute(id: string): Promise<(User & { tenants: { tenant: any; role: string }[] }) | null> {
        return this.cacheManager.getOrSet(
            CacheKeys.user(id),
            async () => this.userRepository.findByIdWithTenants(id),
            { ttl: CacheTTL.DEFAULT }
        );
    }
}
