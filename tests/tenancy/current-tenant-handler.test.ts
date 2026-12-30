import { createClient, type Client } from '@libsql/client';
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it, vi } from 'vite-plus/test';
import type { Env } from '../../src/server/env';

vi.mock('cloudflare:workers', () => ({
  env: { ENVIRONMENT: 'development' },
}));

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');

async function createMigratedClient(): Promise<Client> {
  const client = createClient({ url: ':memory:' });
  const files = readdirSync(join(repoRoot, 'migrations'))
    .filter((name) => name.endsWith('.sql'))
    .sort();
  for (const file of files) {
    await client.executeMultiple(readFileSync(join(repoRoot, 'migrations', file), 'utf8'));
  }
  return client;
}

function d1FromLibsql(client: Client): Env['DB'] {
  return {
    prepare(sql: string) {
      const statement = {
        args: [] as unknown[],
        bind(...args: unknown[]) {
          statement.args = args;
          return statement;
        },
        async all() {
          const result = await client.execute({ sql, args: statement.args });
          return { results: result.rows };
        },
      };
      return statement;
    },
  } as unknown as Env['DB'];
}

function createStartEnv(db: Env['DB']): Env {
  return {
    DB: db,
    CACHE: {} as Env['CACHE'],
    STORAGE: {} as Env['STORAGE'],
    ENVIRONMENT: 'development',
    EMAIL: { send: async () => ({ messageId: 'test-message' }) },
    AUTH_SECRET: 'start-worker-secret-at-least-32-chars',
    WEB_APP_URL: 'http://localhost:3000',
  };
}

describe('current tenant server handler', () => {
  const clients: Client[] = [];

  afterEach(() => {
    while (clients.length > 0) {
      clients.pop()?.close();
    }
  });

  it('returns the resolved congregation for a signed-in member', async () => {
    const client = await createMigratedClient();
    clients.push(client);
    const now = Math.floor(Date.now() / 1000);
    await client.execute({
      sql: `INSERT INTO tenants (id, name, slug, status) VALUES ('north', 'North Hall', 'north-hall', 'active')`,
    });
    await client.execute({
      sql: `INSERT INTO user (id, name, email, email_verified, role, banned, created_at, updated_at)
            VALUES ('member-1', 'Member', 'member@example.test', 1, 'user', 0, ?, ?)`,
      args: [now, now],
    });
    await client.execute({
      sql: `INSERT INTO user_tenants (id, user_id, tenant_id, role, is_elder)
            VALUES ('m1', 'member-1', 'north', 'member', 0)`,
    });

    const { getCurrentTenantHandler } = await import('../../src/functions/tenancy.server');
    const result = await getCurrentTenantHandler(createStartEnv(d1FromLibsql(client)), {
      id: 'member-1',
      role: 'user',
      banned: false,
    });

    expect(result.tenant).toEqual({
      id: 'north',
      name: 'North Hall',
      slug: 'north-hall',
      status: 'active',
    });
    expect(result.membership?.role).toBe('member');
  });

  it('exports a signed-in current-tenant server function', async () => {
    const tenancy = await import('../../src/functions/tenancy');
    expect(tenancy.getCurrentTenantFn).toBeDefined();
    const source = readFileSync(join(repoRoot, 'src/functions/tenancy.ts'), 'utf8');
    expect(source).toMatch(/invitationMiddleware/);
    expect(source).toMatch(/getCurrentTenantHandler/);
  });
});
