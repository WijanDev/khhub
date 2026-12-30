import { createClient, type Client } from '@libsql/client';
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it } from 'vite-plus/test';
import type { CongregationSqlClient } from '../../src/server/congregations/sql';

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

function sqlFromLibsql(client: Client): CongregationSqlClient {
  return {
    async execute(statement) {
      if (typeof statement === 'string') {
        const result = await client.execute(statement);
        return { rows: result.rows as Array<Record<string, unknown>> };
      }
      const result = await client.execute({
        sql: statement.sql,
        args: (statement.args ?? []) as never[],
      });
      return { rows: result.rows as Array<Record<string, unknown>> };
    },
  };
}

async function insertUser(
  client: Client,
  input: { id: string; email: string; name: string; role: 'user' | 'admin' },
) {
  const now = Math.floor(Date.now() / 1000);
  await client.execute({
    sql: `INSERT INTO user (id, name, email, email_verified, role, banned, created_at, updated_at)
          VALUES (?, ?, ?, 1, ?, 0, ?, ?)`,
    args: [input.id, input.name, input.email, input.role, now, now],
  });
}

async function insertTenant(client: Client) {
  await client.execute({
    sql: `INSERT INTO tenants (id, name, slug, status) VALUES ('north', 'North Hall', 'north-hall', 'active')`,
  });
}

async function insertMembership(
  client: Client,
  input: { userId: string; role: string; isElder?: boolean },
) {
  await client.execute({
    sql: `INSERT INTO user_tenants (id, user_id, tenant_id, role, is_elder) VALUES (?, ?, 'north', ?, ?)`,
    args: [crypto.randomUUID(), input.userId, input.role, input.isElder ? 1 : 0],
  });
}

describe('self-service account deletion rules', () => {
  const clients: Client[] = [];

  afterEach(() => {
    while (clients.length > 0) {
      clients.pop()?.close();
    }
  });

  async function setup() {
    const client = await createMigratedClient();
    clients.push(client);
    await insertUser(client, {
      id: 'admin-1',
      email: 'admin@example.test',
      name: 'Global Admin',
      role: 'admin',
    });
    await insertUser(client, {
      id: 'admin-2',
      email: 'admin2@example.test',
      name: 'Second Admin',
      role: 'admin',
    });
    await insertUser(client, {
      id: 'coord-1',
      email: 'coord@example.test',
      name: 'Coordinator',
      role: 'user',
    });
    await insertUser(client, {
      id: 'member-1',
      email: 'member@example.test',
      name: 'Publisher',
      role: 'user',
    });
    await insertTenant(client);
    await insertMembership(client, { userId: 'coord-1', role: 'coordinator', isElder: true });
    await insertMembership(client, { userId: 'member-1', role: 'member' });
    return sqlFromLibsql(client);
  }

  it('enables Better Auth self-service deletion instead of the admin delete path', () => {
    const source = readFileSync(join(repoRoot, 'src/server/auth/better-auth.ts'), 'utf8');
    expect(source).toMatch(/deleteUser:\s*\{/);
    expect(source).toMatch(/enabled:\s*true/);
    expect(source).toMatch(/beforeDelete/);
    expect(source).not.toMatch(/deleteUserHandler/);
  });

  it('blocks the current coordinator until a successor exists', async () => {
    const sql = await setup();
    const { assertSelfAccountDelete } = await import('../../src/server/auth/self-account-delete');

    await expect(assertSelfAccountDelete(sql, { id: 'coord-1', role: 'user' })).rejects.toThrow(
      /coordinator/i
    );
  });

  it('blocks the last global admin', async () => {
    const client = await createMigratedClient();
    clients.push(client);
    await insertUser(client, {
      id: 'admin-1',
      email: 'admin@example.test',
      name: 'Global Admin',
      role: 'admin',
    });
    const { assertSelfAccountDelete } = await import('../../src/server/auth/self-account-delete');

    await expect(
      assertSelfAccountDelete(sqlFromLibsql(client), { id: 'admin-1', role: 'admin' })
    ).rejects.toThrow(/admin/i);
  });

  it('allows a publisher and a non-last global admin to delete their own account', async () => {
    const sql = await setup();
    const { assertSelfAccountDelete } = await import('../../src/server/auth/self-account-delete');

    await expect(
      assertSelfAccountDelete(sql, { id: 'member-1', role: 'user' })
    ).resolves.toBeUndefined();
    await expect(
      assertSelfAccountDelete(sql, { id: 'admin-2', role: 'admin' })
    ).resolves.toBeUndefined();
  });

  it('falls back to the session role when the stored role is missing', async () => {
    const { assertSelfAccountDelete } = await import('../../src/server/auth/self-account-delete');
    const sql = {
      execute: async (statement: { sql: string }) => {
        if (statement.sql.includes('user_tenants')) {
          return { rows: [] };
        }
        if (statement.sql.includes('FROM user WHERE id')) {
          return { rows: [{}] };
        }
        return { rows: [{ count: 2 }] };
      },
    };

    await expect(
      assertSelfAccountDelete(sql, { id: 'admin-2', role: 'admin' })
    ).resolves.toBeUndefined();
  });

  it('treats a missing admin count as zero and blocks deletion', async () => {
    const { assertSelfAccountDelete } = await import('../../src/server/auth/self-account-delete');
    const sql = {
      execute: async (statement: { sql: string }) => {
        if (statement.sql.includes('user_tenants')) {
          return { rows: [] };
        }
        if (statement.sql.includes('FROM user WHERE id')) {
          return { rows: [{ role: 'admin' }] };
        }
        return { rows: [{}] };
      },
    };

    await expect(assertSelfAccountDelete(sql, { id: 'admin-1', role: 'admin' })).rejects.toThrow(
      /admin/i
    );
  });

  it('turns a blocked self-delete into a Better Auth bad request', async () => {
    const sql = await setup();
    const { rejectDisallowedSelfAccountDelete } = await import('../../src/server/auth/better-auth');

    await expect(rejectDisallowedSelfAccountDelete(sql, { id: 'coord-1' })).rejects.toThrow(
      /coordinator/i
    );
    await expect(
      rejectDisallowedSelfAccountDelete(sql, { id: 'member-1' })
    ).resolves.toBeUndefined();

    const lastAdminClient = await createMigratedClient();
    clients.push(lastAdminClient);
    await insertUser(lastAdminClient, {
      id: 'admin-1',
      email: 'admin@example.test',
      name: 'Global Admin',
      role: 'admin',
    });
    await expect(
      rejectDisallowedSelfAccountDelete(sqlFromLibsql(lastAdminClient), { id: 'admin-1' })
    ).rejects.toThrow(/admin/i);
  });

  it('uses a fallback message when self-delete fails without an Error', async () => {
    const { rejectDisallowedSelfAccountDelete } = await import('../../src/server/auth/better-auth');
    const sql = {
      execute: async () => {
        throw 'blocked';
      },
    };

    await expect(rejectDisallowedSelfAccountDelete(sql, { id: 'member-1' })).rejects.toThrow(
      'Account deletion is not allowed'
    );
  });
});
