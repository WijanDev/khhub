import { createClient, type Client } from '@libsql/client';
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it, vi } from 'vite-plus/test';
import type { EmailService } from '../../src/server/email/domain/types';
import { sqlText } from '../../src/server/sql-text';

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');

function readRepoFile(relativePath: string): string {
  return readFileSync(join(repoRoot, relativePath), 'utf8');
}

async function applyMigrations(client: Client): Promise<void> {
  const files = readdirSync(join(repoRoot, 'migrations'))
    .filter((name) => name.endsWith('.sql'))
    .sort();
  for (const file of files) {
    await client.executeMultiple(readRepoFile(join('migrations', file)));
  }
}

async function createMigratedClient(): Promise<Client> {
  const client = createClient({ url: ':memory:' });
  await applyMigrations(client);
  return client;
}

async function insertUser(
  client: Client,
  input: {
    id: string;
    email: string;
    name: string;
    role: 'user' | 'admin';
    banned?: boolean;
  },
): Promise<void> {
  const now = Math.floor(Date.now() / 1000);
  await client.execute({
    sql: `INSERT INTO user (id, name, email, email_verified, role, banned, created_at, updated_at)
          VALUES (?, ?, ?, 1, ?, ?, ?, ?)`,
    args: [input.id, input.name, input.email, input.role, input.banned ? 1 : 0, now, now],
  });
}

async function insertMembership(
  client: Client,
  input: { userId: string; tenantId: string; role: string },
): Promise<void> {
  await client.execute({
    sql: `INSERT INTO user_tenants (id, user_id, tenant_id, role, is_elder) VALUES (?, ?, ?, ?, ?)`,
    args: [crypto.randomUUID(), input.userId, input.tenantId, input.role, input.role === 'coordinator' ? 1 : 0],
  });
}

async function setTenantStatus(client: Client, tenantId: string, status: string): Promise<void> {
  await client.execute({
    sql: `UPDATE tenants SET status = ? WHERE id = ?`,
    args: [status, tenantId],
  });
}

async function tenantIds(client: Client): Promise<{ acme: string; stark: string }> {
  const rows = await client.execute('SELECT id, slug FROM tenants');
  const acme = rows.rows.find((row) => row.slug === 'acme');
  const stark = rows.rows.find((row) => row.slug === 'stark');
  if (!acme?.id || !stark?.id) {
    throw new Error('Seed tenants acme and stark are required');
  }
  return { acme: String(acme.id), stark: String(stark.id) };
}

async function publisherRows(client: Client, tenantId: string) {
  const result = await client.execute({
    sql: `SELECT id, tenant_id, display_name, email, phone, notes, linked_user_id, status, created_at, updated_at
          FROM publishers WHERE tenant_id = ?`,
    args: [tenantId],
  });
  return result.rows;
}

function coordinatorActor() {
  return { id: 'coord-acme', role: 'user', banned: false };
}

function adminActor() {
  return { id: 'admin-1', role: 'admin', banned: false };
}

function memberActor() {
  return { id: 'member-acme', role: 'user', banned: false };
}

async function seedCongregationPeople(client: Client, tenants: { acme: string; stark: string }) {
  await insertUser(client, {
    id: 'admin-1',
    email: 'admin@example.test',
    name: 'Global Admin',
    role: 'admin',
  });
  await insertUser(client, {
    id: 'coord-acme',
    email: 'coord.acme@example.test',
    name: 'Acme Coordinator',
    role: 'user',
  });
  await insertUser(client, {
    id: 'member-acme',
    email: 'member.acme@example.test',
    name: 'Acme Publisher',
    role: 'user',
  });
  await insertUser(client, {
    id: 'coord-stark',
    email: 'coord.stark@example.test',
    name: 'Stark Coordinator',
    role: 'user',
  });
  await insertUser(client, {
    id: 'member-stark',
    email: 'member.stark@example.test',
    name: 'Stark Publisher',
    role: 'user',
  });
  await insertUser(client, {
    id: 'banned-coord',
    email: 'banned.coord@example.test',
    name: 'Banned Coordinator',
    role: 'user',
    banned: true,
  });
  await insertMembership(client, { userId: 'coord-acme', tenantId: tenants.acme, role: 'coordinator' });
  await insertMembership(client, { userId: 'member-acme', tenantId: tenants.acme, role: 'member' });
  await insertMembership(client, { userId: 'coord-stark', tenantId: tenants.stark, role: 'coordinator' });
  await insertMembership(client, { userId: 'member-stark', tenantId: tenants.stark, role: 'member' });
}

function createEmailSpy(): EmailService & { sendEmail: ReturnType<typeof vi.fn> } {
  return {
    sendEmail: vi.fn(async () => undefined),
  };
}

function tokenFromEmail(email: EmailService & { sendEmail: ReturnType<typeof vi.fn> }): string {
  const html = String(email.sendEmail.mock.calls[0]?.[0]?.html ?? '');
  const match = html.match(/token=([A-Za-z0-9_-]+)/);
  if (!match?.[1]) {
    throw new Error('Invitation email did not include a token');
  }
  return match[1];
}

describe('publishers module', () => {
  const clients: Client[] = [];

  afterEach(() => {
    while (clients.length > 0) {
      clients.pop()?.close();
    }
  });

  it('creates publishers tables with tenant_id and the confirmed fields', async () => {
    const client = await createMigratedClient();
    clients.push(client);
    const tables = await client.execute(
      `SELECT name FROM sqlite_master WHERE type = 'table' ORDER BY name`,
    );
    const names = tables.rows.map((row) => sqlText(row.name));
    expect(names).toContain('publishers');

    const columns = await client.execute(`PRAGMA table_info(publishers)`);
    const columnNames = columns.rows.map((row) => sqlText(row.name));
    expect(columnNames).toEqual(
      expect.arrayContaining([
        'id',
        'tenant_id',
        'display_name',
        'email',
        'phone',
        'notes',
        'linked_user_id',
        'status',
        'created_at',
        'updated_at',
      ]),
    );

    const schema = readRepoFile('src/server/db/schema.ts');
    expect(schema).toMatch(/publishers/);
    expect(schema).toMatch(/displayName|display_name/);
    expect(readRepoFile('migrations/0011_publishers.sql')).toMatch(/CREATE TABLE publishers/);
  });

  it('lets a coordinator list, create, edit, and mark a publisher inactive with fake data', async () => {
    const publishers = await import('../../src/server/publishers/publishers');
    const client = await createMigratedClient();
    clients.push(client);
    const tenants = await tenantIds(client);
    await seedCongregationPeople(client, tenants);
    await setTenantStatus(client, tenants.acme, 'active');

    const created = await publishers.createPublisher(client, coordinatorActor(), {
      tenantId: tenants.acme,
      displayName: 'Fake Publisher North',
      email: 'fake.north@example.test',
      phone: '600000001',
      notes: 'Fake notes',
    });
    expect(created.displayName).toBe('Fake Publisher North');
    expect(created.linkedUserId).toBeNull();
    expect(created.status).toBe('active');
    expect(created.tenantId).toBe(tenants.acme);

    const listed = await publishers.listPublishers(client, coordinatorActor(), {
      tenantId: tenants.acme,
    });
    expect(listed.map((row) => row.displayName)).toContain('Fake Publisher North');

    const edited = await publishers.updatePublisher(client, coordinatorActor(), {
      tenantId: tenants.acme,
      id: created.id,
      displayName: 'Fake Publisher North Edited',
      notes: 'Updated fake notes',
    });
    expect(edited.displayName).toBe('Fake Publisher North Edited');
    expect(edited.notes).toBe('Updated fake notes');

    const inactivated = await publishers.markPublisherInactive(client, coordinatorActor(), {
      tenantId: tenants.acme,
      id: created.id,
    });
    expect(inactivated.status).toBe('inactive');
    expect(publishers).not.toHaveProperty('deletePublisher');
    expect(readRepoFile('src/server/publishers/publishers.ts')).not.toMatch(/DELETE FROM publishers/);
  });

  it('keeps a publisher with no login as a valid congregation record', async () => {
    const publishers = await import('../../src/server/publishers/publishers');
    const client = await createMigratedClient();
    clients.push(client);
    const tenants = await tenantIds(client);
    await seedCongregationPeople(client, tenants);

    const created = await publishers.createPublisher(client, coordinatorActor(), {
      tenantId: tenants.acme,
      displayName: 'Fake Publisher Without Login',
    });
    expect(created.linkedUserId).toBeNull();
    const listed = await publishers.listPublishers(client, coordinatorActor(), {
      tenantId: tenants.acme,
    });
    expect(listed.find((row) => row.id === created.id)?.linkedUserId).toBeNull();
  });

  it('lets a global admin maintain publishers for a named congregation', async () => {
    const publishers = await import('../../src/server/publishers/publishers');
    const client = await createMigratedClient();
    clients.push(client);
    const tenants = await tenantIds(client);
    await seedCongregationPeople(client, tenants);

    const created = await publishers.createPublisher(client, adminActor(), {
      tenantId: tenants.stark,
      displayName: 'Fake Stark Publisher',
    });
    const listed = await publishers.listPublishers(client, adminActor(), { tenantId: tenants.stark });
    expect(listed.map((row) => row.id)).toContain(created.id);
  });

  it('isolates publisher reads and writes between two congregations', async () => {
    const publishers = await import('../../src/server/publishers/publishers');
    const client = await createMigratedClient();
    clients.push(client);
    const tenants = await tenantIds(client);
    await seedCongregationPeople(client, tenants);

    const acmePublisher = await publishers.createPublisher(client, coordinatorActor(), {
      tenantId: tenants.acme,
      displayName: 'Fake Acme Publisher',
    });
    const starkPublisher = await publishers.createPublisher(
      client,
      { id: 'coord-stark', role: 'user', banned: false },
      { tenantId: tenants.stark, displayName: 'Fake Stark Publisher' },
    );

    await publishers.updatePublisher(client, coordinatorActor(), {
      tenantId: tenants.acme,
      id: acmePublisher.id,
      displayName: 'Fake Acme Publisher Edited',
    });

    const starkRows = await publisherRows(client, tenants.stark);
    expect(starkRows).toHaveLength(1);
    expect(sqlText(starkRows[0]?.display_name)).toBe('Fake Stark Publisher');
    expect(sqlText(starkRows[0]?.id)).toBe(starkPublisher.id);

    const acmeListed = await publishers.listPublishers(client, coordinatorActor(), {
      tenantId: tenants.acme,
    });
    expect(acmeListed.map((row) => row.displayName)).toEqual(['Fake Acme Publisher Edited']);
  });

  it('rejects anonymous, banned, member, and other-congregation callers', async () => {
    const publishers = await import('../../src/server/publishers/publishers');
    const client = await createMigratedClient();
    clients.push(client);
    const tenants = await tenantIds(client);
    await seedCongregationPeople(client, tenants);

    await expect(
      publishers.listPublishers(client, null, { tenantId: tenants.acme }),
    ).rejects.toThrow(/Unauthorized/);
    await expect(
      publishers.listPublishers(
        client,
        { id: 'banned-coord', role: 'user', banned: true },
        { tenantId: tenants.acme },
      ),
    ).rejects.toThrow(/Forbidden: banned/);
    await expect(
      publishers.listPublishers(client, memberActor(), { tenantId: tenants.acme }),
    ).rejects.toThrow(/Forbidden/);
    await expect(
      publishers.createPublisher(client, memberActor(), {
        tenantId: tenants.acme,
        displayName: 'Should Not Exist',
      }),
    ).rejects.toThrow(/Forbidden/);
    await expect(
      publishers.listPublishers(
        client,
        { id: 'coord-stark', role: 'user', banned: false },
        { tenantId: tenants.acme },
      ),
    ).rejects.toThrow(/Forbidden/);
  });

  it('rejects a missing display name and an unknown publisher', async () => {
    const publishers = await import('../../src/server/publishers/publishers');
    const client = await createMigratedClient();
    clients.push(client);
    const tenants = await tenantIds(client);
    await seedCongregationPeople(client, tenants);

    await expect(
      publishers.createPublisher(client, coordinatorActor(), {
        tenantId: tenants.acme,
        displayName: '   ',
      }),
    ).rejects.toThrow(/display name/i);
    await expect(
      publishers.updatePublisher(client, coordinatorActor(), {
        tenantId: tenants.acme,
        id: 'missing-publisher',
        displayName: 'Nobody',
      }),
    ).rejects.toThrow(/not found/i);
    await expect(
      publishers.markPublisherInactive(client, coordinatorActor(), {
        tenantId: tenants.acme,
        id: 'missing-publisher',
      }),
    ).rejects.toThrow(/not found/i);
  });

  it('lets a coordinator maintain publishers while the congregation is inactive', async () => {
    const publishers = await import('../../src/server/publishers/publishers');
    const client = await createMigratedClient();
    clients.push(client);
    const tenants = await tenantIds(client);
    await seedCongregationPeople(client, tenants);
    await setTenantStatus(client, tenants.acme, 'inactive');

    const created = await publishers.createPublisher(client, coordinatorActor(), {
      tenantId: tenants.acme,
      displayName: 'Fake Inactive Congregation Publisher',
    });
    expect(created.status).toBe('active');
    await expect(
      publishers.listPublishers(client, memberActor(), { tenantId: tenants.acme }),
    ).rejects.toThrow(/Forbidden/);
  });

  it('closes an archived congregation for every non-admin member, including the coordinator', async () => {
    const publishers = await import('../../src/server/publishers/publishers');
    const client = await createMigratedClient();
    clients.push(client);
    const tenants = await tenantIds(client);
    await seedCongregationPeople(client, tenants);
    await setTenantStatus(client, tenants.acme, 'archived');

    await expect(
      publishers.listPublishers(client, coordinatorActor(), { tenantId: tenants.acme }),
    ).rejects.toThrow(/Forbidden/);
    await expect(
      publishers.createPublisher(client, coordinatorActor(), {
        tenantId: tenants.acme,
        displayName: 'Should Not Exist',
      }),
    ).rejects.toThrow(/Forbidden/);
    const created = await publishers.createPublisher(client, adminActor(), {
      tenantId: tenants.acme,
      displayName: 'Fake Admin Publisher On Archived',
    });
    expect(created.displayName).toBe('Fake Admin Publisher On Archived');
  });

  it('links and unlinks a same-congregation login and rejects uniqueness or cross-congregation links', async () => {
    const publishers = await import('../../src/server/publishers/publishers');
    const client = await createMigratedClient();
    clients.push(client);
    const tenants = await tenantIds(client);
    await seedCongregationPeople(client, tenants);

    const first = await publishers.createPublisher(client, coordinatorActor(), {
      tenantId: tenants.acme,
      displayName: 'Fake Linkable Publisher',
    });
    const second = await publishers.createPublisher(client, coordinatorActor(), {
      tenantId: tenants.acme,
      displayName: 'Fake Second Publisher',
    });

    const linked = await publishers.linkPublisherLogin(client, coordinatorActor(), {
      tenantId: tenants.acme,
      publisherId: first.id,
      userId: 'member-acme',
    });
    expect(linked.linkedUserId).toBe('member-acme');

    await expect(
      publishers.linkPublisherLogin(client, coordinatorActor(), {
        tenantId: tenants.acme,
        publisherId: first.id,
        userId: 'coord-acme',
      }),
    ).rejects.toThrow(/already|unique|second/i);
    await expect(
      publishers.linkPublisherLogin(client, coordinatorActor(), {
        tenantId: tenants.acme,
        publisherId: second.id,
        userId: 'member-acme',
      }),
    ).rejects.toThrow(/already|unique|second/i);
    await expect(
      publishers.linkPublisherLogin(client, coordinatorActor(), {
        tenantId: tenants.acme,
        publisherId: second.id,
        userId: 'member-stark',
      }),
    ).rejects.toThrow(/congregation|Forbidden|rejected/i);

    const unlinked = await publishers.unlinkPublisherLogin(client, coordinatorActor(), {
      tenantId: tenants.acme,
      publisherId: first.id,
    });
    expect(unlinked.linkedUserId).toBeNull();
    expect(unlinked.displayName).toBe('Fake Linkable Publisher');
    expect(unlinked.status).toBe('active');
  });

  it('does not auto-link a login when an invitation is accepted', async () => {
    const publishers = await import('../../src/server/publishers/publishers');
    const { createInvitation, acceptInvitation } = await import(
      '../../src/server/invitations/invitations'
    );
    const client = await createMigratedClient();
    clients.push(client);
    const tenants = await tenantIds(client);
    await seedCongregationPeople(client, tenants);
    await setTenantStatus(client, tenants.acme, 'active');

    const publisher = await publishers.createPublisher(client, coordinatorActor(), {
      tenantId: tenants.acme,
      displayName: 'Fake Unlinked Publisher',
      email: 'invitee.publisher@example.test',
    });
    const email = createEmailSpy();
    await createInvitation(client, email, {
      actor: coordinatorActor(),
      email: 'invitee.publisher@example.test',
      tenantId: tenants.acme,
      membershipRole: 'member',
      webAppUrl: 'http://localhost:3000',
    });
    const accepted = await acceptInvitation(client, {
      token: tokenFromEmail(email),
      name: 'Invitee Publisher',
      password: 'password1',
    });

    const listed = await publishers.listPublishers(client, coordinatorActor(), {
      tenantId: tenants.acme,
    });
    expect(listed.find((row) => row.id === publisher.id)?.linkedUserId).toBeNull();
    const linked = listed.filter((row) => row.linkedUserId === accepted.userId);
    expect(linked).toHaveLength(0);
  });

  it('reads and writes publishers through the tenant-scoped data layer', () => {
    const source = readRepoFile('src/server/publishers/publishers.ts');
    expect(source).toMatch(/createTenantScopedData/);
    expect(source).toMatch(/table: 'publishers'/);
    expect(source).not.toMatch(/FROM publishers/);
    expect(source).not.toMatch(/INSERT INTO publishers/);
    expect(source).not.toMatch(/UPDATE publishers/);
  });
});
