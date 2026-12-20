import { createDb } from "@shared/infrastructure/db";
import { createCacheManager } from "@cache/infrastructure/kv-cache";
import { DrizzleUserRepository } from "@users/infrastructure/persistence/user.repository";
import { createEmailServiceFromEnv } from "@email/service";
import { GetAllUsersUseCase } from "@users/application/use-cases/get-all-users.use-case";
import { GetUserByIdUseCase } from "@users/application/use-cases/get-user-by-id.use-case";
import { UpdateUserUseCase } from "@users/application/use-cases/update-user.use-case";
import { DeleteUserUseCase } from "@users/application/use-cases/delete-user.use-case";
import { AddUserToTenantUseCase } from "@users/application/use-cases/add-user-to-tenant.use-case";
import { UpdateUserRoleUseCase } from "@users/application/use-cases/update-user-role.use-case";
import { RemoveUserFromTenantUseCase } from "@users/application/use-cases/remove-user-from-tenant.use-case";
import { PurgeUsersCacheUseCase } from "@users/application/use-cases/purge-users-cache.use-case";
import { Context } from "hono";

export const getUseCases = (c: Context) => {
    const db = createDb(c.env.DB);
    const cacheManager = createCacheManager(c.env.CACHE);
    const userRepository = new DrizzleUserRepository(db);
    const emailService = createEmailServiceFromEnv(c.env);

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