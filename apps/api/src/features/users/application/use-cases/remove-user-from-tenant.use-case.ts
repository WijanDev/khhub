import type { IUserRepository } from '@users/domain/repositories/user.repository';
import { CacheKeys, type CacheManager } from '@cache/infrastructure/kv-cache';
import type { UserTenant } from '@shared/infrastructure/db/schema';

export class RemoveUserFromTenantUseCase {
    constructor(
        private readonly userRepository: IUserRepository,
        private readonly cacheManager: CacheManager
    ) { }

    async execute(userId: string, tenantId: string): Promise<UserTenant | undefined> {
        const membership = await this.userRepository.removeTenantMembership(userId, tenantId);

        if (membership) {
            await Promise.all([
                this.cacheManager.delete(CacheKeys.user(userId)),
                this.cacheManager.delete(CacheKeys.tenantUsers(tenantId))
            ]);
        }

        return membership;
    }
}
