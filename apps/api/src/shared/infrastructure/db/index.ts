import { drizzle } from 'drizzle-orm/d1';
import * as schema from '@/shared/infrastructure/db/schema';

export function createDb(d1: D1Database) {
  return drizzle(d1, { schema });
}

export type Database = ReturnType<typeof createDb>;

// Re-export schema and types
export * from '@/shared/infrastructure/db/schema';

