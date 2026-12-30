import { commands } from 'vite-plus/test/browser/context';
import { describe, expect, it } from 'vite-plus/test';

const privateServerFunctions = [
  { modulePath: '/src/functions/users.ts', exportName: 'listUsers', method: 'GET' },
  { modulePath: '/src/functions/users.ts', exportName: 'getUser', method: 'GET' },
  { modulePath: '/src/functions/users.ts', exportName: 'updateUser', method: 'POST' },
  { modulePath: '/src/functions/users.ts', exportName: 'deleteUser', method: 'POST' },
  { modulePath: '/src/functions/users.ts', exportName: 'addUserToTenant', method: 'POST' },
  { modulePath: '/src/functions/users.ts', exportName: 'updateUserRole', method: 'POST' },
  { modulePath: '/src/functions/users.ts', exportName: 'removeUserFromTenant', method: 'POST' },
  { modulePath: '/src/functions/users.ts', exportName: 'purgeUsersCache', method: 'POST' },
  { modulePath: '/src/functions/tenants.ts', exportName: 'listTenants', method: 'GET' },
  { modulePath: '/src/functions/tenants.ts', exportName: 'getTenant', method: 'GET' },
  { modulePath: '/src/functions/tenants.ts', exportName: 'createTenant', method: 'POST' },
  { modulePath: '/src/functions/tenants.ts', exportName: 'updateTenant', method: 'POST' },
  { modulePath: '/src/functions/tenants.ts', exportName: 'deleteTenant', method: 'POST' },
  { modulePath: '/src/functions/tenants.ts', exportName: 'listTenantConnections', method: 'GET' },
  { modulePath: '/src/functions/tenants.ts', exportName: 'createTenantConnection', method: 'POST' },
  { modulePath: '/src/functions/tenants.ts', exportName: 'updateTenantConnection', method: 'POST' },
  { modulePath: '/src/functions/tenants.ts', exportName: 'deleteTenantConnection', method: 'POST' },
  { modulePath: '/src/functions/cache.ts', exportName: 'purgeCache', method: 'POST' },
  { modulePath: '/src/functions/cache.ts', exportName: 'purgeCacheByType', method: 'POST' },
  { modulePath: '/src/functions/invitations.ts', exportName: 'createInvitationFn', method: 'POST' },
  { modulePath: '/src/functions/invitations.ts', exportName: 'getInvitationContextFn', method: 'GET' },
] as const;

const privateStorageCalls = [
  { method: 'GET', path: '/api/storage/tenants/tenant-001/files' },
  { method: 'POST', path: '/api/storage/tenants/tenant-001/files' },
  {
    method: 'GET',
    path: '/api/storage/tenants/tenant-001/files/info/tenants/tenant-001/files/missing.txt',
  },
  {
    method: 'GET',
    path: '/api/storage/tenants/tenant-001/files/tenants/tenant-001/files/missing.txt',
  },
  {
    method: 'DELETE',
    path: '/api/storage/tenants/tenant-001/files/tenants/tenant-001/files/missing.txt',
  },
  { method: 'GET', path: '/api/storage/users/user-001/avatar' },
  { method: 'POST', path: '/api/storage/users/user-001/avatar' },
  { method: 'DELETE', path: '/api/storage/users/user-001/avatar' },
] as const;

const moduleSources = new Map<string, string>();

async function readServerFnId(modulePath: string, exportName: string): Promise<string> {
  let source = moduleSources.get(modulePath);
  if (!source) {
    source = (await commands.requestLocalApp({ path: modulePath })).bodyText;
    moduleSources.set(modulePath, source);
  }

  const match = source.match(
    new RegExp(
      `export const ${exportName} = createServerFn[\\s\\S]*?createClientRpc\\("([^"]+)"\\)`,
    ),
  );
  if (!match?.[1]) {
    throw new Error(`Missing server function id for ${exportName} in ${modulePath}`);
  }
  return match[1];
}

describe('KH-15 live Start server boundary', () => {
  it('rejects every private server function called without cookies', { timeout: 60_000 }, async () => {
    for (const serverFn of privateServerFunctions) {
      const id = await readServerFnId(serverFn.modulePath, serverFn.exportName);
      const response = await commands.requestLocalApp({
        path: `/_serverFn/${id}`,
        method: serverFn.method,
      });

      expect(response.bodyText, serverFn.exportName).toMatch(/Unauthorized/);
      expect(response.bodyText, serverFn.exportName).not.toMatch(
        /kh15-user@example.com|Acme Corp|connectionString/,
      );
    }
  });

  it('rejects every private storage route called without cookies', { timeout: 30_000 }, async () => {
    for (const call of privateStorageCalls) {
      const response = await commands.requestLocalApp({
        path: call.path,
        method: call.method,
      });

      expect(response.status, `${call.method} ${call.path}`).toBe(401);
      expect(response.bodyText).toMatch(/Unauthorized/);
      expect(response.bodyText).not.toMatch(/"files"|avatar|bytes/i);
    }
  });

  it('keeps the public hello server function available without a session', async () => {
    const id = await readServerFnId('/src/functions/hello.ts', 'getHello');
    const response = await commands.requestLocalApp({
      path: `/_serverFn/${id}`,
      method: 'GET',
    });

    expect(response.status).toBe(200);
    expect(response.bodyText).toMatch(/Hello from KH Hub!/);
  });
});

declare module 'vite-plus/test/browser/context' {
  interface BrowserCommands {
    requestLocalApp: (request: {
      path: string;
      method?: string;
      headers?: Record<string, string>;
    }) => Promise<{
      status: number;
      bodyText: string;
    }>;
  }
}
