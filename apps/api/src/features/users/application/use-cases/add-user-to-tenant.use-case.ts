import type { IUserRepository } from '@users/domain/repositories/user.repository';
import { CacheKeys, type CacheManager } from '@cache/infrastructure/kv-cache';
import type { UserTenant } from '@shared/infrastructure/db/schema';

export class AddUserToTenantUseCase {
    constructor(
        private readonly userRepository: IUserRepository,
        private readonly cacheManager: CacheManager
    ) { }

    async execute(userId: string, tenantId: string, role: string): Promise<UserTenant> {
        const membership = await this.userRepository.addTenantMembership(userId, tenantId, role);

        await Promise.all([
            this.cacheManager.delete(CacheKeys.user(userId)),
            this.cacheManager.delete(CacheKeys.tenantUsers(tenantId))
        ]);

        return membership;
    }
}
