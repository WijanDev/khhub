import { createClient, type Client } from '@libsql/client';
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it, vi } from 'vite-plus/test';
import type { Env } from '../../src/server/env';

vi.mock('cloudflare:workers', () => ({
  env: {
    ENVIRONMENT: 'development',
  },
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
    CACHE: {
      get: async () => null,
      put: async () => undefined,
      delete: async () => undefined,
    } as unknown as Env['CACHE'],
    STORAGE: {} as Env['STORAGE'],
    ENVIRONMENT: 'development',
    EMAIL: { send: async () => ({ messageId: 'test-message' }) },
    AUTH_SECRET: 'start-worker-secret-at-least-32-chars',
    WEB_APP_URL: 'http://localhost:3000',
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

describe('leftover tenant and membership bypasses', () => {
  const clients: Client[] = [];

  afterEach(() => {
    while (clients.length > 0) {
      clients.pop()?.close();
    }
  });

  async function seedCongregation() {
    const domain = await import('../../src/server/congregations/congregations');
    const client = await createMigratedClient();
    clients.push(client);
    await insertUser(client, {
      id: 'admin-1',
      email: 'admin@example.test',
      name: 'Global Admin',
      role: 'admin',
    });
    await insertUser(client, {
      id: 'coord-1',
      email: 'coord@example.test',
      name: 'Coordinator',
      role: 'user',
    });
    await insertUser(client, {
      id: 'elder-2',
      email: 'elder@example.test',
      name: 'Elder Two',
      role: 'user',
    });
    const created = await domain.createCongregation(
      client,
      { id: 'admin-1', role: 'admin', banned: false },
      { name: 'North Hall', slug: 'north-hall' },
    );
    await client.execute({
      sql: `INSERT INTO user_tenants (id, user_id, tenant_id, role, is_elder) VALUES (?, ?, ?, ?, ?)`,
      args: ['m1', 'coord-1', created.id, 'member', 1],
    });
    await client.execute({
      sql: `INSERT INTO user_tenants (id, user_id, tenant_id, role, is_elder) VALUES (?, ?, ?, ?, ?)`,
      args: ['m2', 'elder-2', created.id, 'member', 1],
    });
    return { client, created, env: createStartEnv(d1FromLibsql(client)), domain };
  }

  it('rejects leftover tenant updates that change lifecycle status', async () => {
    const { created, env } = await seedCongregation();
    const { updateTenantHandler } = await import('../../src/functions/tenants.server');

    await expect(
      updateTenantHandler(env, { id: created.id, status: 'active' }),
    ).rejects.toThrow(/activation or archive/);

    const row = await clients[0]!.execute({
      sql: 'SELECT status FROM tenants WHERE id = ?',
      args: [created.id],
    });
    expect(row.rows[0]?.status).toBe('inactive');
  });

  it('rejects leftover membership writes that assign, demote, or remove the coordinator', async () => {
    const { created, env, domain, client } = await seedCongregation();
    await domain.assignCoordinator(
      client,
      { id: 'admin-1', role: 'admin', banned: false },
      { tenantId: created.id, userId: 'coord-1' },
    );
    const users = await import('../../src/functions/users.server');

    await expect(
      users.addUserToTenantHandler(env, {
        id: 'elder-2',
        tenant_id: created.id,
        role: 'coordinator',
      }),
    ).rejects.toThrow(/Assign or replace/);
    await expect(
      users.updateUserRoleHandler(env, {
        id: 'coord-1',
        tenantId: created.id,
        role: 'member',
      }),
    ).rejects.toThrow(/Replace the coordinator/);
    await expect(
      users.updateUserRoleHandler(env, {
        id: 'elder-2',
        tenantId: created.id,
        role: 'coordinator',
      }),
    ).rejects.toThrow(/Assign or replace/);
    await expect(
      users.removeUserFromTenantHandler(env, {
        id: 'coord-1',
        tenantId: created.id,
      }),
    ).rejects.toThrow(/Replace the coordinator/);
    await expect(users.deleteUserHandler(env, { id: 'coord-1' })).rejects.toThrow(
      /Replace the coordinator/,
    );

    const coordinators = await client.execute({
      sql: `SELECT user_id FROM user_tenants WHERE tenant_id = ? AND role = 'coordinator'`,
      args: [created.id],
    });
    expect(coordinators.rows).toHaveLength(1);
    expect(coordinators.rows[0]?.user_id).toBe('coord-1');
  });

  it('lets the current coordinator list members of the same congregation', async () => {
    const { created, domain, client } = await seedCongregation();
    await domain.assignCoordinator(
      client,
      { id: 'admin-1', role: 'admin', banned: false },
      { tenantId: created.id, userId: 'coord-1' },
    );

    const members = await domain.listCongregationMembers(
      client,
      { id: 'coord-1', role: 'user', banned: false },
      { tenantId: created.id },
    );
    expect(members.map((member) => member.userId).sort()).toEqual(['coord-1', 'elder-2']);

    await expect(
      domain.listCongregationMembers(
        client,
        { id: 'elder-2', role: 'user', banned: false },
        { tenantId: created.id },
      ),
    ).rejects.toThrow(/Forbidden|coordinator member list/);
  });

  it('keeps exactly one coordinator if replacement fails after the current coordinator is demoted', async () => {
    const { created, domain, client } = await seedCongregation();
    await domain.assignCoordinator(
      client,
      { id: 'admin-1', role: 'admin', banned: false },
      { tenantId: created.id, userId: 'coord-1' },
    );

    const failingClient = {
      execute: async (statement: string | { sql: string; args?: unknown[] }) => {
        const sql = typeof statement === 'string' ? statement : statement.sql;
        const args = typeof statement === 'string' ? [] : (statement.args ?? []);
        if (
          sql.includes('UPDATE user_tenants') &&
          args.includes('coordinator') &&
          args.includes('elder-2')
        ) {
          throw new Error('successor write failed');
        }
        return client.execute(statement);
      },
      batch: async () => {
        throw new Error('successor write failed');
      },
    };

    await expect(
      domain.replaceCoordinator(
        failingClient,
        { id: 'admin-1', role: 'admin', banned: false },
        { tenantId: created.id, successorUserId: 'elder-2' },
      ),
    ).rejects.toThrow(/successor write failed/);

    const coordinators = await client.execute({
      sql: `SELECT user_id FROM user_tenants WHERE tenant_id = ? AND role = 'coordinator'`,
      args: [created.id],
    });
    expect(coordinators.rows).toHaveLength(1);
    expect(coordinators.rows[0]?.user_id).toBe('coord-1');

    const sequentialClient = {
      execute: failingClient.execute,
    };
    await expect(
      domain.replaceCoordinator(
        sequentialClient,
        { id: 'admin-1', role: 'admin', banned: false },
        { tenantId: created.id, successorUserId: 'elder-2' },
      ),
    ).rejects.toThrow(/successor write failed/);

    const restored = await client.execute({
      sql: `SELECT user_id FROM user_tenants WHERE tenant_id = ? AND role = 'coordinator'`,
      args: [created.id],
    });
    expect(restored.rows).toHaveLength(1);
    expect(restored.rows[0]?.user_id).toBe('coord-1');
  });
});
