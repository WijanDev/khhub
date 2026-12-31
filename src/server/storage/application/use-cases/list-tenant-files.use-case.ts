import { createStorageManager } from '../../infrastructure/r2-storage';
import { createTenantCongregationFilesPrefix } from '../../../tenancy/tenant-data';
import type { Env } from '../../../env';

export class ListTenantFilesUseCase {
    constructor(private readonly env: Env) { }

    async execute(tenantId: string, limit: number, cursor?: string) {
        const storageManager = createStorageManager(this.env.STORAGE);
        return storageManager.list({
            prefix: createTenantCongregationFilesPrefix(tenantId),
            limit,
            cursor,
        });
    }
}
