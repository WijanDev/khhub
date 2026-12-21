import type { Config } from 'drizzle-kit';
import { readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';

function getLocalD1Path(): string {
  const d1Dir = '.wrangler/state/v3/d1/miniflare-D1DatabaseObject';

  if (existsSync(d1Dir)) {
    const files = readdirSync(d1Dir);
    const dbFile = files.find((file) => file.endsWith('.sqlite'));
    if (dbFile) {
      return join(d1Dir, dbFile);
    }
  }

  return '.wrangler/state/v3/d1/miniflare-D1DatabaseObject/db.sqlite';
}

export default {
  schema: './src/server/db/schema.ts',
  out: './migrations',
  dialect: 'sqlite',
  dbCredentials: {
    url: getLocalD1Path(),
  },
} satisfies Config;
