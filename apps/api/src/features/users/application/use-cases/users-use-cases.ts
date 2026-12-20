import type { Context } from 'hono';
import { getUsersUseCases } from '../../../../../../../src/server/users/users-use-cases';

export const getUseCases = (c: Context) => getUsersUseCases(c.env);
