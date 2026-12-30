import { createClient, type Client } from '@libsql/client';
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it } from 'vite-plus/test';
import { createD1CongregationClient } from '../../src/server/congregations/sql';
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
  } as unknown as Env['DB'];
}

async function insertUser(
  client: Client,
  input: { id: string; email: string; name: string; role: 'user' | 'admin'; banned?: boolean }
) {
  const now = Math.floor(Date.now() / 1000);
  await client.execute({
    sql: `INSERT INTO user (id, name, email, email_verified, role, banned, created_at, updated_at)
          VALUES (?, ?, ?, 1, ?, ?, ?, ?)`,
    args: [input.id, input.name, input.email, input.role, input.banned ? 1 : 0, now, now],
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

describe('resolve current tenant and enforce membership', () => {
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
      id: 'south',
      name: 'South Hall',
      slug: 'south-hall',
      status: 'active',
    });
    await insertTenant(client, {
      id: 'waiting',
      name: 'Waiting Hall',
      slug: 'waiting-hall',
      status: 'inactive',
    });
    await insertTenant(client, {
      id: 'archived',
      name: 'Archived Hall',
      slug: 'archived-hall',
      status: 'archived',
    });
    await insertUser(client, {
      id: 'admin-1',
      email: 'admin@example.test',
      name: 'Admin',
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
      name: 'Member',
      role: 'user',
    });
    await insertUser(client, {
      id: 'south-1',
      email: 'south@example.test',
      name: 'South Member',
      role: 'user',
    });
    await insertUser(client, {
      id: 'loner-1',
      email: 'loner@example.test',
      name: 'No Membership',
      role: 'user',
    });
    await insertUser(client, {
      id: 'wait-1',
      email: 'wait@example.test',
      name: 'Waiting Member',
      role: 'user',
    });
    await insertUser(client, {
      id: 'wait-coord-1',
      email: 'wait-coord@example.test',
      name: 'Waiting Coordinator',
      role: 'user',
    });
    await insertUser(client, {
      id: 'archived-coord-1',
      email: 'archived-coord@example.test',
      name: 'Archived Coordinator',
      role: 'user',
    });
    await insertUser(client, {
      id: 'archived-member-1',
      email: 'archived-member@example.test',
      name: 'Archived Member',
      role: 'user',
    });
    await insertUser(client, {
      id: 'banned-1',
      email: 'banned@example.test',
      name: 'Banned',
      role: 'user',
      banned: true,
    });
    await insertMembership(client, {
      userId: 'coord-1',
      tenantId: 'north',
      role: 'coordinator',
      isElder: true,
    });
    await insertMembership(client, { userId: 'member-1', tenantId: 'north', role: 'member' });
    await insertMembership(client, { userId: 'south-1', tenantId: 'south', role: 'member' });
    await insertMembership(client, { userId: 'wait-1', tenantId: 'waiting', role: 'member' });
    await insertMembership(client, {
      userId: 'wait-coord-1',
      tenantId: 'waiting',
      role: 'coordinator',
      isElder: true,
    });
    await insertMembership(client, {
      userId: 'archived-coord-1',
      tenantId: 'archived',
      role: 'coordinator',
      isElder: true,
    });
    await insertMembership(client, {
      userId: 'archived-member-1',
      tenantId: 'archived',
      role: 'member',
    });
    return { client, sql: createD1CongregationClient(d1FromLibsql(client)) };
  }

  it('resolves the signed-in member congregation as the current tenant', async () => {
    const { sql } = await setup();
    const { resolveCurrentTenant } = await import('../../src/server/tenancy/current-tenant');

    const current = await resolveCurrentTenant(sql, {
      id: 'member-1',
      role: 'user',
      banned: false,
    });

    expect(current.isAdmin).toBe(false);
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

  it('resolves a coordinator membership without treating the coordinator as a global admin', async () => {
    const { sql } = await setup();
    const { resolveCurrentTenant } = await import('../../src/server/tenancy/current-tenant');

    const current = await resolveCurrentTenant(sql, {
      id: 'coord-1',
      role: 'user',
      banned: false,
    });

    expect(current.isAdmin).toBe(false);
    expect(current.membership?.role).toBe('coordinator');
    expect(current.tenant?.id).toBe('north');
  });

  it('lets a global admin resolve without a congregation membership', async () => {
    const { sql } = await setup();
    const { resolveCurrentTenant } = await import('../../src/server/tenancy/current-tenant');

    const current = await resolveCurrentTenant(sql, {
      id: 'admin-1',
      role: 'admin',
      banned: false,
    });

    expect(current.isAdmin).toBe(true);
    expect(current.tenant).toBeNull();
    expect(current.membership).toBeNull();
  });

  it('returns no current tenant when the signed-in person has no membership', async () => {
    const { sql } = await setup();
    const { resolveCurrentTenant } = await import('../../src/server/tenancy/current-tenant');

    const current = await resolveCurrentTenant(sql, {
      id: 'loner-1',
      role: 'user',
      banned: false,
    });

    expect(current.tenant).toBeNull();
    expect(current.membership).toBeNull();
  });

  it('rejects an anonymous or banned caller', async () => {
    const { sql } = await setup();
    const { resolveCurrentTenant } = await import('../../src/server/tenancy/current-tenant');

    await expect(resolveCurrentTenant(sql, null)).rejects.toThrow(/Unauthorized/);
    await expect(
      resolveCurrentTenant(sql, { id: 'banned-1', role: 'user', banned: true })
    ).rejects.toThrow(/Forbidden: banned/);
  });

  it('allows a member of the named congregation and rejects another congregation', async () => {
    const { sql } = await setup();
    const { requireTenantMembership, resolveCurrentTenant } =
      await import('../../src/server/tenancy/current-tenant');

    const member = await resolveCurrentTenant(sql, {
      id: 'member-1',
      role: 'user',
      banned: false,
    });
    expect(() => requireTenantMembership(member, 'north')).not.toThrow();
    expect(() => requireTenantMembership(member, 'south')).toThrow(
      /Forbidden: membership required/
    );

    const admin = await resolveCurrentTenant(sql, {
      id: 'admin-1',
      role: 'admin',
      banned: false,
    });
    expect(() => requireTenantMembership(admin, 'south')).not.toThrow();

    const loner = await resolveCurrentTenant(sql, {
      id: 'loner-1',
      role: 'user',
      banned: false,
    });
    expect(() => requireTenantMembership(loner, 'north')).toThrow(/Forbidden: membership required/);
  });

  it('lets a coordinator mutate their congregation and rejects a publisher mutation', async () => {
    const { sql } = await setup();
    const { requireTenantMutation, resolveCurrentTenant } =
      await import('../../src/server/tenancy/current-tenant');

    const coordinator = await resolveCurrentTenant(sql, {
      id: 'coord-1',
      role: 'user',
      banned: false,
    });
    expect(() => requireTenantMutation(coordinator, 'north')).not.toThrow();
    expect(() => requireTenantMutation(coordinator, 'south')).toThrow(
      /Forbidden: coordinator required/
    );

    const member = await resolveCurrentTenant(sql, {
      id: 'member-1',
      role: 'user',
      banned: false,
    });
    expect(() => requireTenantMutation(member, 'north')).toThrow(/Forbidden: coordinator required/);
  });

  it('keeps an inactive congregation visible to its publisher and blocks that publisher from tenant files', async () => {
    const { sql } = await setup();
    const { requireActiveTenantMembership, requireTenantMutation, resolveCurrentTenant } =
      await import('../../src/server/tenancy/current-tenant');

    const waiting = await resolveCurrentTenant(sql, {
      id: 'wait-1',
      role: 'user',
      banned: false,
    });
    expect(waiting.tenant?.status).toBe('inactive');
    expect(() => requireActiveTenantMembership(waiting, 'waiting')).toThrow(
      /Forbidden: congregation is not active/
    );
    expect(() => requireTenantMutation(waiting, 'waiting')).toThrow(
      /Forbidden: coordinator required/
    );
  });

  it('lets the coordinator of an inactive congregation read and mutate tenant files before activation', async () => {
    const { sql } = await setup();
    const { requireActiveTenantMembership, requireTenantMutation, resolveCurrentTenant } =
      await import('../../src/server/tenancy/current-tenant');

    const coordinator = await resolveCurrentTenant(sql, {
      id: 'wait-coord-1',
      role: 'user',
      banned: false,
    });
    expect(coordinator.tenant?.status).toBe('inactive');
    expect(() => requireActiveTenantMembership(coordinator, 'waiting')).not.toThrow();
    expect(() => requireTenantMutation(coordinator, 'waiting')).not.toThrow();
  });

  it('keeps archived congregation tenant files closed for the coordinator and other members', async () => {
    const { sql } = await setup();
    const { requireActiveTenantMembership, requireTenantMutation, resolveCurrentTenant } =
      await import('../../src/server/tenancy/current-tenant');

    const coordinator = await resolveCurrentTenant(sql, {
      id: 'archived-coord-1',
      role: 'user',
      banned: false,
    });
    expect(coordinator.tenant?.status).toBe('archived');
    expect(() => requireActiveTenantMembership(coordinator, 'archived')).toThrow(
      /Forbidden: congregation is not active/
    );
    expect(() => requireTenantMutation(coordinator, 'archived')).toThrow(
      /Forbidden: congregation is not active/
    );

    const member = await resolveCurrentTenant(sql, {
      id: 'archived-member-1',
      role: 'user',
      banned: false,
    });
    expect(() => requireActiveTenantMembership(member, 'archived')).toThrow(
      /Forbidden: congregation is not active/
    );
    expect(() => requireTenantMutation(member, 'archived')).toThrow(
      /Forbidden: coordinator required/
    );

    const admin = await resolveCurrentTenant(sql, {
      id: 'admin-1',
      role: 'admin',
      banned: false,
    });
    expect(() => requireActiveTenantMembership(admin, 'archived')).not.toThrow();
    expect(() => requireTenantMutation(admin, 'archived')).not.toThrow();
  });
});
