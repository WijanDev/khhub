import { createStorageManager } from '@storage/infrastructure/r2-storage';
import type { Env } from '@shared/domain/types';

export class DownloadFileUseCase {
    constructor(private readonly env: Env) { }

    async execute(path: string) {
        const storageManager = createStorageManager(this.env.STORAGE);
        return storageManager.download(path);
    }
}
