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

  it('does not accept caller SQL, so a missing tenant filter cannot run', async () => {
    const client = await createMigratedClient();
    clients.push(client);
    const sql = createD1CongregationClient(d1FromLibsql(client));
    const north = createTenantScopedData(sql, 'north');

    expect(north).not.toHaveProperty('execute');
    expect(north).not.toHaveProperty('batch');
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

    const northRows = await north.select({
      table: 'user_tenants',
      columns: ['user_id', 'tenant_id'],
    });
    expect(northRows.rows.map((row) => row.user_id)).toEqual(['n1']);
    expect(northRows.rows.every((row) => row.tenant_id === 'north')).toBe(true);

    await north.update({
      table: 'user_tenants',
      set: { role: 'viewer' },
    });

    const southAfterWrite = await south.select({
      table: 'user_tenants',
      columns: ['user_id', 'role', 'tenant_id'],
    });
    expect(southAfterWrite.rows).toEqual([
      expect.objectContaining({ user_id: 's1', role: 'member', tenant_id: 'south' }),
    ]);

    await expect(
      north.insert({
        table: 'user_tenants',
        values: { id: 'cross', user_id: 's1', tenant_id: 'south', role: 'member', is_elder: 0 },
      }),
    ).rejects.toThrow(/tenant/i);

    await expect(
      north.update({
        table: 'user_tenants',
        set: { tenant_id: 'south' },
      }),
    ).rejects.toThrow(/tenant/i);

    await insertUser(client, { id: 'n2', email: 'north2@example.test', name: 'North Two' });
    await north.insert({
      table: 'user_tenants',
      values: { id: 'mn2', user_id: 'n2', role: 'member', is_elder: 0 },
    });
    const northAfterInsert = await north.select({
      table: 'user_tenants',
      columns: ['user_id', 'tenant_id'],
    });
    expect(northAfterInsert.rows.map((row) => sqlText(row.user_id)).sort((left, right) => left.localeCompare(right))).toEqual(['n1', 'n2']);
    expect(northAfterInsert.rows.every((row) => row.tenant_id === 'north')).toBe(true);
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
