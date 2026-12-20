import { createStorageManager, StoragePaths, AllowedFileTypes, MaxFileSizes } from '@storage/infrastructure/r2-storage';
import type { Env } from '@shared/domain/types';

export class UploadAvatarUseCase {
    constructor(private readonly env: Env) { }

    async execute(userId: string, file: File) {
        if (!AllowedFileTypes.images.includes(file.type)) {
            throw new Error('Invalid file type. Only images allowed.');
        }

        if (file.size > MaxFileSizes.avatar) {
            throw new Error('File too large. Max 5MB for avatars.');
        }

        const storageManager = createStorageManager(this.env.STORAGE);
        const path = StoragePaths.userAvatar(userId);

        // Delete existing avatar if any
        await storageManager.delete(path).catch(() => { });

        return storageManager.upload(path, file, {
            contentType: file.type,
            cacheControl: 'public, max-age=86400',
            metadata: {
                userId,
                uploadedAt: new Date().toISOString(),
            },
        });
    }
}
