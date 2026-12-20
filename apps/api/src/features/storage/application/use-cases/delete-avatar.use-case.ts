import { createStorageManager, StoragePaths } from '@storage/infrastructure/r2-storage';
import type { Env } from '@shared/domain/types';

export class DeleteAvatarUseCase {
    constructor(private readonly env: Env) { }

    async execute(userId: string) {
        const storageManager = createStorageManager(this.env.STORAGE);
        const path = StoragePaths.userAvatar(userId);

        const exists = await storageManager.exists(path);
        if (!exists) {
            return false;
        }

        await storageManager.delete(path);
        return true;
    }
}
