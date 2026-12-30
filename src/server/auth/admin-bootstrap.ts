import { hashPassword } from 'better-auth/crypto';
import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const MIN_PASSWORD_LENGTH = 8;
const MAX_PASSWORD_LENGTH = 128;
function isValidEmail(value: string): boolean {
  const at = value.indexOf('@');
  if (at <= 0 || value.indexOf('@', at + 1) !== -1) {
    return false;
  }
  for (const char of value) {
    if (char.trim() === '') {
      return false;
    }
  }
  const domain = value.slice(at + 1);
  const dot = domain.lastIndexOf('.');
  return dot > 0 && dot < domain.length - 1;
}

function sqlText(value: unknown, fallback = ''): string {
  if (typeof value === 'string') {
    return value;
  }
  if (typeof value === 'number' && Number.isFinite(value)) {
    return String(value);
  }
  if (typeof value === 'bigint' || typeof value === 'boolean') {
    return String(value);
  }
  return fallback;
}

export interface BootstrapSqlClient {
  execute: (
    statement: string | { sql: string; args?: unknown[] },
  ) => Promise<{ rows: Array<Record<string, unknown>> }>;
}

export interface BootstrapAdminInput {
  email: string;
  password: string;
  name?: string;
}

export interface BootstrapAdminResult {
  created: boolean;
  promoted: boolean;
  email: string;
  role: 'admin';
  userId: string;
}

export function readBootstrapAdminInput(
  env: Record<string, string | undefined>,
): Required<BootstrapAdminInput> {
  const email = env.BOOTSTRAP_ADMIN_EMAIL?.trim().toLowerCase() ?? '';
  const password = env.BOOTSTRAP_ADMIN_PASSWORD ?? '';
  const name = env.BOOTSTRAP_ADMIN_NAME?.trim() || 'Admin';

  if (!email) {
    throw new Error('BOOTSTRAP_ADMIN_EMAIL is required');
  }
  if (!isValidEmail(email)) {
    throw new Error('BOOTSTRAP_ADMIN_EMAIL must be a valid email');
  }
  if (!password) {
    throw new Error('BOOTSTRAP_ADMIN_PASSWORD is required');
  }
  assertPassword(password);

  return { email, password, name };
}

export function parseDevVars(contents: string): Record<string, string> {
  const values: Record<string, string> = {};
  for (const rawLine of contents.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) {
      continue;
    }
    const separator = line.indexOf('=');
    if (separator <= 0) {
      continue;
    }
    values[line.slice(0, separator).trim()] = line.slice(separator + 1);
  }
  return values;
}

export function findLocalStartD1Path(repoRoot: string): string {
  const d1Dir = join(repoRoot, '.wrangler/state/v3/d1/miniflare-D1DatabaseObject');
  if (existsSync(d1Dir)) {
    const dbFile = readdirSync(d1Dir).find((file) => file.endsWith('.sqlite'));
    if (dbFile) {
      return join(d1Dir, dbFile);
    }
  }
  throw new Error(
    'Local D1 database not found. Run npm run db:migrate before npm run bootstrap:admin',
  );
}

export async function bootstrapFirstAdmin(
  client: BootstrapSqlClient,
  input: BootstrapAdminInput,
): Promise<BootstrapAdminResult> {
  const email = input.email.trim().toLowerCase();
  const name = input.name?.trim() || 'Admin';
  const password = input.password;

  if (!isValidEmail(email)) {
    throw new Error('BOOTSTRAP_ADMIN_EMAIL must be a valid email');
  }
  assertPassword(password);

  const existingAdmin = await client.execute(
    "SELECT id FROM user WHERE role = 'admin' LIMIT 1",
  );
  if (existingAdmin.rows.length > 0) {
    throw new Error('An admin already exists. First-admin bootstrap is one-time');
  }

  const existingUser = await client.execute({
    sql: 'SELECT id, email FROM user WHERE email = ? LIMIT 1',
    args: [email],
  });

  const now = Math.floor(Date.now() / 1000);
  const passwordHash = await hashPassword(password);

  if (existingUser.rows[0]?.id) {
    const userId = sqlText(existingUser.rows[0].id);
    await client.execute({
      sql: `UPDATE user
            SET role = 'admin', email_verified = 1, name = ?, updated_at = ?
            WHERE id = ?`,
      args: [name, now, userId],
    });
    await upsertCredentialAccount(client, userId, passwordHash, now);
    return {
      created: false,
      promoted: true,
      email,
      role: 'admin',
      userId,
    };
  }

  const userId = crypto.randomUUID();
  await client.execute({
    sql: `INSERT INTO user (id, name, email, email_verified, role, banned, created_at, updated_at)
          VALUES (?, ?, ?, 1, 'admin', 0, ?, ?)`,
    args: [userId, name, email, now, now],
  });
  await upsertCredentialAccount(client, userId, passwordHash, now);

  return {
    created: true,
    promoted: false,
    email,
    role: 'admin',
    userId,
  };
}

async function upsertCredentialAccount(
  client: BootstrapSqlClient,
  userId: string,
  passwordHash: string,
  now: number,
): Promise<void> {
  const existing = await client.execute({
    sql: `SELECT id FROM account WHERE user_id = ? AND provider_id = 'credential' LIMIT 1`,
    args: [userId],
  });

  if (existing.rows[0]?.id) {
    await client.execute({
      sql: `UPDATE account SET password = ?, account_id = ?, updated_at = ? WHERE id = ?`,
      args: [passwordHash, userId, now, sqlText(existing.rows[0].id)],
    });
    return;
  }

  await client.execute({
    sql: `INSERT INTO account (id, user_id, account_id, provider_id, password, created_at, updated_at)
          VALUES (?, ?, ?, 'credential', ?, ?, ?)`,
    args: [crypto.randomUUID(), userId, userId, passwordHash, now, now],
  });
}

function assertPassword(password: string): void {
  if (password.length < MIN_PASSWORD_LENGTH || password.length > MAX_PASSWORD_LENGTH) {
    throw new Error('BOOTSTRAP_ADMIN_PASSWORD must be 8 to 128 characters');
  }
}
