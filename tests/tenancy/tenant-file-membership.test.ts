import { createClient, type Client } from '@libsql/client';
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import type { Env } from '../../src/server/env';

vi.mock('cloudflare:workers', () => ({
  env: { ENVIRONMENT: 'development' },
}));

const storageUseCases = {
  uploadTenantFile: { execute: vi.fn() },
  listTenantFiles: { execute: vi.fn() },
  getFileInfo: { execute: vi.fn() },
  downloadFile: { execute: vi.fn() },
  deleteFile: { execute: vi.fn() },
};

vi.mock('../../src/server/storage/storage-use-cases', () => ({
  getStorageUseCases: vi.fn(() => storageUseCases),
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

describe('tenant file membership', () => {
  const clients: Client[] = [];

  beforeEach(() => {
    storageUseCases.listTenantFiles.execute.mockReset();
    storageUseCases.uploadTenantFile.execute.mockReset();
    storageUseCases.deleteFile.execute.mockReset();
    storageUseCases.listTenantFiles.execute.mockResolvedValue({ files: [], truncated: false });
    storageUseCases.uploadTenantFile.execute.mockResolvedValue({
      key: 'tenants/north/files/1-notes.txt',
      size: 4,
    });
    storageUseCases.deleteFile.execute.mockResolvedValue(true);
  });

  afterEach(() => {
    while (clients.length > 0) {
      clients.pop()?.close();
    }
  });

  async function setup() {
    const client = await createMigratedClient();
    clients.push(client);
    await client.execute({
      sql: `INSERT INTO tenants (id, name, slug, status) VALUES
            ('north', 'North Hall', 'north-hall', 'active'),
            ('south', 'South Hall', 'south-hall', 'active'),
            ('waiting', 'Waiting Hall', 'waiting-hall', 'inactive'),
            ('archived', 'Archived Hall', 'archived-hall', 'archived')`,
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
      id: 'nobody-1',
      email: 'nobody@example.test',
      name: 'No Membership',
      role: 'user',
    });
    await client.execute({
      sql: `INSERT INTO user_tenants (id, user_id, tenant_id, role, is_elder) VALUES
            ('m1', 'coord-1', 'north', 'coordinator', 1),
            ('m2', 'member-1', 'north', 'member', 0),
            ('m3', 'south-1', 'south', 'member', 0),
            ('m4', 'wait-1', 'waiting', 'member', 0),
            ('m5', 'wait-coord-1', 'waiting', 'coordinator', 1),
            ('m6', 'archived-coord-1', 'archived', 'coordinator', 1)`,
    });
    return createStartEnv(d1FromLibsql(client));
  }

  it('lets a congregation member list files of the current tenant', async () => {
    const env = await setup();
    const { listTenantFilesHandler } = await import('../../src/functions/storage.server');

    const response = await listTenantFilesHandler(
      env,
      new Request('http://localhost:3000/api/storage/tenants/north/files'),
      { tenantId: 'north' },
      { user: { id: 'member-1', role: 'user', banned: false } }
    );

    expect(response.status).toBe(200);
    expect(storageUseCases.listTenantFiles.execute).toHaveBeenCalledWith('north', 50, undefined);
  });

  it('rejects a member of another congregation and a signed-in person with no membership', async () => {
    const env = await setup();
    const { listTenantFilesHandler } = await import('../../src/functions/storage.server');

    const other = await listTenantFilesHandler(
      env,
      new Request('http://localhost:3000/api/storage/tenants/north/files'),
      { tenantId: 'north' },
      { user: { id: 'south-1', role: 'user', banned: false } }
    );
    expect(other.status).toBe(403);
    expect(storageUseCases.listTenantFiles.execute).not.toHaveBeenCalled();

    const loner = await listTenantFilesHandler(
      env,
      new Request('http://localhost:3000/api/storage/tenants/north/files'),
      { tenantId: 'north' },
      { user: { id: 'nobody-1', role: 'user', banned: false } }
    );
    expect(loner.status).toBe(403);
  });

  it('lets a coordinator upload and delete, and rejects a publisher mutation', async () => {
    const env = await setup();
    const { deleteTenantFileHandler, uploadTenantFileHandler } =
      await import('../../src/functions/storage.server');
    const formData = new FormData();
    formData.append('file', new File(['note'], 'notes.txt', { type: 'text/plain' }));

    const uploaded = await uploadTenantFileHandler(
      env,
      new Request('http://localhost:3000/api/storage/tenants/north/files', {
        method: 'POST',
        body: formData,
      }),
      { tenantId: 'north' },
      { user: { id: 'coord-1', role: 'user', banned: false } }
    );
    expect(uploaded.status).toBe(201);

    const memberUpload = await uploadTenantFileHandler(
      env,
      new Request('http://localhost:3000/api/storage/tenants/north/files', {
        method: 'POST',
        body: formData,
      }),
      { tenantId: 'north' },
      { user: { id: 'member-1', role: 'user', banned: false } }
    );
    expect(memberUpload.status).toBe(403);

    const deleted = await deleteTenantFileHandler(
      env,
      new Request(
        'http://localhost:3000/api/storage/tenants/north/files/tenants/north/files/1-notes.txt',
        { method: 'DELETE' }
      ),
      { tenantId: 'north', key: 'tenants/north/files/1-notes.txt' },
      { user: { id: 'member-1', role: 'user', banned: false } }
    );
    expect(deleted.status).toBe(403);
    expect(storageUseCases.deleteFile.execute).not.toHaveBeenCalled();
  });

  it('still lets a global admin manage tenant files without membership', async () => {
    const env = await setup();
    const { listTenantFilesHandler } = await import('../../src/functions/storage.server');

    const response = await listTenantFilesHandler(
      env,
      new Request('http://localhost:3000/api/storage/tenants/south/files'),
      { tenantId: 'south' },
      { user: { id: 'admin-1', role: 'admin', banned: false } }
    );
    expect(response.status).toBe(200);
  });

  it('lets the coordinator of an inactive congregation list and upload before activation', async () => {
    const env = await setup();
    const { listTenantFilesHandler, uploadTenantFileHandler } =
      await import('../../src/functions/storage.server');
    const formData = new FormData();
    formData.append('file', new File(['note'], 'notes.txt', { type: 'text/plain' }));

    const listed = await listTenantFilesHandler(
      env,
      new Request('http://localhost:3000/api/storage/tenants/waiting/files'),
      { tenantId: 'waiting' },
      { user: { id: 'wait-coord-1', role: 'user', banned: false } }
    );
    expect(listed.status).toBe(200);
    expect(storageUseCases.listTenantFiles.execute).toHaveBeenCalledWith('waiting', 50, undefined);

    const uploaded = await uploadTenantFileHandler(
      env,
      new Request('http://localhost:3000/api/storage/tenants/waiting/files', {
        method: 'POST',
        body: formData,
      }),
      { tenantId: 'waiting' },
      { user: { id: 'wait-coord-1', role: 'user', banned: false } }
    );
    expect(uploaded.status).toBe(201);
  });

  it('rejects a publisher member of an inactive congregation on tenant file handlers', async () => {
    const env = await setup();
    const { listTenantFilesHandler, uploadTenantFileHandler } =
      await import('../../src/functions/storage.server');
    const formData = new FormData();
    formData.append('file', new File(['note'], 'notes.txt', { type: 'text/plain' }));

    const listed = await listTenantFilesHandler(
      env,
      new Request('http://localhost:3000/api/storage/tenants/waiting/files'),
      { tenantId: 'waiting' },
      { user: { id: 'wait-1', role: 'user', banned: false } }
    );
    expect(listed.status).toBe(403);
    expect(storageUseCases.listTenantFiles.execute).not.toHaveBeenCalled();

    const uploaded = await uploadTenantFileHandler(
      env,
      new Request('http://localhost:3000/api/storage/tenants/waiting/files', {
        method: 'POST',
        body: formData,
      }),
      { tenantId: 'waiting' },
      { user: { id: 'wait-1', role: 'user', banned: false } }
    );
    expect(uploaded.status).toBe(403);
    expect(storageUseCases.uploadTenantFile.execute).not.toHaveBeenCalled();
  });

  it('rejects the coordinator of an archived congregation on tenant file list and upload', async () => {
    const env = await setup();
    const { listTenantFilesHandler, uploadTenantFileHandler } =
      await import('../../src/functions/storage.server');
    const formData = new FormData();
    formData.append('file', new File(['note'], 'notes.txt', { type: 'text/plain' }));

    const listed = await listTenantFilesHandler(
      env,
      new Request('http://localhost:3000/api/storage/tenants/archived/files'),
      { tenantId: 'archived' },
      { user: { id: 'archived-coord-1', role: 'user', banned: false } }
    );
    expect(listed.status).toBe(403);
    expect(storageUseCases.listTenantFiles.execute).not.toHaveBeenCalled();

    const uploaded = await uploadTenantFileHandler(
      env,
      new Request('http://localhost:3000/api/storage/tenants/archived/files', {
        method: 'POST',
        body: formData,
      }),
      { tenantId: 'archived' },
      { user: { id: 'archived-coord-1', role: 'user', banned: false } }
    );
    expect(uploaded.status).toBe(403);
    expect(storageUseCases.uploadTenantFile.execute).not.toHaveBeenCalled();
  });
});
