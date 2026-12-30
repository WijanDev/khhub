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
  input: { id: string; email: string; name: string; role: 'user' | 'admin' }
) {
  const now = Math.floor(Date.now() / 1000);
  await client.execute({
    sql: `INSERT INTO user (id, name, email, email_verified, role, banned, created_at, updated_at)
          VALUES (?, ?, ?, 1, ?, 0, ?, ?)`,
    args: [input.id, input.name, input.email, input.role, now, now],
  });
}

async function insertTenant(
  client: Client,
  input: { id: string; name: string; slug: string; status: string }
) {
  await client.execute({
    sql: `INSERT INTO tenants (id, name, slug, status) VALUES (?, ?, ?, ?)`,
    args: [input.id, input.name, input.slug, input.status],
  });
}

async function insertMembership(
  client: Client,
  input: { userId: string; tenantId: string; role: string; isElder?: boolean }
) {
  await client.execute({
    sql: `INSERT INTO user_tenants (id, user_id, tenant_id, role, is_elder) VALUES (?, ?, ?, ?, ?)`,
    args: [crypto.randomUUID(), input.userId, input.tenantId, input.role, input.isElder ? 1 : 0],
  });
}

describe('global admin congregation membership', () => {
  const clients: Client[] = [];

  afterEach(() => {
    while (clients.length > 0) {
      clients.pop()?.close();
    }
  });

  async function setup() {
    const client = await createMigratedClient();
    clients.push(client);
    await insertTenant(client, {
      id: 'north',
      name: 'North Hall',
      slug: 'north-hall',
      status: 'active',
    });
    await insertTenant(client, {
      id: 'waiting',
      name: 'Waiting Hall',
      slug: 'waiting-hall',
      status: 'inactive',
    });
    await insertUser(client, {
      id: 'admin-1',
      email: 'admin@example.test',
      name: 'Admin',
      role: 'admin',
    });
    await insertUser(client, {
      id: 'admin-member',
      email: 'admin-member@example.test',
      name: 'Admin Member',
      role: 'admin',
    });
    await insertUser(client, {
      id: 'admin-waiting',
      email: 'admin-waiting@example.test',
      name: 'Admin Waiting',
      role: 'admin',
    });
    await insertUser(client, {
      id: 'admin-coord',
      email: 'admin-coord@example.test',
      name: 'Admin Coordinator',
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
    await insertMembership(client, {
      userId: 'coord-1',
      tenantId: 'north',
      role: 'coordinator',
      isElder: true,
    });
    await insertMembership(client, {
      userId: 'elder-2',
      tenantId: 'north',
      role: 'member',
      isElder: true,
    });
    await insertMembership(client, {
      userId: 'admin-member',
      tenantId: 'north',
      role: 'member',
    });
    await insertMembership(client, {
      userId: 'admin-waiting',
      tenantId: 'waiting',
      role: 'member',
    });
    await insertMembership(client, {
      userId: 'admin-coord',
      tenantId: 'waiting',
      role: 'coordinator',
      isElder: true,
    });
    return { client, sql: sqlFromLibsql(client) };
  }

  it('resolves an admin congregation membership as the current tenant and keeps the admin flag', async () => {
    const { sql } = await setup();
    const { resolveCurrentTenant } = await import('../../src/server/tenancy/current-tenant');

    const current = await resolveCurrentTenant(sql, {
      id: 'admin-member',
      role: 'admin',
      banned: false,
    });

    expect(current.isAdmin).toBe(true);
    expect(current.tenant).toEqual({
      id: 'north',
      name: 'North Hall',
      slug: 'north-hall',
      status: 'active',
    });
    expect(current.membership).toEqual({
      tenantId: 'north',
      role: 'member',
      isElder: false,
    });
  });

  it('lets an admin with membership open congregation access as that member', async () => {
    const { sql } = await setup();
    const { getCongregationAccess } = await import('../../src/server/congregations/congregations');

    const access = await getCongregationAccess(sql, {
      id: 'admin-member',
      role: 'admin',
      banned: false,
    });

    expect(access.kind).toBe('active');
    expect(access.tenant?.id).toBe('north');
    expect(access.isCoordinator).toBe(false);
  });

  it('does not show the waiting screen when the admin congregation is inactive', async () => {
    const { sql } = await setup();
    const { getCongregationAccess } = await import('../../src/server/congregations/congregations');

    const publisherAdmin = await getCongregationAccess(sql, {
      id: 'admin-waiting',
      role: 'admin',
      banned: false,
    });
    expect(publisherAdmin.kind).not.toBe('waiting');
    expect(publisherAdmin.tenant?.id).toBe('waiting');
    expect(publisherAdmin.congregationActive).toBe(false);

    const coordinatorAdmin = await getCongregationAccess(sql, {
      id: 'admin-coord',
      role: 'admin',
      banned: false,
    });
    expect(coordinatorAdmin.kind).not.toBe('waiting');
    expect(coordinatorAdmin.isCoordinator).toBe(true);
    expect(coordinatorAdmin.tenant?.id).toBe('waiting');
  });

  it('keeps global admin congregation access when the admin has no membership', async () => {
    const { sql } = await setup();
    const { getCongregationAccess } = await import('../../src/server/congregations/congregations');
    const { resolveCurrentTenant } = await import('../../src/server/tenancy/current-tenant');

    const access = await getCongregationAccess(sql, {
      id: 'admin-1',
      role: 'admin',
      banned: false,
    });
    const current = await resolveCurrentTenant(sql, {
      id: 'admin-1',
      role: 'admin',
      banned: false,
    });

    expect(access.kind).toBe('admin');
    expect(current.isAdmin).toBe(true);
    expect(current.tenant).toBeNull();
  });

  it('shows coordinator congregation powers when the admin membership is coordinator', async () => {
    const { sql } = await setup();
    const { getCongregationAccess } = await import('../../src/server/congregations/congregations');

    const access = await getCongregationAccess(sql, {
      id: 'admin-coord',
      role: 'admin',
      banned: false,
    });

    expect(access.isCoordinator).toBe(true);
    expect(access.tenant?.name).toBe('Waiting Hall');
  });

  it('rejects the admin appointing themselves as elder or coordinator', async () => {
    const { sql } = await setup();
    const domain = await import('../../src/server/congregations/congregations');
    const adminMember = { id: 'admin-member', role: 'admin', banned: false };

    await expect(
      domain.markCongregationElder(sql, adminMember, { tenantId: 'north', userId: 'admin-member' })
    ).rejects.toThrow(/appoint themselves/);
    await expect(
      domain.assignCoordinator(sql, adminMember, { tenantId: 'north', userId: 'admin-member' })
    ).rejects.toThrow(/appoint themselves/);
    await expect(
      domain.replaceCoordinator(sql, adminMember, {
        tenantId: 'north',
        successorUserId: 'admin-member',
      })
    ).rejects.toThrow(/appoint themselves/);
  });

  it('lets another coordinator appoint the admin elder as coordinator', async () => {
    const { client, sql } = await setup();
    const domain = await import('../../src/server/congregations/congregations');
    await client.execute({
      sql: `UPDATE user_tenants SET is_elder = 1 WHERE user_id = ? AND tenant_id = ?`,
      args: ['admin-member', 'north'],
    });

    const replaced = await domain.replaceCoordinator(
      sql,
      { id: 'coord-1', role: 'user', banned: false },
      { tenantId: 'north', successorUserId: 'admin-member' }
    );

    expect(replaced.userId).toBe('admin-member');
    expect(replaced.role).toBe('coordinator');
    const access = await domain.getCongregationAccess(sql, {
      id: 'admin-member',
      role: 'admin',
      banned: false,
    });
    expect(access.isCoordinator).toBe(true);
    expect(access.kind).toBe('active');
  });

  it('still requires an elder mark before the admin can be appointed coordinator', async () => {
    const { sql } = await setup();
    const domain = await import('../../src/server/congregations/congregations');

    await expect(
      domain.replaceCoordinator(
        sql,
        { id: 'admin-1', role: 'admin', banned: false },
        { tenantId: 'north', successorUserId: 'admin-member' }
      )
    ).rejects.toThrow(/elder/);
  });
});
