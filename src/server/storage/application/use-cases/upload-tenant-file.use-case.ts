import { createStorageManager, MaxFileSizes } from '../../infrastructure/r2-storage';
import { createTenantCongregationFileKey } from '../../../tenancy/tenant-data';
import type { Env } from '../../../env';

export class UploadTenantFileUseCase {
    constructor(private readonly env: Env) { }

    async execute(tenantId: string, file: File) {
        if (file.size > MaxFileSizes.default) {
            throw new Error('File too large');
        }

        const storageManager = createStorageManager(this.env.STORAGE);
        const filename = `${Date.now()}-${file.name}`;
        const path = createTenantCongregationFileKey(tenantId, filename);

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
