import { beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { GetAllUsersUseCase } from '../../src/server/users/application/use-cases/get-all-users.use-case';
import { GetUserByIdUseCase } from '../../src/server/users/application/use-cases/get-user-by-id.use-case';
import { UpdateUserUseCase } from '../../src/server/users/application/use-cases/update-user.use-case';
import { DeleteUserUseCase } from '../../src/server/users/application/use-cases/delete-user.use-case';
import { AddUserToTenantUseCase } from '../../src/server/users/application/use-cases/add-user-to-tenant.use-case';
import { UpdateUserRoleUseCase } from '../../src/server/users/application/use-cases/update-user-role.use-case';
import { RemoveUserFromTenantUseCase } from '../../src/server/users/application/use-cases/remove-user-from-tenant.use-case';
import { PurgeUsersCacheUseCase } from '../../src/server/users/application/use-cases/purge-users-cache.use-case';
import { GetAllTenantsUseCase } from '../../src/server/tenants/application/use-cases/get-all-tenants.use-case';
import { GetTenantByIdUseCase } from '../../src/server/tenants/application/use-cases/get-tenant-by-id.use-case';
import { CreateTenantUseCase } from '../../src/server/tenants/application/use-cases/create-tenant.use-case';
import { UpdateTenantUseCase } from '../../src/server/tenants/application/use-cases/update-tenant.use-case';
import { DeleteTenantUseCase } from '../../src/server/tenants/application/use-cases/delete-tenant.use-case';
import { GetTenantConnectionsUseCase } from '../../src/server/tenants/application/use-cases/get-tenant-connections.use-case';
import { CreateConnectionUseCase } from '../../src/server/tenants/application/use-cases/create-connection.use-case';
import { UpdateConnectionUseCase } from '../../src/server/tenants/application/use-cases/update-connection.use-case';
import { DeleteConnectionUseCase } from '../../src/server/tenants/application/use-cases/delete-connection.use-case';
import { PurgeAllCacheUseCase } from '../../src/server/cache/application/use-cases/purge-all-cache.use-case';
import { PurgeCacheByTypeUseCase } from '../../src/server/cache/application/use-cases/purge-cache-by-type.use-case';
import { DrizzleUserRepository } from '../../src/server/users/infrastructure/persistence/user.repository';
import { DrizzleTenantRepository } from '../../src/server/tenants/infrastructure/persistence/tenant.repository';
import {
  accounts,
  sessions,
  tenants,
  userTenants,
  users,
  verifications,
} from '../../src/server/db/schema';
import type { Env } from '../../src/server/env';

function cacheMock() {
  return {
    getOrSet: vi.fn(async (_key: string, loader: () => Promise<unknown>) => loader()),
    delete: vi.fn(async () => undefined),
    invalidateUser: vi.fn(async () => undefined),
    invalidateTenant: vi.fn(async () => undefined),
    purgeAll: vi.fn(async () => 2),
    purgeByType: vi.fn(async () => 1),
  };
}

function chain(result: unknown) {
  const returning = vi.fn(async () => result);
  const where = vi.fn(() => ({ returning }));
  const set = vi.fn(() => ({ where }));
  const values = vi.fn(() => ({ returning }));
  return { returning, where, set, values };
}

describe('user and tenant use cases', () => {
  const user = { id: 'user-1', name: 'Ada', email: 'ada@example.com' };
  const tenant = { id: 'tenant-1', name: 'Acme', slug: 'acme' };
  const membership = { id: 'm-1', userId: 'user-1', tenantId: 'tenant-1', role: 'member' };
  const connection = { id: 'conn-1', tenantId: 'tenant-1', isPrimary: true };

  it('runs user use cases through cache and repository', async () => {
    const cache = cacheMock();
    const repo = {
      findAll: vi.fn(async () => [user]),
      findByIdWithTenants: vi.fn(async () => ({ ...user, tenants: [] })),
      update: vi.fn(async () => user),
      delete: vi.fn(async () => user),
      addTenantMembership: vi.fn(async () => membership),
      updateTenantRole: vi.fn(async () => membership),
      removeTenantMembership: vi.fn(async () => membership),
    };

    await expect(new GetAllUsersUseCase(repo as never, cache as never).execute()).resolves.toEqual([
      user,
    ]);
    await expect(
      new GetUserByIdUseCase(repo as never, cache as never).execute('user-1'),
    ).resolves.toMatchObject({ id: 'user-1' });
    await expect(
      new UpdateUserUseCase(repo as never, cache as never).execute('user-1', { name: 'Ada' }),
    ).resolves.toEqual(user);
    await expect(
      new AddUserToTenantUseCase(repo as never, cache as never).execute('user-1', 'tenant-1', 'member'),
    ).resolves.toEqual(membership);
    await expect(
      new UpdateUserRoleUseCase(repo as never, cache as never).execute('user-1', 'tenant-1', 'coordinador'),
    ).resolves.toEqual(membership);
    await expect(
      new RemoveUserFromTenantUseCase(repo as never, cache as never).execute('user-1', 'tenant-1'),
    ).resolves.toEqual(membership);
    await expect(new PurgeUsersCacheUseCase(cache as never).execute()).resolves.toBe(1);

    const emailService = { sendEmail: vi.fn(async () => undefined) };
    await expect(
      new DeleteUserUseCase(repo as never, cache as never, emailService as never).execute('user-1'),
    ).resolves.toEqual(user);

    repo.update.mockResolvedValueOnce(undefined);
    await expect(
      new UpdateUserUseCase(repo as never, cache as never).execute('missing', { name: 'X' }),
    ).resolves.toBeUndefined();
    repo.delete.mockResolvedValueOnce(undefined);
    await expect(
      new DeleteUserUseCase(repo as never, cache as never, emailService as never).execute('missing'),
    ).resolves.toBeUndefined();
    repo.updateTenantRole.mockResolvedValueOnce(undefined);
    await expect(
      new UpdateUserRoleUseCase(repo as never, cache as never).execute('user-1', 'tenant-1', 'coordinador'),
    ).resolves.toBeUndefined();
    repo.removeTenantMembership.mockResolvedValueOnce(undefined);
    await expect(
      new RemoveUserFromTenantUseCase(repo as never, cache as never).execute('user-1', 'tenant-1'),
    ).resolves.toBeUndefined();

    emailService.sendEmail.mockRejectedValueOnce(new Error('smtp'));
    repo.delete.mockResolvedValueOnce(user);
    await expect(
      new DeleteUserUseCase(repo as never, cache as never, emailService as never).execute('user-1'),
    ).resolves.toEqual(user);
  });

  it('runs tenant and cache use cases', async () => {
    const cache = cacheMock();
    const repo = {
      findAll: vi.fn(async () => [tenant]),
      findById: vi.fn(async () => tenant),
      create: vi.fn(async () => tenant),
      update: vi.fn(async () => tenant),
      delete: vi.fn(async () => tenant),
      findConnections: vi.fn(async () => [connection]),
      createConnection: vi.fn(async () => connection),
      updateConnection: vi.fn(async () => connection),
      deleteConnection: vi.fn(async () => connection),
      unsetPrimaryConnections: vi.fn(async () => undefined),
    };

    await expect(new GetAllTenantsUseCase(repo as never, cache as never).execute()).resolves.toEqual([
      tenant,
    ]);
    await expect(
      new GetTenantByIdUseCase(repo as never, cache as never).execute('tenant-1'),
    ).resolves.toEqual(tenant);
    await expect(
      new CreateTenantUseCase(repo as never, cache as never).execute({ name: 'Acme', slug: 'acme' }),
    ).resolves.toEqual(tenant);
    await expect(
      new UpdateTenantUseCase(repo as never, cache as never).execute('tenant-1', { name: 'Acme' }),
    ).resolves.toEqual(tenant);
    await expect(
      new DeleteTenantUseCase(repo as never, cache as never).execute('tenant-1'),
    ).resolves.toEqual(tenant);
    await expect(
      new GetTenantConnectionsUseCase(repo as never, cache as never).execute('tenant-1'),
    ).resolves.toEqual([connection]);
    await expect(
      new CreateConnectionUseCase(repo as never, cache as never).execute({
        tenantId: 'tenant-1',
        name: 'Primary',
        dbType: 'd1',
        connectionString: 'd1://tenant-1',
        isPrimary: true,
      }),
    ).resolves.toEqual(connection);
    await expect(
      new UpdateConnectionUseCase(repo as never, cache as never).execute('tenant-1', 'conn-1', {
        isPrimary: true,
      }),
    ).resolves.toEqual(connection);
    await expect(
      new DeleteConnectionUseCase(repo as never, cache as never).execute('tenant-1', 'conn-1'),
    ).resolves.toEqual(connection);
    await expect(new PurgeAllCacheUseCase(cache as never).execute()).resolves.toBe(2);
    await expect(new PurgeCacheByTypeUseCase(cache as never).execute('users')).resolves.toBe(1);

    repo.update.mockResolvedValueOnce(undefined);
    await expect(
      new UpdateTenantUseCase(repo as never, cache as never).execute('missing', { name: 'X' }),
    ).resolves.toBeUndefined();
    repo.delete.mockResolvedValueOnce(undefined);
    await expect(
      new DeleteTenantUseCase(repo as never, cache as never).execute('missing'),
    ).resolves.toBeUndefined();
    repo.updateConnection.mockResolvedValueOnce(undefined);
    await expect(
      new UpdateConnectionUseCase(repo as never, cache as never).execute('tenant-1', 'missing', {}),
    ).resolves.toBeUndefined();
    repo.deleteConnection.mockResolvedValueOnce(undefined);
    await expect(
      new DeleteConnectionUseCase(repo as never, cache as never).execute('tenant-1', 'missing'),
    ).resolves.toBeUndefined();
    await new CreateConnectionUseCase(repo as never, cache as never).execute({
      tenantId: 'tenant-1',
      name: 'Secondary',
      dbType: 'd1',
      connectionString: 'd1://tenant-1',
      isPrimary: false,
    });
  });
});

describe('drizzle repositories', () => {
  it('reads and writes users through the drizzle repository', async () => {
    const user = { id: 'user-1', name: 'Ada' };
    const membership = { id: 'm-1' };
    const updateChain = chain([user]);
    const deleteChain = chain([user]);
    const insertChain = chain([membership]);
    const roleChain = chain([membership]);
    const removeChain = chain([membership]);
    const db = {
      query: {
        users: {
          findMany: vi.fn(async () => [user]),
          findFirst: vi.fn(async () => ({
            ...user,
            userTenants: [{ tenant: { id: 'tenant-1' }, role: 'coordinador' }],
          })),
        },
      },
      update: vi.fn(() => updateChain),
      delete: vi.fn(() => deleteChain),
      insert: vi.fn(() => insertChain),
    };
    const repo = new DrizzleUserRepository(db as never);

    await expect(repo.findAll()).resolves.toEqual([user]);
    await expect(repo.findByIdWithTenants('user-1')).resolves.toMatchObject({
      id: 'user-1',
      tenants: [{ role: 'coordinador' }],
    });
    db.query.users.findFirst.mockResolvedValueOnce(null);
    await expect(repo.findByIdWithTenants('missing')).resolves.toBeNull();
    await expect(repo.update('user-1', { name: 'Ada' })).resolves.toEqual(user);
    await expect(repo.delete('user-1')).resolves.toEqual(user);
    db.insert.mockReturnValueOnce(insertChain);
    await expect(repo.addTenantMembership('user-1', 'tenant-1', 'member')).resolves.toEqual(membership);
    db.update.mockReturnValueOnce(roleChain);
    await expect(repo.updateTenantRole('user-1', 'tenant-1', 'coordinador')).resolves.toEqual(membership);
    db.delete.mockReturnValueOnce(removeChain);
    await expect(repo.removeTenantMembership('user-1', 'tenant-1')).resolves.toEqual(membership);
  });

  it('reads and writes tenants through the drizzle repository', async () => {
    const tenant = { id: 'tenant-1', name: 'Acme', slug: 'acme' };
    const connection = { id: 'conn-1' };
    const db = {
      query: {
        tenants: {
          findMany: vi.fn(async () => [tenant]),
          findFirst: vi.fn(async () => tenant),
        },
        tenantConnections: {
          findMany: vi.fn(async () => [connection]),
        },
      },
      insert: vi.fn(() => chain([tenant])),
      update: vi.fn(() => chain([tenant])),
      delete: vi.fn(() => chain([tenant])),
    };
    const repo = new DrizzleTenantRepository(db as never);

    await expect(repo.findAll()).resolves.toEqual([tenant]);
    await expect(repo.findById('tenant-1')).resolves.toEqual(tenant);
    await expect(repo.findBySlug('acme')).resolves.toEqual(tenant);
    await expect(repo.create({ name: 'Acme', slug: 'acme' })).resolves.toEqual(tenant);
    await expect(repo.update('tenant-1', { name: 'Acme', slug: undefined })).resolves.toEqual(tenant);
    await expect(repo.delete('tenant-1')).resolves.toEqual(tenant);
    await expect(repo.findConnections('tenant-1')).resolves.toEqual([connection]);
    db.insert.mockReturnValueOnce(chain([connection]));
    await expect(
      repo.createConnection({
        tenantId: 'tenant-1',
        name: 'Primary',
        dbType: 'd1',
        connectionString: 'd1://x',
        isPrimary: true,
      }),
    ).resolves.toEqual(connection);
    db.update.mockReturnValueOnce(chain([connection]));
    await expect(repo.updateConnection('conn-1', { name: 'Primary', status: undefined })).resolves.toEqual(
      connection,
    );
    db.delete.mockReturnValueOnce(chain([connection]));
    await expect(repo.deleteConnection('conn-1')).resolves.toEqual(connection);
    db.update.mockReturnValueOnce({
      set: vi.fn(() => ({
        where: vi.fn(async () => undefined),
      })),
    });
    await expect(repo.unsetPrimaryConnections('tenant-1')).resolves.toBeUndefined();
  });
});

describe('schema default factories', () => {
  it('creates default ids and timestamps', () => {
    for (const column of [
      tenants.id,
      users.id,
      sessions.id,
      accounts.id,
      verifications.id,
      userTenants.id,
    ]) {
      const value = (column as { defaultFn?: () => string }).defaultFn?.();
      expect(typeof value).toBe('string');
    }
    for (const column of [
      users.createdAt,
      users.updatedAt,
      sessions.createdAt,
      sessions.updatedAt,
      accounts.createdAt,
      accounts.updatedAt,
      verifications.createdAt,
      verifications.updatedAt,
    ]) {
      const value = (column as { defaultFn?: () => Date }).defaultFn?.();
      expect(value).toBeInstanceOf(Date);
    }
  });
});

describe('storage use cases', () => {
  const env = { STORAGE: {} } as Env;

  beforeEach(() => {
    vi.resetModules();
  });

  it('uploads, lists, and deletes tenant files and avatars', async () => {
    const storageManager = {
      upload: vi.fn(async () => ({ key: 'k', size: 4 })),
      list: vi.fn(async () => ({ files: [], truncated: false })),
      head: vi.fn(async () => ({ key: 'k' })),
      download: vi.fn(async () => ({ data: new Blob(['x']), info: { size: 1 } })),
      exists: vi.fn(async () => true),
      delete: vi.fn(async () => undefined),
    };
    vi.doMock('../../src/server/storage/infrastructure/r2-storage', async () => {
      const actual = await vi.importActual<typeof import('../../src/server/storage/infrastructure/r2-storage')>(
        '../../src/server/storage/infrastructure/r2-storage',
      );
      return {
        ...actual,
        createStorageManager: () => storageManager,
      };
    });

    const { UploadTenantFileUseCase } = await import(
      '../../src/server/storage/application/use-cases/upload-tenant-file.use-case'
    );
    const { ListTenantFilesUseCase } = await import(
      '../../src/server/storage/application/use-cases/list-tenant-files.use-case'
    );
    const { GetFileInfoUseCase } = await import(
      '../../src/server/storage/application/use-cases/get-file-info.use-case'
    );
    const { DownloadFileUseCase } = await import(
      '../../src/server/storage/application/use-cases/download-file.use-case'
    );
    const { DeleteFileUseCase } = await import(
      '../../src/server/storage/application/use-cases/delete-file.use-case'
    );
    const { UploadAvatarUseCase } = await import(
      '../../src/server/storage/application/use-cases/upload-avatar.use-case'
    );
    const { GetAvatarUseCase } = await import(
      '../../src/server/storage/application/use-cases/get-avatar.use-case'
    );
    const { DeleteAvatarUseCase } = await import(
      '../../src/server/storage/application/use-cases/delete-avatar.use-case'
    );

    const file = new File(['data'], 'notes.txt', { type: 'text/plain' });
    await expect(new UploadTenantFileUseCase(env).execute('tenant-1', file)).resolves.toMatchObject({
      key: 'k',
    });
    const oversized = new File(['x'], 'big.bin');
    Object.defineProperty(oversized, 'size', { value: 101 * 1024 * 1024 });
    await expect(new UploadTenantFileUseCase(env).execute('tenant-1', oversized)).rejects.toThrow(
      /too large/i,
    );

    await new ListTenantFilesUseCase(env).execute('tenant-1', 10);
    await new GetFileInfoUseCase(env).execute('tenants/tenant-1/files/a.txt');
    await new DownloadFileUseCase(env).execute('tenants/tenant-1/files/a.txt');
    await expect(new DeleteFileUseCase(env).execute('tenants/tenant-1/files/a.txt')).resolves.toBe(true);
    storageManager.exists.mockResolvedValueOnce(false);
    await expect(new DeleteFileUseCase(env).execute('missing')).resolves.toBe(false);

    const avatar = new File(['img'], 'a.png', { type: 'image/png' });
    await new UploadAvatarUseCase(env).execute('user-1', avatar);
    await expect(
      new UploadAvatarUseCase(env).execute('user-1', new File(['x'], 'a.txt', { type: 'text/plain' })),
    ).rejects.toThrow(/Invalid file type/);
    const oversizedAvatar = new File(['x'], 'big.png', { type: 'image/png' });
    Object.defineProperty(oversizedAvatar, 'size', { value: 6 * 1024 * 1024 });
    await expect(new UploadAvatarUseCase(env).execute('user-1', oversizedAvatar)).rejects.toThrow(
      /too large/i,
    );

    await new GetAvatarUseCase(env).execute('user-1');
    await expect(new DeleteAvatarUseCase(env).execute('user-1')).resolves.toBe(true);
    storageManager.exists.mockResolvedValueOnce(false);
    await expect(new DeleteAvatarUseCase(env).execute('user-1')).resolves.toBe(false);
  });
});
