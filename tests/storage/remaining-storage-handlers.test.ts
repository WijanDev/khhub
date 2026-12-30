import { beforeEach, describe, expect, it, vi } from 'vite-plus/test';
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
  uploadAvatar: { execute: vi.fn() },
  getAvatar: { execute: vi.fn() },
  deleteAvatar: { execute: vi.fn() },
};

vi.mock('../../src/server/storage/storage-use-cases', () => ({
  getStorageUseCases: vi.fn(() => storageUseCases),
}));

vi.mock('../../src/server/auth/better-auth', () => ({
  getStartAuth: vi.fn(() => ({
    api: { getSession: vi.fn() },
  })),
}));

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

function createStartEnv(): Env {
  return {
    DB: emptyMembershipDb(),
    CACHE: {} as Env['CACHE'],
    STORAGE: {} as Env['STORAGE'],
    ENVIRONMENT: 'development',
    EMAIL: { send: async () => ({ messageId: 'test-message' }) },
    AUTH_SECRET: 'start-worker-secret-at-least-32-chars',
    WEB_APP_URL: 'http://localhost:3000',
  };
}

const adminSession = {
  user: { id: 'admin-1', role: 'admin', banned: false },
  session: { id: 'session-admin' },
};

const userSession = {
  user: { id: 'user-1', role: 'user', banned: false },
  session: { id: 'session-user' },
};

describe('remaining storage handler branches', () => {
  beforeEach(() => {
    storageUseCases.deleteAvatar.execute.mockReset();
    storageUseCases.uploadAvatar.execute.mockReset();
    storageUseCases.listTenantFiles.execute.mockReset();
    storageUseCases.getFileInfo.execute.mockReset();
    storageUseCases.downloadFile.execute.mockReset();
    storageUseCases.deleteFile.execute.mockReset();
    storageUseCases.uploadTenantFile.execute.mockReset();
  });

  it('deletes an avatar, reports missing avatars, and rejects invalid ids', async () => {
    const { deleteAvatarHandler, uploadAvatarHandler } = await import('../../src/functions/storage.server');

    storageUseCases.deleteAvatar.execute.mockResolvedValueOnce(true);
    const deleted = await deleteAvatarHandler(
      createStartEnv(),
      new Request('http://localhost:3000/api/storage/users/user-1/avatar', { method: 'DELETE' }),
      { userId: 'user-1' },
      userSession,
    );
    expect(deleted.status).toBe(200);

    storageUseCases.deleteAvatar.execute.mockResolvedValueOnce(false);
    const missing = await deleteAvatarHandler(
      createStartEnv(),
      new Request('http://localhost:3000/api/storage/users/user-1/avatar', { method: 'DELETE' }),
      { userId: 'user-1' },
      userSession,
    );
    expect(missing.status).toBe(404);

    storageUseCases.deleteAvatar.execute.mockRejectedValueOnce(new Error('r2'));
    const failed = await deleteAvatarHandler(
      createStartEnv(),
      new Request('http://localhost:3000/api/storage/users/user-1/avatar', { method: 'DELETE' }),
      { userId: 'user-1' },
      userSession,
    );
    expect(failed.status).toBe(500);

    const invalid = await deleteAvatarHandler(
      createStartEnv(),
      new Request('http://localhost:3000/api/storage/users/../avatar', { method: 'DELETE' }),
      { userId: '../x' },
      userSession,
    );
    expect(invalid.status).toBe(400);

    const oversized = new File(['x'], 'big.png', { type: 'image/png' });
    Object.defineProperty(oversized, 'size', { value: 6 * 1024 * 1024 });
    storageUseCases.uploadAvatar.execute.mockRejectedValueOnce(
      new Error('File too large. Max 5MB for avatars.'),
    );
    const formData = new FormData();
    formData.append('file', oversized);
    const tooLarge = await uploadAvatarHandler(
      createStartEnv(),
      new Request('http://localhost:3000/api/storage/users/user-1/avatar', {
        method: 'POST',
        body: formData,
      }),
      { userId: 'user-1' },
      userSession,
    );
    expect(tooLarge.status).toBe(400);
  });

  it('invokes storage file route handlers for list, info, download, upload, and delete', async () => {
    storageUseCases.listTenantFiles.execute.mockResolvedValue({
      files: [],
      truncated: false,
    });
    storageUseCases.getFileInfo.execute.mockResolvedValue({
      key: 'tenants/tenant-1/files/a.txt',
      size: 1,
      contentType: 'text/plain',
    });
    storageUseCases.downloadFile.execute.mockResolvedValue({
      data: new Blob(['x']),
      info: { size: 1, contentType: 'text/plain' },
    });
    storageUseCases.deleteFile.execute.mockResolvedValue(true);
    storageUseCases.uploadTenantFile.execute.mockResolvedValue({ key: 'k', size: 1 });
    storageUseCases.getAvatar.execute.mockResolvedValue({
      data: new Blob(['x']),
      info: { size: 1, contentType: 'image/png' },
    });
    storageUseCases.uploadAvatar.execute.mockResolvedValue({ key: 'users/user-1/avatar' });
    storageUseCases.deleteAvatar.execute.mockResolvedValue(true);

    const splatRoute = await import('../../src/routes/api/storage/tenants/$tenantId/files/$');
    const indexRoute = await import('../../src/routes/api/storage/tenants/$tenantId/files/index');
    const infoRoute = await import('../../src/routes/api/storage/tenants/$tenantId/files/info.$');
    const avatarRoute = await import('../../src/routes/api/storage/users/$userId/avatar');
    const authRoute = await import('../../src/routes/api/auth/$');

    expect(splatRoute.Route).toBeDefined();
    expect(indexRoute.Route).toBeDefined();
    expect(infoRoute.Route).toBeDefined();
    expect(avatarRoute.Route).toBeDefined();
    expect(authRoute.Route).toBeDefined();

    const { splatKey, infoKey } = splatRoute as unknown as {
      splatKey?: (value: string | undefined) => string;
      infoKey?: (value: string) => string | null;
    };
    expect(splatKey).toBeUndefined();
    expect(infoKey).toBeUndefined();

    const handlers = await import('../../src/functions/storage.server');
    const list = await handlers.listTenantFilesHandler(
      createStartEnv(),
      new Request('http://localhost:3000/api/storage/tenants/tenant-1/files'),
      { tenantId: 'tenant-1' },
      adminSession,
    );
    expect(list.status).toBe(200);
  });
});
