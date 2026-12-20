import { createStorageManager, StoragePaths } from '@storage/infrastructure/r2-storage';
import type { Env } from '@shared/domain/types';

export class ListTenantFilesUseCase {
    constructor(private readonly env: Env) { }

    async execute(tenantId: string, limit: number, cursor?: string) {
        const storageManager = createStorageManager(this.env.STORAGE);
        return storageManager.list({
            prefix: `${StoragePaths.tenant(tenantId)}/files`,
            limit,
            cursor,
        });
    }
}
