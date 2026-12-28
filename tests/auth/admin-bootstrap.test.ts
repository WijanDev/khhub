import { createClient, type Client } from '@libsql/client';
import { hashPassword, verifyPassword } from 'better-auth/crypto';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it } from 'vite-plus/test';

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
  input: { id: string; email: string; name: string; role: 'user' | 'admin'; verified?: boolean },
): Promise<void> {
  const now = Math.floor(Date.now() / 1000);
  await client.execute({
    sql: `INSERT INTO user (id, name, email, email_verified, role, banned, created_at, updated_at)
          VALUES (?, ?, ?, ?, ?, 0, ?, ?)`,
    args: [input.id, input.name, input.email, input.verified ? 1 : 0, input.role, now, now],
  });
}

describe('admin bootstrap', () => {
  const clients: Client[] = [];

  afterEach(() => {
    while (clients.length > 0) {
      clients.pop()?.close();
    }
  });

  it('creates the first verified admin with a Better Auth password account', async () => {
    const { bootstrapFirstAdmin } = await import('../../src/server/auth/admin-bootstrap');
    const client = await createMigratedClient();
    clients.push(client);

    const result = await bootstrapFirstAdmin(client, {
      email: 'officer@example.test',
      password: 'bootstrap-pass-1',
      name: 'First Officer',
    });

    expect(result).toMatchObject({
      created: true,
      email: 'officer@example.test',
      role: 'admin',
    });
    expect(result).not.toHaveProperty('password');

    const users = await client.execute('SELECT id, email, name, email_verified, role FROM user');
    expect(users.rows).toHaveLength(1);
    expect(users.rows[0]).toMatchObject({
      email: 'officer@example.test',
      name: 'First Officer',
      email_verified: 1,
      role: 'admin',
    });

    const accounts = await client.execute(
      'SELECT user_id, account_id, provider_id, password FROM account',
    );
    expect(accounts.rows).toHaveLength(1);
    expect(accounts.rows[0]?.provider_id).toBe('credential');
    expect(accounts.rows[0]?.account_id).toBe(users.rows[0]?.id);
    expect(accounts.rows[0]?.user_id).toBe(users.rows[0]?.id);
    expect(String(accounts.rows[0]?.password)).not.toContain('bootstrap-pass-1');
    await expect(
      verifyPassword({
        hash: String(accounts.rows[0]?.password),
        password: 'bootstrap-pass-1',
      }),
    ).resolves.toBe(true);
  });

  it('refuses a second bootstrap after an admin already exists', async () => {
    const { bootstrapFirstAdmin } = await import('../../src/server/auth/admin-bootstrap');
    const client = await createMigratedClient();
    clients.push(client);

    await bootstrapFirstAdmin(client, {
      email: 'officer@example.test',
      password: 'bootstrap-pass-1',
      name: 'First Officer',
    });

    await expect(
      bootstrapFirstAdmin(client, {
        email: 'second@example.test',
        password: 'bootstrap-pass-2',
        name: 'Second Officer',
      }),
    ).rejects.toThrow(/already exists|one-time|admin already/i);

    const users = await client.execute('SELECT email, role FROM user ORDER BY email');
    expect(users.rows).toEqual([{ email: 'officer@example.test', role: 'admin' }]);
  });

  it('promotes an existing signed-up user when no admin exists', async () => {
    const { bootstrapFirstAdmin } = await import('../../src/server/auth/admin-bootstrap');
    const client = await createMigratedClient();
    clients.push(client);

    await insertUser(client, {
      id: 'user-existing',
      email: 'member@example.test',
      name: 'Existing Member',
      role: 'user',
    });
    const existingHash = await hashPassword('old-password-1');
    const now = Math.floor(Date.now() / 1000);
    await client.execute({
      sql: `INSERT INTO account (id, user_id, account_id, provider_id, password, created_at, updated_at)
            VALUES (?, ?, ?, 'credential', ?, ?, ?)`,
      args: ['acct-existing', 'user-existing', 'user-existing', existingHash, now, now],
    });

    const result = await bootstrapFirstAdmin(client, {
      email: 'member@example.test',
      password: 'bootstrap-pass-1',
      name: 'Existing Member',
    });

    expect(result).toMatchObject({
      created: false,
      promoted: true,
      email: 'member@example.test',
      role: 'admin',
    });

    const users = await client.execute('SELECT email, email_verified, role FROM user');
    expect(users.rows).toEqual([
      { email: 'member@example.test', email_verified: 1, role: 'admin' },
    ]);

    const accounts = await client.execute('SELECT password FROM account');
    expect(accounts.rows).toHaveLength(1);
    await expect(
      verifyPassword({
        hash: String(accounts.rows[0]?.password),
        password: 'bootstrap-pass-1',
      }),
    ).resolves.toBe(true);
  });

  it('rejects missing credentials, a short password, and an invalid email', async () => {
    const { bootstrapFirstAdmin, readBootstrapAdminInput } = await import(
      '../../src/server/auth/admin-bootstrap'
    );
    const client = await createMigratedClient();
    clients.push(client);

    expect(() => readBootstrapAdminInput({})).toThrow(/BOOTSTRAP_ADMIN_EMAIL|email/i);
    expect(() =>
      readBootstrapAdminInput({
        BOOTSTRAP_ADMIN_EMAIL: 'officer@example.test',
      }),
    ).toThrow(/BOOTSTRAP_ADMIN_PASSWORD|password/i);
    expect(() =>
      readBootstrapAdminInput({
        BOOTSTRAP_ADMIN_EMAIL: 'not-an-email',
        BOOTSTRAP_ADMIN_PASSWORD: 'bootstrap-pass-1',
      }),
    ).toThrow(/email/i);
    expect(() =>
      readBootstrapAdminInput({
        BOOTSTRAP_ADMIN_EMAIL: 'officer@example.test',
        BOOTSTRAP_ADMIN_PASSWORD: 'short',
      }),
    ).toThrow(/8|password/i);

    await expect(
      bootstrapFirstAdmin(client, {
        email: 'officer@example.test',
        password: 'short',
        name: 'First Officer',
      }),
    ).rejects.toThrow(/8|password/i);
    await expect(
      bootstrapFirstAdmin(client, {
        email: 'not-an-email',
        password: 'bootstrap-pass-1',
        name: 'First Officer',
      }),
    ).rejects.toThrow(/email/i);
    await expect(
      bootstrapFirstAdmin(client, {
        email: 'officer@example.test',
        password: 'x'.repeat(129),
        name: 'First Officer',
      }),
    ).rejects.toThrow(/128|password/i);

    const users = await client.execute('SELECT id FROM user');
    expect(users.rows).toHaveLength(0);
  });

  it('defaults the admin name and parses local env files', async () => {
    const { bootstrapFirstAdmin, parseDevVars, findLocalStartD1Path } = await import(
      '../../src/server/auth/admin-bootstrap'
    );
    const { keepPublicSignupAsUser } = await import('../../src/server/auth/better-auth');
    const client = await createMigratedClient();
    clients.push(client);

    const result = await bootstrapFirstAdmin(client, {
      email: '  Officer@Example.Test  ',
      password: 'bootstrap-pass-1',
    });
    expect(result).toMatchObject({
      created: true,
      email: 'officer@example.test',
      role: 'admin',
    });
    const users = await client.execute('SELECT name FROM user');
    expect(users.rows[0]?.name).toBe('Admin');

    expect(
      parseDevVars('# comment\n\nBOOTSTRAP_ADMIN_EMAIL=officer@example.test\nnot a pair\n=missing\n'),
    ).toEqual({ BOOTSTRAP_ADMIN_EMAIL: 'officer@example.test' });

    const root = mkdtempSync(join(tmpdir(), 'khhub-d1-'));
    expect(() => findLocalStartD1Path(root)).toThrow(/db:migrate/);
    const d1Dir = join(root, '.wrangler/state/v3/d1/miniflare-D1DatabaseObject');
    mkdirSync(d1Dir, { recursive: true });
    writeFileSync(join(d1Dir, 'metadata.sqlite'), '');
    writeFileSync(join(d1Dir, 'local.sqlite'), '');
    expect(findLocalStartD1Path(root)).toMatch(/\.sqlite$/);
    expect(findLocalStartD1Path(root).startsWith(d1Dir)).toBe(true);
    rmSync(root, { recursive: true, force: true });

    await expect(keepPublicSignupAsUser({ email: 'a@example.test', role: 'admin' }, null)).resolves.toEqual({
      data: { email: 'a@example.test', role: 'user' },
    });
    await expect(
      keepPublicSignupAsUser({ email: 'a@example.test' }, { path: '/admin/create-user' }),
    ).resolves.toBeUndefined();
  });

  it('keeps public signup from creating an admin and documents the local bootstrap', () => {
    const betterAuth = readRepoFile('src/server/auth/better-auth.ts');
    const packageJson = readRepoFile('package.json');
    const example = readRepoFile('.dev.vars.example');
    const readme = readRepoFile('README.md');
    const docs = readRepoFile('docs/docs.md');
    const authDocs = readRepoFile('docs/architecture/auth.md');
    const signUp = readRepoFile('docs/features/auth/sign-up.md');

    expect(betterAuth).toMatch(/admin\(\)/);
    expect(betterAuth).toMatch(/keepPublicSignupAsUser/);
    expect(betterAuth).toMatch(/role:\s*['"]user['"]/);
    expect(packageJson).toMatch(/"bootstrap:admin"/);
    expect(existsSync(join(repoRoot, 'scripts/bootstrap-admin.ts'))).toBe(true);
    expect(example).toMatch(/BOOTSTRAP_ADMIN_EMAIL=/);
    expect(example).toMatch(/BOOTSTRAP_ADMIN_PASSWORD=/);
    expect(example).not.toMatch(/BOOTSTRAP_ADMIN_PASSWORD=.+/);
    expect(readme).toMatch(/bootstrap:admin/);
    expect(docs).toMatch(/bootstrap/i);
    expect(authDocs).toMatch(/bootstrap/i);
    expect(signUp).not.toMatch(/No first-admin bootstrap/);
    expect(readRepoFile('docs/docs.md')).not.toMatch(/KH-18/);
    expect(readRepoFile('docs/features/auth/admin-bootstrap.md')).not.toMatch(/KH-18/);
  });

  it('does not commit bootstrap secrets or undo Worker secret handling', () => {
    const gitignore = readRepoFile('.gitignore');
    const wrangler = readRepoFile('wrangler.jsonc');
    const example = readRepoFile('.dev.vars.example');
    const authSecret = readRepoFile('src/server/auth/auth-secret.ts');
    const connectionSecret = readRepoFile('src/server/tenants/infrastructure/connection-secret.ts');

    expect(gitignore).toMatch(/^\.dev\.vars$/m);
    expect(wrangler).toMatch(/"AUTH_SECRET"/);
    expect(wrangler).not.toMatch(/BOOTSTRAP_ADMIN_PASSWORD/);
    expect(example).toMatch(/AUTH_SECRET=/);
    expect(authSecret).toMatch(/requireStrongAuthSecret/);
    expect(connectionSecret).toMatch(/enc:v1:/);
  });
});
