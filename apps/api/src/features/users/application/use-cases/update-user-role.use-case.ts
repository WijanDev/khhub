import type { IUserRepository } from '@users/domain/repositories/user.repository';
import { CacheKeys, type CacheManager } from '@cache/infrastructure/kv-cache';
import type { UserTenant } from '@shared/infrastructure/db/schema';

export class UpdateUserRoleUseCase {
    constructor(
        private readonly userRepository: IUserRepository,
        private readonly cacheManager: CacheManager
    ) { }

    async execute(userId: string, tenantId: string, role: string): Promise<UserTenant | undefined> {
        const membership = await this.userRepository.updateTenantRole(userId, tenantId, role);

        if (membership) {
            await Promise.all([
                this.cacheManager.delete(CacheKeys.user(userId)),
                this.cacheManager.delete(CacheKeys.tenantUsers(tenantId))
            ]);
        }

        return membership;
    }
}
