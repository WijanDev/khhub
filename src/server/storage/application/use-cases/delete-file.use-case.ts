import { createStorageManager } from '../../infrastructure/r2-storage';
import type { Env } from '../../../env';

export class DeleteFileUseCase {
    constructor(private readonly env: Env) { }

    async execute(path: string) {
        const storageManager = createStorageManager(this.env.STORAGE);

        const exists = await storageManager.exists(path);
        if (!exists) {
            return false;
        }

        await storageManager.delete(path);
        return true;
    }
}
