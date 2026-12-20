import type { IUserRepository } from '@users/domain/repositories/user.repository';
import { CacheKeys, type CacheManager } from '@cache/infrastructure/kv-cache';
import type { User } from '@shared/infrastructure/db/schema';

export class UpdateUserUseCase {
    constructor(
        private readonly userRepository: IUserRepository,
        private readonly cacheManager: CacheManager
    ) { }

    async execute(id: string, data: Partial<User>): Promise<User | undefined> {
        const user = await this.userRepository.update(id, data);

        if (user) {
            await Promise.all([
                this.cacheManager.delete(CacheKeys.user(id)),
                this.cacheManager.delete(CacheKeys.allUsers())
            ]);
        }

        return user;
    }
}
