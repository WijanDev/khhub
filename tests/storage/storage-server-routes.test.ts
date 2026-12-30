import { createClient, type Client } from '@libsql/client';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import type { Env } from '../../src/server/env';

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');

function readRepoFile(relativePath: string): string {
  return readFileSync(join(repoRoot, relativePath), 'utf8');
}

function stripJsonc(source: string): string {
  return source
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/^\s*\/\/.*$/gm, '');
}

function collectFiles(dir: string): string[] {
  if (!existsSync(dir)) {
    return [];
  }

  const files: string[] = [];
  for (const entry of readdirSync(dir)) {
    const fullPath = join(dir, entry);
    if (statSync(fullPath).isDirectory()) {
      files.push(...collectFiles(fullPath));
    } else {
      files.push(fullPath);
    }
  }
  return files;
}

function emptyMembershipDb(): Env['DB'] {
  return {
    prepare() {
      const statement = {
        bind() {
          return statement;
        },
        async all() {
          return { results: [] };
        },
      };
      return statement;
    },
  } as unknown as Env['DB'];
}

function createStartEnv(db: Env['DB'] = emptyMembershipDb()): Env {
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

const getSession = vi.fn();
const getStartAuth = vi.fn(() => ({
  api: { getSession },
}));

vi.mock('../../src/server/auth/better-auth', () => ({
  getStartAuth,
}));

const storageUseCases = {
  uploadTenantFile: { execute: vi.fn() },
  listTenantFiles: { execute: vi.fn() },
  getFileInfo: { execute: vi.fn() },
  downloadFile: { execute: vi.fn() },
  deleteFile: { execute: vi.fn() },
  uploadAvatar: { execute: vi.fn() },
  getAvatar: { execute: vi.fn() },
  deleteAvatar: { execute: vi.fn() },
};

const getStorageUseCases = vi.fn(() => storageUseCases);

vi.mock('../../src/server/storage/storage-use-cases', () => ({
  getStorageUseCases,
}));

const adminSession = {
  user: { id: 'admin-1', role: 'admin', banned: false },
  session: { id: 'session-admin' },
};

const userSession = {
  user: { id: 'user-1', role: 'user', banned: false },
  session: { id: 'session-user' },
};

const bannedSession = {
  user: { id: 'admin-1', role: 'admin', banned: true },
  session: { id: 'session-banned' },
};

function jsonRequest(url: string, init: RequestInit = {}) {
  return new Request(url, init);
}

async function readJson(response: Response) {
  return response.json() as Promise<Record<string, unknown>>;
}

describe('KH-027 filename sanitizing and prefix checks', () => {
  it('drops path segments, rejects empty names, and replaces unsafe characters', async () => {
    const { sanitizeFilename } = await import('../../src/functions/storage-keys');

    expect(sanitizeFilename('../../etc/passwd')).toBe('passwd');
    expect(sanitizeFilename('folder\\notes.txt')).toBe('notes.txt');
    expect(sanitizeFilename('my file (1).pdf')).toBe('my_file__1_.pdf');
    expect(sanitizeFilename('')).toBeNull();
    expect(sanitizeFilename('..')).toBeNull();
    expect(sanitizeFilename('/')).toBeNull();
  });

  it('rejects prefix escape, parent segments, and leading slashes', async () => {
    const { assertTenantFileKey, decodeStorageKey } = await import('../../src/functions/storage-keys');

    expect(assertTenantFileKey('tenant-1', 'tenants/tenant-1/files/123-report.pdf')).toBe(true);
    expect(assertTenantFileKey('tenant-1', 'tenants/tenant-2/files/123-report.pdf')).toBe(false);
    expect(assertTenantFileKey('tenant-1', 'users/user-1/avatar')).toBe(false);
    expect(assertTenantFileKey('tenant-1', 'tenants/tenant-1/files/../secret')).toBe(false);
    expect(assertTenantFileKey('tenant-1', '/tenants/tenant-1/files/123-report.pdf')).toBe(false);
    expect(decodeStorageKey('tenants/tenant-1/files/123-report.pdf')).toBe(
      'tenants/tenant-1/files/123-report.pdf',
    );
  });
});

describe('KH-027 storage session gate', () => {
  beforeEach(() => {
    getSession.mockReset();
    getStartAuth.mockClear();
  });

  it('rejects a missing session and a banned user', async () => {
    const { requireStorageSession } = await import('../../src/functions/storage-auth');
    getSession.mockResolvedValue(null);

    await expect(
      requireStorageSession(
        createStartEnv(),
        jsonRequest('http://localhost:3000/api/storage/tenants/tenant-1/files'),
      ),
    ).rejects.toThrow(/Unauthorized|session/i);

    getSession.mockResolvedValue(bannedSession);
    await expect(
      requireStorageSession(
        createStartEnv(),
        jsonRequest('http://localhost:3000/api/storage/tenants/tenant-1/files', {
          headers: { cookie: 'session=banned' },
        }),
      ),
    ).rejects.toThrow(/Forbidden|banned/i);
  });

  it('loads the session from request headers through getStartAuth', async () => {
    const { requireStorageSession } = await import('../../src/functions/storage-auth');
    getSession.mockResolvedValue(adminSession);
    const request = jsonRequest('http://localhost:3000/api/storage/tenants/tenant-1/files', {
      headers: { cookie: 'better-auth.session_token=admin' },
    });

    await expect(requireStorageSession(createStartEnv(), request)).resolves.toEqual(adminSession);
    expect(getStartAuth).toHaveBeenCalledWith(expect.anything(), request.url);
    expect(getSession).toHaveBeenCalledWith({ headers: request.headers });
  });

  it('requires admin for tenant files and owner or admin for avatar writes', async () => {
    const { requireAdminSessionUser, requireAvatarWrite } = await import(
      '../../src/functions/storage-auth'
    );

    expect(() => requireAdminSessionUser(userSession)).toThrow(/Forbidden|admin/i);
    expect(() => requireAdminSessionUser(adminSession)).not.toThrow();
    expect(() => requireAvatarWrite(userSession, 'user-1')).not.toThrow();
    expect(() => requireAvatarWrite(userSession, 'user-2')).toThrow(/Forbidden|owner|admin/i);
    expect(() => requireAvatarWrite(adminSession, 'user-2')).not.toThrow();
  });
});

describe('KH-027 storage route handlers', () => {
  const membershipClients: Client[] = [];

  beforeEach(() => {
    vi.clearAllMocks();
    getSession.mockResolvedValue(adminSession);
    storageUseCases.listTenantFiles.execute.mockResolvedValue({ files: [], truncated: false });
  });

  afterEach(() => {
    while (membershipClients.length > 0) {
      membershipClients.pop()?.close();
    }
  });

  it('lets an admin upload, list, inspect, download, and delete a tenant file through getStorageUseCases', async () => {
    const handlers = await import('../../src/functions/storage.server');
    const env = createStartEnv();
    const file = new File(['hello'], '../unsafe name.txt', { type: 'text/plain' });
    const formData = new FormData();
    formData.append('file', file);

    storageUseCases.uploadTenantFile.execute.mockResolvedValue({
      key: 'tenants/tenant-1/files/123-unsafe_name.txt',
      size: 5,
    });
    storageUseCases.listTenantFiles.execute.mockResolvedValue({
      files: [{ key: 'tenants/tenant-1/files/123-unsafe_name.txt', size: 5 }],
      truncated: false,
    });
    storageUseCases.getFileInfo.execute.mockResolvedValue({
      key: 'tenants/tenant-1/files/123-unsafe_name.txt',
      size: 5,
      contentType: 'text/plain',
      etag: 'etag-1',
      uploaded: new Date('2026-01-01T00:00:00.000Z'),
    });
    storageUseCases.downloadFile.execute.mockResolvedValue({
      data: new Blob(['hello']).stream(),
      info: {
        key: 'tenants/tenant-1/files/123-unsafe_name.txt',
        size: 5,
        contentType: 'text/plain',
        etag: 'etag-1',
      },
    });
    storageUseCases.deleteFile.execute.mockResolvedValue(true);

    const uploaded = await handlers.uploadTenantFileHandler(
      env,
      jsonRequest('http://localhost:3000/api/storage/tenants/tenant-1/files', {
        method: 'POST',
        body: formData,
      }),
      { tenantId: 'tenant-1' },
    );
    expect(uploaded.status).toBe(201);
    expect(getStorageUseCases).toHaveBeenCalledWith(env);
    const uploadedBody = await readJson(uploaded);
    expect(JSON.stringify(uploadedBody)).not.toContain('localhost:8787');
    expect(storageUseCases.uploadTenantFile.execute).toHaveBeenCalledWith(
      'tenant-1',
      expect.objectContaining({ name: 'unsafe_name.txt' }),
    );

    const listed = await handlers.listTenantFilesHandler(
      env,
      jsonRequest('http://localhost:3000/api/storage/tenants/tenant-1/files?limit=10'),
      { tenantId: 'tenant-1' },
    );
    expect(listed.status).toBe(200);

    const info = await handlers.getTenantFileInfoHandler(
      env,
      jsonRequest(
        'http://localhost:3000/api/storage/tenants/tenant-1/files/info/tenants/tenant-1/files/123-unsafe_name.txt',
      ),
      {
        tenantId: 'tenant-1',
        key: 'tenants/tenant-1/files/123-unsafe_name.txt',
      },
    );
    expect(info.status).toBe(200);

    const downloaded = await handlers.downloadTenantFileHandler(
      env,
      jsonRequest(
        'http://localhost:3000/api/storage/tenants/tenant-1/files/tenants/tenant-1/files/123-unsafe_name.txt',
      ),
      {
        tenantId: 'tenant-1',
        key: 'tenants/tenant-1/files/123-unsafe_name.txt',
      },
    );
    expect(downloaded.status).toBe(200);
    expect(downloaded.headers.get('Cache-Control')).toBe('private');
    expect(await downloaded.text()).toBe('hello');

    const deleted = await handlers.deleteTenantFileHandler(
      env,
      jsonRequest(
        'http://localhost:3000/api/storage/tenants/tenant-1/files/tenants/tenant-1/files/123-unsafe_name.txt',
        { method: 'DELETE' },
      ),
      {
        tenantId: 'tenant-1',
        key: 'tenants/tenant-1/files/123-unsafe_name.txt',
      },
    );
    expect(deleted.status).toBe(200);
  });

  it('returns no file bytes or metadata when the session is missing or banned', async () => {
    const handlers = await import('../../src/functions/storage.server');
    getSession.mockResolvedValue(null);

    const anonymous = await handlers.listTenantFilesHandler(
      createStartEnv(),
      jsonRequest('http://localhost:3000/api/storage/tenants/tenant-1/files'),
      { tenantId: 'tenant-1' },
      null,
    );
    expect(anonymous.status).toBeGreaterThanOrEqual(400);
    expect(await anonymous.text()).not.toMatch(/files|key|bytes/i);
    expect(storageUseCases.listTenantFiles.execute).not.toHaveBeenCalled();

    getSession.mockResolvedValue(bannedSession);
    const banned = await handlers.downloadAvatarHandler(
      createStartEnv(),
      jsonRequest('http://localhost:3000/api/storage/users/user-1/avatar'),
      { userId: 'user-1' },
    );
    expect(banned.status).toBeGreaterThanOrEqual(400);
    expect(await banned.text()).not.toMatch(/avatar|image/i);
    expect(storageUseCases.getAvatar.execute).not.toHaveBeenCalled();
  });

  it('rejects a signed-in non-admin on tenant file routes', async () => {
    const handlers = await import('../../src/functions/storage.server');
    const client = await createMigratedClient();
    membershipClients.push(client);
    const now = Math.floor(Date.now() / 1000);
    await client.execute({
      sql: `INSERT INTO tenants (id, name, slug, status) VALUES
            ('tenant-1', 'North Hall', 'north-hall', 'active'),
            ('tenant-2', 'South Hall', 'south-hall', 'active')`,
    });
    await client.execute({
      sql: `INSERT INTO user (id, name, email, email_verified, role, banned, created_at, updated_at)
            VALUES
            ('user-1', 'South Member', 'south@example.test', 1, 'user', 0, ?, ?),
            ('member-1', 'North Member', 'north@example.test', 1, 'user', 0, ?, ?)`,
      args: [now, now, now, now],
    });
    await client.execute({
      sql: `INSERT INTO user_tenants (id, user_id, tenant_id, role, is_elder) VALUES
            ('m-south', 'user-1', 'tenant-2', 'member', 0),
            ('m-north', 'member-1', 'tenant-1', 'member', 0)`,
    });
    getSession.mockResolvedValue(userSession);

    const response = await handlers.listTenantFilesHandler(
      createStartEnv(d1FromLibsql(client)),
      jsonRequest('http://localhost:3000/api/storage/tenants/tenant-1/files'),
      { tenantId: 'tenant-1' },
      userSession,
    );

    expect(response.status).toBe(403);
    expect(storageUseCases.listTenantFiles.execute).not.toHaveBeenCalled();

    const memberResponse = await handlers.listTenantFilesHandler(
      createStartEnv(d1FromLibsql(client)),
      jsonRequest('http://localhost:3000/api/storage/tenants/tenant-1/files'),
      { tenantId: 'tenant-1' },
      { user: { id: 'member-1', role: 'user', banned: false }, session: { id: 'session-member' } },
    );
    expect(memberResponse.status).toBe(200);
    expect(storageUseCases.listTenantFiles.execute).toHaveBeenCalledWith('tenant-1', 50, undefined);
  });

  it('lets a non-admin write their own avatar and rejects another user avatar write', async () => {
    const handlers = await import('../../src/functions/storage.server');
    const file = new File(['avatar'], 'me.png', { type: 'image/png' });
    const formData = new FormData();
    formData.append('file', file);
    storageUseCases.uploadAvatar.execute.mockResolvedValue({
      key: 'users/user-1/avatar',
    });
    storageUseCases.deleteAvatar.execute.mockResolvedValue(true);
    storageUseCases.getAvatar.execute.mockResolvedValue({
      data: new Blob(['avatar']).stream(),
      info: { key: 'users/user-1/avatar', size: 6, contentType: 'image/png', etag: 'etag-a' },
    });

    const ownUpload = await handlers.uploadAvatarHandler(
      createStartEnv(),
      jsonRequest('http://localhost:3000/api/storage/users/user-1/avatar', {
        method: 'POST',
        body: formData,
      }),
      { userId: 'user-1' },
      userSession,
    );
    expect(ownUpload.status).toBe(201);
    const ownBody = await readJson(ownUpload);
    expect(ownBody).toEqual(
      expect.objectContaining({
        avatar: expect.objectContaining({
          url: '/api/storage/users/user-1/avatar',
        }),
      }),
    );

    const otherForm = new FormData();
    otherForm.append('file', new File(['avatar'], 'me.png', { type: 'image/png' }));
    const otherUpload = await handlers.uploadAvatarHandler(
      createStartEnv(),
      jsonRequest('http://localhost:3000/api/storage/users/user-2/avatar', {
        method: 'POST',
        body: otherForm,
      }),
      { userId: 'user-2' },
      userSession,
    );
    expect(otherUpload.status).toBe(403);
    expect(storageUseCases.uploadAvatar.execute).toHaveBeenCalledTimes(1);

    const otherDelete = await handlers.deleteAvatarHandler(
      createStartEnv(),
      jsonRequest('http://localhost:3000/api/storage/users/user-2/avatar', { method: 'DELETE' }),
      { userId: 'user-2' },
      userSession,
    );
    expect(otherDelete.status).toBe(403);

    const download = await handlers.downloadAvatarHandler(
      createStartEnv(),
      jsonRequest('http://localhost:3000/api/storage/users/user-2/avatar'),
      { userId: 'user-2' },
      userSession,
    );
    expect(download.status).toBe(200);
    expect(download.headers.get('Cache-Control')).toBe('private');
  });

  it('rejects prefix escape and parent-segment keys without reading or deleting the object', async () => {
    const handlers = await import('../../src/functions/storage.server');

    const escaped = await handlers.downloadTenantFileHandler(
      createStartEnv(),
      jsonRequest('http://localhost:3000/api/storage/tenants/tenant-1/files/tenants/tenant-2/files/secret.txt'),
      { tenantId: 'tenant-1', key: 'tenants/tenant-2/files/secret.txt' },
      adminSession,
    );
    const dotted = await handlers.getTenantFileInfoHandler(
      createStartEnv(),
      jsonRequest(
        'http://localhost:3000/api/storage/tenants/tenant-1/files/info/tenants/tenant-1/files/../secret.txt',
      ),
      { tenantId: 'tenant-1', key: 'tenants/tenant-1/files/../secret.txt' },
      adminSession,
    );
    const deleted = await handlers.deleteTenantFileHandler(
      createStartEnv(),
      jsonRequest('http://localhost:3000/api/storage/tenants/tenant-1/files/secret.txt', {
        method: 'DELETE',
      }),
      { tenantId: 'tenant-1', key: '/tenants/tenant-1/files/secret.txt' },
      adminSession,
    );

    expect(escaped.status).toBeGreaterThanOrEqual(400);
    expect(dotted.status).toBeGreaterThanOrEqual(400);
    expect(deleted.status).toBeGreaterThanOrEqual(400);
    expect(storageUseCases.downloadFile.execute).not.toHaveBeenCalled();
    expect(storageUseCases.getFileInfo.execute).not.toHaveBeenCalled();
    expect(storageUseCases.deleteFile.execute).not.toHaveBeenCalled();
  });

  it('returns not found for a missing object and rejects invalid avatar uploads', async () => {
    const handlers = await import('../../src/functions/storage.server');
    storageUseCases.downloadFile.execute.mockResolvedValue(null);
    storageUseCases.getAvatar.execute.mockResolvedValue(null);
    storageUseCases.uploadAvatar.execute.mockRejectedValue(
      new Error('Invalid file type. Only images allowed.'),
    );

    const missing = await handlers.downloadTenantFileHandler(
      createStartEnv(),
      jsonRequest(
        'http://localhost:3000/api/storage/tenants/tenant-1/files/tenants/tenant-1/files/missing.txt',
      ),
      { tenantId: 'tenant-1', key: 'tenants/tenant-1/files/missing.txt' },
      adminSession,
    );
    expect(missing.status).toBe(404);

    const missingAvatar = await handlers.downloadAvatarHandler(
      createStartEnv(),
      jsonRequest('http://localhost:3000/api/storage/users/user-1/avatar'),
      { userId: 'user-1' },
      userSession,
    );
    expect(missingAvatar.status).toBe(404);

    const formData = new FormData();
    formData.append('file', new File(['nope'], 'notes.txt', { type: 'text/plain' }));
    const invalid = await handlers.uploadAvatarHandler(
      createStartEnv(),
      jsonRequest('http://localhost:3000/api/storage/users/user-1/avatar', {
        method: 'POST',
        body: formData,
      }),
      { userId: 'user-1' },
      userSession,
    );
    expect(invalid.status).toBe(400);
  });
});

async function invokeCsrfMiddleware(request: Request): Promise<Response> {
  const { createCsrfMiddleware } = await import('@tanstack/react-start');
  const csrf = createCsrfMiddleware() as {
    options: {
      server: (ctx: {
        request: Request;
        pathname: string;
        context: Record<string, unknown>;
        next: () => Promise<Response> | Response;
      }) => Promise<Response> | Response;
    };
  };

  return csrf.options.server({
    request,
    pathname: new URL(request.url).pathname,
    context: {},
    next: async () => new Response('allowed', { status: 200 }),
  });
}

describe('KH-027 CSRF on mutating storage routes', () => {
  it('rejects a cross-origin mutation and allows a same-origin mutation', async () => {
    const crossOrigin = await invokeCsrfMiddleware(
      jsonRequest('http://localhost:3000/api/storage/tenants/tenant-1/files', {
        method: 'POST',
        headers: { Origin: 'https://evil.example' },
      }),
    );
    expect(crossOrigin.status).toBe(403);
    expect(await crossOrigin.text()).toMatch(/Forbidden/i);

    const sameOrigin = await invokeCsrfMiddleware(
      jsonRequest('http://localhost:3000/api/storage/tenants/tenant-1/files', {
        method: 'POST',
        headers: { Origin: 'http://localhost:3000' },
      }),
    );
    expect(sameOrigin.status).toBe(200);
    expect(await sameOrigin.text()).toBe('allowed');
  });
});

describe('KH-027 Start wiring and unchanged Hono surface', () => {
  it('adds authenticated Start storage server routes under /api/storage', () => {
    const routeFiles = collectFiles(join(repoRoot, 'src/routes/api/storage')).filter((file) =>
      /\.(ts|tsx)$/.test(file),
    );
    const source = routeFiles.map((file) => readFileSync(file, 'utf8')).join('\n');
    const helperSource = collectFiles(join(repoRoot, 'src/functions'))
      .filter((file) => /storage/.test(file))
      .map((file) => readFileSync(file, 'utf8'))
      .join('\n');

    expect(routeFiles.length).toBeGreaterThan(0);
    expect(source).toMatch(/createFileRoute\(\s*['"]\/api\/storage\/tenants\/\$tenantId\/files\/?['"]/);
    expect(source).toMatch(/\/api\/storage\/tenants\/\$tenantId\/files\/\$/);
    expect(source).toMatch(/\/api\/storage\/users\/\$userId\/avatar/);
    expect(source).toMatch(/getStorageUseCases|storage\.server|uploadTenantFileHandler/);
    expect(source + helperSource).toMatch(/createMiddleware\(\s*\{\s*type:\s*['"]request['"]/);
    expect(source + helperSource).toMatch(/getStartAuth/);
    expect(source + helperSource).toMatch(/getSession\(\s*\{\s*headers:/);
    expect(source + helperSource).toMatch(/banned\s*===\s*true/);
    expect(source).toMatch(/createCsrfMiddleware/);
    expect(source).not.toMatch(/storageCsrfMiddleware|assertSameOriginMutation/);
    expect(source).not.toMatch(/createServerFn/);
    expect(source).not.toMatch(/localhost:8787/);
    expect(existsSync(join(repoRoot, 'src/start.ts'))).toBe(false);
    expect(existsSync(join(repoRoot, 'src/routes/api/storage/files'))).toBe(false);
  });

  it('binds R2 STORAGE on the root Worker and keeps D1 and KV', () => {
    const wrangler = JSON.parse(stripJsonc(readRepoFile('wrangler.jsonc'))) as {
      kv_namespaces?: Array<{ binding?: string }>;
      r2_buckets?: Array<{ binding?: string; bucket_name?: string }>;
      d1_databases?: unknown;
    };

    expect(wrangler.d1_databases).toBeDefined();
    expect(wrangler.kv_namespaces).toEqual(
      expect.arrayContaining([expect.objectContaining({ binding: 'CACHE' })]),
    );
    expect(wrangler.r2_buckets).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          binding: 'STORAGE',
          bucket_name: 'khhub-start-storage',
        }),
      ]),
    );
    expect(readRepoFile('wrangler.jsonc')).not.toMatch(/apps\/api\/\.wrangler\/state/);
    expect(readRepoFile('wrangler.jsonc')).toContain('khhub-start-storage');
  });

  it('keeps storage on authenticated Start server routes after the Hono tree is gone', () => {
    expect(existsSync(join(repoRoot, 'apps'))).toBe(false);
    expect(existsSync(join(repoRoot, 'src/routes/api/storage'))).toBe(true);
    expect(readRepoFile('src/server/storage/storage-use-cases.ts')).toContain('getStorageUseCases');
    expect(existsSync(join(repoRoot, 'src/shared/infrastructure/lib/api-client.ts'))).toBe(false);
  });

  it('does not add storage UI, membership checks, user.image sync, or cloudflare:workers in src/server', () => {
    const serverFiles = collectFiles(join(repoRoot, 'src/server')).filter((file) =>
      file.endsWith('.ts'),
    );
    const routeSource = collectFiles(join(repoRoot, 'src/routes'))
      .filter((file) => /\.(ts|tsx)$/.test(file))
      .map((file) => readFileSync(file, 'utf8'))
      .join('\n');

    expect(routeSource).not.toMatch(/userTenants|tenant membership/i);
    expect(readRepoFile('src/server/storage/application/use-cases/upload-avatar.use-case.ts')).not.toMatch(
      /user\.image/,
    );
    expect(existsSync(join(repoRoot, 'src/features/storage'))).toBe(false);
    for (const file of serverFiles) {
      expect(readFileSync(file, 'utf8'), file).not.toContain('cloudflare:workers');
    }
  });
});
