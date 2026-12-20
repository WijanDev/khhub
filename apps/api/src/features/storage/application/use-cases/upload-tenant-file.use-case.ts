import { createStorageManager, StoragePaths, MaxFileSizes } from '@storage/infrastructure/r2-storage';
import type { Env } from '@shared/domain/types';

export class UploadTenantFileUseCase {
    constructor(private readonly env: Env) { }

    async execute(tenantId: string, file: File) {
        if (file.size > MaxFileSizes.default) {
            throw new Error('File too large');
        }

        const storageManager = createStorageManager(this.env.STORAGE);
        const filename = `${Date.now()}-${file.name}`;
        const path = StoragePaths.tenantFile(tenantId, filename);

        return storageManager.upload(path, file, {
            contentType: file.type,
            metadata: {
                originalName: file.name,
                tenantId,
                uploadedAt: new Date().toISOString(),
            },
        });
    }
}
