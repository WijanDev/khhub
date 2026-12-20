import type { Context } from 'hono';
import { getStorageUseCases } from '../../../../../../../src/server/storage/storage-use-cases';

export const getUseCases = (c: Context) => getStorageUseCases(c.env);
