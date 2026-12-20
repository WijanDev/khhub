import type { IUserRepository } from '../../domain/repositories/user.repository';
import { CacheKeys, CacheTTL, type CacheManager } from '../../../cache/infrastructure/kv-cache';
import type { User } from '../../../db/schema';

export class GetAllUsersUseCase {
    constructor(
        private readonly userRepository: IUserRepository,
        private readonly cacheManager: CacheManager
    ) { }

    async execute(): Promise<User[]> {
        return this.cacheManager.getOrSet(
            CacheKeys.allUsers(),
            async () => this.userRepository.findAll(),
            { ttl: CacheTTL.MEDIUM }
        );
    }
}
