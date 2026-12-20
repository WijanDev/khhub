import { createStorageManager, StoragePaths } from '../../infrastructure/r2-storage';
import type { Env } from '../../../env';

export class GetAvatarUseCase {
    constructor(private readonly env: Env) { }

    async execute(userId: string) {
        const storageManager = createStorageManager(this.env.STORAGE);
        const path = StoragePaths.userAvatar(userId);
        return storageManager.download(path);
    }
}
