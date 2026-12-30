import { createClient, type Client } from '@libsql/client';
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it } from 'vite-plus/test';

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

async function insertUser(
  client: Client,
  input: { id: string; email: string; name: string; role: 'user' | 'admin'; banned?: boolean },
) {
  const now = Math.floor(Date.now() / 1000);
  await client.execute({
    sql: `INSERT INTO user (id, name, email, email_verified, role, banned, created_at, updated_at)
          VALUES (?, ?, ?, 1, ?, ?, ?, ?)`,
    args: [input.id, input.name, input.email, input.role, input.banned ? 1 : 0, now, now],
  });
}

const admin = { id: 'admin-1', role: 'admin', banned: false };

describe('congregation domain coverage', () => {
  const clients: Client[] = [];

  afterEach(() => {
    while (clients.length > 0) {
      clients.pop()?.close();
    }
  });

  it('rejects invalid congregation data, missing rows, and banned callers', async () => {
    const domain = await import('../../src/server/congregations/congregations');
    const client = await createMigratedClient();
    clients.push(client);
    await insertUser(client, {
      id: 'admin-1',
      email: 'admin@example.test',
      name: 'Global Admin',
      role: 'admin',
    });

    await expect(domain.createCongregation(client, null, { name: 'North', slug: 'north' })).rejects.toThrow(
      /Unauthorized/,
    );
    await expect(
      domain.createCongregation(client, { ...admin, banned: true }, { name: 'North', slug: 'north' }),
    ).rejects.toThrow(/banned/);
    await expect(domain.createCongregation(client, admin, { name: 'N', slug: 'north' })).rejects.toThrow(
      /name/,
    );
    await expect(domain.createCongregation(client, admin, { name: 'North', slug: 'North Hall' })).rejects.toThrow(
      /slug/,
    );
    await domain.createCongregation(client, admin, { name: 'North Hall', slug: 'north-hall' });
    await expect(
      domain.createCongregation(client, admin, { name: 'Other Hall', slug: 'north-hall' }),
    ).rejects.toThrow(/slug already exists/);
    await expect(domain.updateCongregation(client, admin, { id: 'missing', name: 'Nope' })).rejects.toThrow(
      /not found/,
    );
    await expect(domain.updateCongregation(client, admin, { id: 'missing', name: 'N' })).rejects.toThrow(/name/);
  });

  it('covers access states, activation guards, and coordinator replacement guards', async () => {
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
      id: 'pub-1',
      email: 'pub@example.test',
      name: 'Publisher',
      role: 'user',
    });
    await insertUser(client, {
      id: 'outsider',
      email: 'out@example.test',
      name: 'Outsider',
      role: 'user',
    });

    const created = await domain.createCongregation(client, admin, {
      name: 'North Hall',
      slug: 'north-hall',
    });
    await client.execute({
      sql: `INSERT INTO user_tenants (id, user_id, tenant_id, role, is_elder) VALUES (?, ?, ?, ?, ?)`,
      args: ['m1', 'coord-1', created.id, 'member', 1],
    });
    await client.execute({
      sql: `INSERT INTO user_tenants (id, user_id, tenant_id, role, is_elder) VALUES (?, ?, ?, ?, ?)`,
      args: ['m2', 'pub-1', created.id, 'member', 1],
    });

    await expect(
      domain.assignCoordinator(client, admin, { tenantId: created.id, userId: 'outsider' }),
    ).rejects.toThrow(/same congregation/);
    await domain.assignCoordinator(client, admin, { tenantId: created.id, userId: 'coord-1' });
    await expect(
      domain.replaceCoordinator(client, admin, { tenantId: created.id, successorUserId: 'coord-1' }),
    ).rejects.toThrow(/another congregation member/);
    await expect(
      domain.activateCongregation(client, { id: 'pub-1', role: 'user', banned: false }, { tenantId: created.id }),
    ).rejects.toThrow(/Forbidden/);

    const waitingAdmin = await domain.getCongregationAccess(client, admin);
    expect(waitingAdmin.kind).toBe('admin');
    const none = await domain.getCongregationAccess(client, {
      id: 'outsider',
      role: 'user',
      banned: false,
    });
    expect(none.kind).toBe('none');

    await domain.activateCongregation(client, admin, { tenantId: created.id });
    const active = await domain.getCongregationAccess(client, {
      id: 'coord-1',
      role: 'user',
      banned: false,
    });
    expect(active.kind).toBe('active');
    const again = await domain.activateCongregation(client, admin, { tenantId: created.id });
    expect(again.status).toBe('active');

    const members = await domain.listCongregationMembers(client, admin, { tenantId: created.id });
    expect(members).toHaveLength(2);
    const listed = await domain.listAdminCongregations(client, admin);
    expect(listed.some((row) => row.slug === 'north-hall')).toBe(true);

    await domain.archiveCongregation(client, admin, { id: created.id });
    const archived = await domain.getCongregationAccess(client, {
      id: 'pub-1',
      role: 'user',
      banned: false,
    });
    expect(archived.kind).toBe('archived');
    await expect(domain.activateCongregation(client, admin, { tenantId: created.id })).rejects.toThrow(
      /Archived/,
    );
    await expect(
      domain.replaceCoordinator(client, admin, { tenantId: created.id, successorUserId: 'pub-1' }),
    ).rejects.toThrow(/Archived/);
    await expect(
      domain.replaceCoordinator(client, admin, { tenantId: 'missing', successorUserId: 'pub-1' }),
    ).rejects.toThrow(/not found/);

    const empty = await domain.createCongregation(client, admin, {
      name: 'Empty Hall',
      slug: 'empty-hall',
    });
    await expect(
      domain.replaceCoordinator(client, admin, { tenantId: empty.id, successorUserId: 'pub-1' }),
    ).rejects.toThrow(/no coordinator/);
    await expect(domain.activateCongregation(client, admin, { tenantId: empty.id })).rejects.toThrow(
      /coordinator is assigned/,
    );
  });

  it('lets the current coordinator replace another member and rejects outsiders', async () => {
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
    await insertUser(client, {
      id: 'member-3',
      email: 'member@example.test',
      name: 'Member Three',
      role: 'user',
    });

    const created = await domain.createCongregation(client, admin, {
      name: 'West Hall',
      slug: 'west-hall',
    });
    for (const [id, userId] of [
      ['w1', 'coord-1'],
      ['w2', 'elder-2'],
      ['w3', 'member-3'],
    ] as const) {
      await client.execute({
        sql: `INSERT INTO user_tenants (id, user_id, tenant_id, role, is_elder) VALUES (?, ?, ?, ?, ?)`,
        args: [id, userId, created.id, 'member', userId === 'member-3' ? 0 : 1],
      });
    }

    await expect(
      domain.assignCoordinator(
        client,
        { id: 'coord-1', role: 'user', banned: false },
        { tenantId: created.id, userId: 'coord-1' },
      ),
    ).rejects.toThrow(/admin required/);
    await domain.assignCoordinator(client, admin, { tenantId: created.id, userId: 'coord-1' });
    await expect(
      domain.assignCoordinator(client, admin, { tenantId: created.id, userId: 'elder-2' }),
    ).rejects.toThrow(/exactly one coordinator/);
    await expect(
      domain.replaceCoordinator(
        client,
        { id: 'member-3', role: 'user', banned: false },
        { tenantId: created.id, successorUserId: 'elder-2' },
      ),
    ).rejects.toThrow(/coordinator change not allowed/);

    const replaced = await domain.replaceCoordinator(
      client,
      { id: 'coord-1', role: 'user', banned: false },
      { tenantId: created.id, successorUserId: 'elder-2' },
    );
    expect(replaced.userId).toBe('elder-2');
    expect(replaced.role).toBe('coordinator');

    await expect(
      domain.listCongregationMembers(client, admin, { tenantId: 'missing' }),
    ).rejects.toThrow(/not found/);
    await expect(
      domain.updateCongregation(client, admin, { id: created.id, name: 'W' }),
    ).rejects.toThrow(/name/);
    await expect(
      domain.createCongregation(client, admin, { name: 'West Hall', slug: 'x' }),
    ).rejects.toThrow(/slug/);
  });
});
