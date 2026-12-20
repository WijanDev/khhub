import { createStorageManager, StoragePaths } from '@storage/infrastructure/r2-storage';
import type { Env } from '@shared/domain/types';

export class GetAvatarUseCase {
    constructor(private readonly env: Env) { }

    async execute(userId: string) {
        const storageManager = createStorageManager(this.env.STORAGE);
        const path = StoragePaths.userAvatar(userId);
        return storageManager.download(path);
    }
}
