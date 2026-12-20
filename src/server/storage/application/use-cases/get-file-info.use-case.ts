import { createStorageManager } from '../../infrastructure/r2-storage';
import type { Env } from '../../../env';

export class GetFileInfoUseCase {
    constructor(private readonly env: Env) { }

    async execute(path: string) {
        const storageManager = createStorageManager(this.env.STORAGE);
        return storageManager.head(path);
    }
}
