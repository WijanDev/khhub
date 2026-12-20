import { createDb } from '../db';
import { createCacheManager } from '../cache/infrastructure/kv-cache';
import { DrizzleUserRepository } from './infrastructure/persistence/user.repository';
import { createEmailServiceFromEnv } from '../email/service';
import { GetAllUsersUseCase } from './application/use-cases/get-all-users.use-case';
import { GetUserByIdUseCase } from './application/use-cases/get-user-by-id.use-case';
import { UpdateUserUseCase } from './application/use-cases/update-user.use-case';
import { DeleteUserUseCase } from './application/use-cases/delete-user.use-case';
import { AddUserToTenantUseCase } from './application/use-cases/add-user-to-tenant.use-case';
import { UpdateUserRoleUseCase } from './application/use-cases/update-user-role.use-case';
import { RemoveUserFromTenantUseCase } from './application/use-cases/remove-user-from-tenant.use-case';
import { PurgeUsersCacheUseCase } from './application/use-cases/purge-users-cache.use-case';
import type { Env } from '../env';

export const getUsersUseCases = (env: Env) => {
    const db = createDb(env.DB);
    const cacheManager = createCacheManager(env.CACHE);
    const userRepository = new DrizzleUserRepository(db);
    const emailService = createEmailServiceFromEnv(env);

    return {
        getAllUsers: new GetAllUsersUseCase(userRepository, cacheManager),
        getUserById: new GetUserByIdUseCase(userRepository, cacheManager),
        updateUser: new UpdateUserUseCase(userRepository, cacheManager),
        deleteUser: new DeleteUserUseCase(userRepository, cacheManager, emailService),
        addUserToTenant: new AddUserToTenantUseCase(userRepository, cacheManager),
        updateUserRole: new UpdateUserRoleUseCase(userRepository, cacheManager),
        removeUserFromTenant: new RemoveUserFromTenantUseCase(userRepository, cacheManager),
        purgeUsersCache: new PurgeUsersCacheUseCase(cacheManager),
    };
};
