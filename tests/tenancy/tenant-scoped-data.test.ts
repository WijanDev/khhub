import { createClient, type Client } from '@libsql/client';
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it } from 'vite-plus/test';
import { createD1CongregationClient } from '../../src/server/congregations/sql';
import { sqlText } from '../../src/server/sql-text';
import {
  createTenantCongregationFileKey,
  createTenantScopedData,
} from '../../src/server/tenancy/tenant-data';
import type { Env } from '../../src/server/env';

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
    async batch(statements: Array<{ all: () => Promise<unknown> }>) {
      for (const statement of statements) {
        await statement.all();
      }
    },
  } as unknown as Env['DB'];
}

async function insertTenant(
  client: Client,
  input: { id: string; name: string; slug: string },
) {
  await client.execute({
    sql: `INSERT INTO tenants (id, name, slug, status) VALUES (?, ?, ?, 'active')`,
    args: [input.id, input.name, input.slug],
  });
}

async function insertUser(
  client: Client,
  input: { id: string; email: string; name: string },
) {
  const now = Math.floor(Date.now() / 1000);
  await client.execute({
    sql: `INSERT INTO user (id, name, email, email_verified, role, banned, created_at, updated_at)
          VALUES (?, ?, ?, 1, 'user', 0, ?, ?)`,
    args: [input.id, input.name, input.email, now, now],
  });
}

async function insertMembership(
  client: Client,
  input: { id: string; userId: string; tenantId: string; role: string },
) {
  await client.execute({
    sql: `INSERT INTO user_tenants (id, user_id, tenant_id, role, is_elder) VALUES (?, ?, ?, ?, 0)`,
    args: [input.id, input.userId, input.tenantId, input.role],
  });
}

describe('tenant-scoped data layer', () => {
  const clients: Client[] = [];

  afterEach(() => {
    while (clients.length > 0) {
      clients.pop()?.close();
    }
  });

  it('rejects a missing tenant id before any congregation query runs', async () => {
    const client = await createMigratedClient();
    clients.push(client);
    const sql = createD1CongregationClient(d1FromLibsql(client));

    expect(() => createTenantScopedData(sql, '')).toThrow(/tenant/i);
    expect(() => createTenantScopedData(sql, '   ')).toThrow(/tenant/i);
  });

  it('rejects a congregation query that omits the tenant_id filter', async () => {
    const client = await createMigratedClient();
    clients.push(client);
    await insertTenant(client, { id: 'north', name: 'North Hall', slug: 'north-hall' });
    await insertTenant(client, { id: 'south', name: 'South Hall', slug: 'south-hall' });
    await insertUser(client, { id: 'n1', email: 'north@example.test', name: 'North Member' });
    await insertUser(client, { id: 's1', email: 'south@example.test', name: 'South Member' });
    await insertMembership(client, { id: 'mn', userId: 'n1', tenantId: 'north', role: 'member' });
    await insertMembership(client, { id: 'ms', userId: 's1', tenantId: 'south', role: 'member' });

    const sql = createD1CongregationClient(d1FromLibsql(client));
    const north = createTenantScopedData(sql, 'north');

    await expect(north.execute('SELECT user_id, tenant_id FROM user_tenants')).rejects.toThrow(
      /tenant_id/,
    );
    await expect(
      north.execute({
        sql: 'SELECT user_id FROM user_tenants WHERE user_id = ?',
        args: ['s1'],
      }),
    ).rejects.toThrow(/tenant_id/);
  });

  it('reads and writes only the bound congregation when two fake congregations exist', async () => {
    const client = await createMigratedClient();
    clients.push(client);
    await insertTenant(client, { id: 'north', name: 'North Hall', slug: 'north-hall' });
    await insertTenant(client, { id: 'south', name: 'South Hall', slug: 'south-hall' });
    await insertUser(client, { id: 'n1', email: 'north@example.test', name: 'North Member' });
    await insertUser(client, { id: 's1', email: 'south@example.test', name: 'South Member' });
    await insertMembership(client, { id: 'mn', userId: 'n1', tenantId: 'north', role: 'member' });
    await insertMembership(client, { id: 'ms', userId: 's1', tenantId: 'south', role: 'member' });

    const sql = createD1CongregationClient(d1FromLibsql(client));
    const north = createTenantScopedData(sql, 'north');
    const south = createTenantScopedData(sql, 'south');

    const northRows = await north.execute({
      sql: 'SELECT user_id, tenant_id FROM user_tenants WHERE tenant_id = ?',
      args: ['north'],
    });
    expect(northRows.rows.map((row) => row.user_id)).toEqual(['n1']);
    expect(northRows.rows.every((row) => row.tenant_id === 'north')).toBe(true);

    await expect(
      north.execute({
        sql: 'SELECT user_id FROM user_tenants WHERE tenant_id = ?',
        args: ['south'],
      }),
    ).rejects.toThrow(/tenant/i);

    await north.execute({
      sql: `UPDATE user_tenants SET role = 'viewer', updated_at = datetime('now') WHERE tenant_id = ?`,
      args: ['north'],
    });

    const southAfterWrite = await south.execute({
      sql: 'SELECT user_id, role, tenant_id FROM user_tenants WHERE tenant_id = ?',
      args: ['south'],
    });
    expect(southAfterWrite.rows).toEqual([
      expect.objectContaining({ user_id: 's1', role: 'member', tenant_id: 'south' }),
    ]);

    await expect(
      north.execute({
        sql: `INSERT INTO user_tenants (id, user_id, tenant_id, role, is_elder) VALUES (?, ?, ?, 'member', 0)`,
        args: ['cross', 's1', 'south'],
      }),
    ).rejects.toThrow(/tenant/i);
  });

  it('rejects a scoped query that can still return or change another congregation', async () => {
    const client = await createMigratedClient();
    clients.push(client);
    await insertTenant(client, { id: 'north', name: 'North Hall', slug: 'north-hall' });
    await insertTenant(client, { id: 'south', name: 'South Hall', slug: 'south-hall' });
    await insertUser(client, { id: 'n1', email: 'north@example.test', name: 'North Member' });
    await insertUser(client, { id: 's1', email: 'south@example.test', name: 'South Member' });
    await insertMembership(client, { id: 'mn', userId: 'n1', tenantId: 'north', role: 'member' });
    await insertMembership(client, { id: 'ms', userId: 's1', tenantId: 'south', role: 'member' });

    const sql = createD1CongregationClient(d1FromLibsql(client));
    const north = createTenantScopedData(sql, 'north');

    await expect(
      north.execute({
        sql: 'SELECT user_id, tenant_id FROM user_tenants WHERE tenant_id = ? OR user_id = ?',
        args: ['south', 'north'],
      }),
    ).rejects.toThrow(/tenant/i);
    await expect(
      north.execute({
        sql: 'SELECT user_id, tenant_id FROM user_tenants WHERE tenant_id = ? OR 1=1',
        args: ['north'],
      }),
    ).rejects.toThrow(/tenant/i);
    await expect(
      north.execute({
        sql: `UPDATE user_tenants SET role = 'viewer' WHERE tenant_id = ? OR user_id = ?`,
        args: ['south', 'north'],
      }),
    ).rejects.toThrow(/tenant/i);
    await expect(
      north.execute({
        sql: `INSERT INTO user_tenants (id, user_id, tenant_id, role, is_elder) VALUES (?, ?, ?, 'member', 0)`,
        args: ['north', 's2', 'south'],
      }),
    ).rejects.toThrow(/tenant/i);

    const southMembership = await client.execute({
      sql: 'SELECT user_id, role, tenant_id FROM user_tenants WHERE tenant_id = ?',
      args: ['south'],
    });
    expect(southMembership.rows).toEqual([
      expect.objectContaining({ user_id: 's1', role: 'member', tenant_id: 'south' }),
    ]);
  });

  it('rejects remaining statements that can still read or change another congregation', async () => {
    const client = await createMigratedClient();
    clients.push(client);
    await insertTenant(client, { id: 'north', name: 'North Hall', slug: 'north-hall' });
    await insertTenant(client, { id: 'south', name: 'South Hall', slug: 'south-hall' });
    await insertUser(client, { id: 'n1', email: 'north@example.test', name: 'North Member' });
    await insertUser(client, { id: 's1', email: 'south@example.test', name: 'South Member' });
    await insertMembership(client, { id: 'mn', userId: 'n1', tenantId: 'north', role: 'member' });
    await insertMembership(client, { id: 'ms', userId: 's1', tenantId: 'south', role: 'member' });

    const sql = createD1CongregationClient(d1FromLibsql(client));
    const north = createTenantScopedData(sql, 'north');

    await expect(
      north.execute({
        sql: 'SELECT user_id, tenant_id, tenant_id = ? AS scoped FROM user_tenants',
        args: ['north'],
      }),
    ).rejects.toThrow(/tenant/i);
    await expect(
      north.execute({
        sql: 'SELECT user_id, tenant_id FROM user_tenants WHERE NOT tenant_id = ?',
        args: ['north'],
      }),
    ).rejects.toThrow(/tenant/i);
    await expect(
      north.execute({
        sql: 'DELETE FROM user_tenants WHERE NOT tenant_id = ?',
        args: ['north'],
      }),
    ).rejects.toThrow(/tenant/i);
    await expect(
      north.execute({
        sql: `UPDATE user_tenants SET role = CASE WHEN tenant_id = ? THEN role ELSE 'viewer' END`,
        args: ['north'],
      }),
    ).rejects.toThrow(/tenant/i);
    await expect(
      north.execute({
        sql: `UPDATE user_tenants SET tenant_id = 'south' WHERE tenant_id = ?`,
        args: ['north'],
      }),
    ).rejects.toThrow(/tenant/i);
    await expect(
      north.execute({
        sql: `SELECT user_id, tenant_id FROM user_tenants WHERE role != '?' AND tenant_id = ?`,
        args: ['south', 'north'],
      }),
    ).rejects.toThrow(/tenant/i);
    await expect(
      north.execute({
        sql: `SELECT user_id, tenant_id, (SELECT tenant_id FROM user_tenants WHERE user_id = 's1') AS leaked
              FROM user_tenants WHERE tenant_id = ?`,
        args: ['north'],
      }),
    ).rejects.toThrow(/tenant/i);

    const remaining = await client.execute({
      sql: 'SELECT user_id, role, tenant_id FROM user_tenants ORDER BY tenant_id',
    });
    expect(remaining.rows).toEqual([
      expect.objectContaining({ user_id: 'n1', role: 'member', tenant_id: 'north' }),
      expect.objectContaining({ user_id: 's1', role: 'member', tenant_id: 'south' }),
    ]);
  });

  it('keeps congregation file keys under the tenant-bound R2 prefix', () => {
    expect(createTenantCongregationFileKey('north', 'report.pdf')).toBe(
      'tenants/north/files/report.pdf',
    );
    expect(createTenantCongregationFileKey('south', 'notes.txt')).toBe(
      'tenants/south/files/notes.txt',
    );
    expect(() => createTenantCongregationFileKey('', 'report.pdf')).toThrow(/tenant/i);
    expect(() => createTenantCongregationFileKey('north', '../secret.txt')).toThrow(/file/i);
  });

  it('does not add congregation record tables or open a per-congregation database', async () => {
    const client = await createMigratedClient();
    clients.push(client);
    const tables = await client.execute(
      `SELECT name FROM sqlite_master WHERE type = 'table' ORDER BY name`,
    );
    const names = tables.rows.map((row) => sqlText(row.name));
    expect(names).not.toContain('publishers');
    expect(names).not.toContain('groups');
    expect(names).not.toContain('congregation_records');
    expect(names).toContain('tenants');
    expect(names).toContain('user_tenants');

    const source = readFileSync(join(repoRoot, 'src/server/tenancy/tenant-data.ts'), 'utf8');
    expect(source).not.toMatch(/TenantDbManager/);
    expect(source).not.toMatch(/tenant_connections/);
  });
});
