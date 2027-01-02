import { createClient, type Client } from '@libsql/client';
import { hashPassword } from 'better-auth/crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it, vi } from 'vite-plus/test';
import { createAuth } from '../../../src/server/auth/better-auth';
import { EmailTemplates } from '../../../src/server/email/application/templates';
import { createInvitation } from '../../../src/server/invitations/invitations';
import { DeleteUserUseCase } from '../../../src/server/users/application/use-cases/delete-user.use-case';
import type { EmailService } from '../../../src/server/email/domain/types';
import { createD1FromLibsql } from '../../auth/d1-from-libsql';

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '../../..');
const AUTH_SECRET = 'mail-language-test-secret-at-least-32-chars';
const BASE_URL = 'http://localhost:3000';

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

function createEmailSpy(): EmailService & { sendEmail: ReturnType<typeof vi.fn> } {
  return {
    sendEmail: vi.fn(async () => undefined),
    sendSimpleEmail: vi.fn(async () => undefined),
  };
}

async function insertUser(
  client: Client,
  input: {
    id: string;
    email: string;
    name: string;
    role?: 'user' | 'admin';
    language?: string | null;
    password?: string;
    verified?: boolean;
  }
): Promise<void> {
  const now = Math.floor(Date.now() / 1000);
  await client.execute({
    sql: `INSERT INTO user (id, name, email, email_verified, role, banned, language, created_at, updated_at)
          VALUES (?, ?, ?, ?, ?, 0, ?, ?, ?)`,
    args: [
      input.id,
      input.name,
      input.email,
      input.verified === false ? 0 : 1,
      input.role ?? 'user',
      input.language ?? null,
      now,
      now,
    ],
  });

  if (input.password) {
    const passwordHash = await hashPassword(input.password);
    await client.execute({
      sql: `INSERT INTO account (id, user_id, account_id, provider_id, password, created_at, updated_at)
            VALUES (?, ?, ?, 'credential', ?, ?, ?)`,
      args: [crypto.randomUUID(), input.id, input.id, passwordHash, now, now],
    });
  }
}

describe('recipient mail language', () => {
  const clients: Client[] = [];

  afterEach(() => {
    while (clients.length > 0) {
      clients.pop()?.close();
    }
  });

  async function setup() {
    const client = createClient({ url: ':memory:' });
    clients.push(client);
    await applyMigrations(client);
    return client;
  }

  it('adds a nullable user language column', async () => {
    const client = await setup();
    const columns = await client.execute('PRAGMA table_info(user)');
    expect(columns.rows.some((row) => row.name === 'language')).toBe(true);
  });

  it('sends invitation mail in the recipient saved language, or Spanish when none is saved or no user exists', async () => {
    const client = await setup();
    const tenants = await client.execute(`SELECT id FROM tenants WHERE slug = 'acme'`);
    const tenantId = String(tenants.rows[0]?.id);
    await insertUser(client, {
      id: 'admin-1',
      email: 'admin@example.test',
      name: 'Admin',
      role: 'admin',
    });
    await insertUser(client, {
      id: 'user-en',
      email: 'english@example.test',
      name: 'English User',
      language: 'en',
    });
    await insertUser(client, {
      id: 'user-ca',
      email: 'catalan@example.test',
      name: 'Catalan User',
      language: 'ca',
    });
    await insertUser(client, {
      id: 'user-none',
      email: 'nolang@example.test',
      name: 'No Language',
      language: null,
    });
    await insertUser(client, {
      id: 'user-unknown',
      email: 'unknown@example.test',
      name: 'Unknown Language',
      language: 'fr',
    });

    const englishMail = createEmailSpy();
    await createInvitation(client, englishMail, {
      actor: { id: 'admin-1', role: 'admin', banned: false },
      email: 'english@example.test',
      tenantId,
      webAppUrl: BASE_URL,
    });
    expect(englishMail.sendEmail.mock.calls[0]?.[0]?.subject).toBe('You are invited to KH Hub');
    expect(String(englishMail.sendEmail.mock.calls[0]?.[0]?.html)).toContain(
      'You are invited to KH Hub'
    );

    const catalanMail = createEmailSpy();
    await createInvitation(client, catalanMail, {
      actor: { id: 'admin-1', role: 'admin', banned: false },
      email: 'catalan@example.test',
      tenantId,
      webAppUrl: BASE_URL,
    });
    expect(catalanMail.sendEmail.mock.calls[0]?.[0]?.subject).toBe("T'han convidat a KH Hub");

    const missingMail = createEmailSpy();
    await createInvitation(client, missingMail, {
      actor: { id: 'admin-1', role: 'admin', banned: false },
      email: 'nolang@example.test',
      tenantId,
      webAppUrl: BASE_URL,
    });
    expect(missingMail.sendEmail.mock.calls[0]?.[0]?.subject).toBe('Te han invitado a KH Hub');

    const unknownMail = createEmailSpy();
    await createInvitation(client, unknownMail, {
      actor: { id: 'admin-1', role: 'admin', banned: false },
      email: 'unknown@example.test',
      tenantId,
      webAppUrl: BASE_URL,
    });
    expect(unknownMail.sendEmail.mock.calls[0]?.[0]?.subject).toBe('Te han invitado a KH Hub');

    const strangerMail = createEmailSpy();
    await createInvitation(client, strangerMail, {
      actor: { id: 'admin-1', role: 'admin', banned: false },
      email: 'nobody@example.test',
      tenantId,
      webAppUrl: BASE_URL,
    });
    expect(strangerMail.sendEmail.mock.calls[0]?.[0]?.subject).toBe('Te han invitado a KH Hub');
    expect(String(strangerMail.sendEmail.mock.calls[0]?.[0]?.html)).toContain(
      'Te han invitado a KH Hub'
    );
  });

  it('sends password-reset and verification mail in the recipient saved language', async () => {
    const client = await setup();
    await insertUser(client, {
      id: 'user-en',
      email: 'english@example.test',
      name: `Reset <Admin>`,
      language: 'en',
      password: 'password1',
    });
    await insertUser(client, {
      id: 'user-es',
      email: 'spanish@example.test',
      name: 'Spanish User',
      language: null,
      password: 'password1',
    });
    await insertUser(client, {
      id: 'user-verify',
      email: 'verify@example.test',
      name: 'Verify User',
      language: 'en',
      verified: false,
    });

    const emailService = createEmailSpy();
    const auth = createAuth(createD1FromLibsql(client), {
      baseURL: BASE_URL,
      secret: AUTH_SECRET,
      emailService,
      webAppUrl: BASE_URL,
      environment: 'development',
      basePath: '/api/auth',
    });

    const resetEn = await auth.handler(
      new Request(`${BASE_URL}/api/auth/request-password-reset`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', origin: BASE_URL },
        body: JSON.stringify({
          email: 'english@example.test',
          redirectTo: `${BASE_URL}/auth/reset-password`,
        }),
      })
    );
    expect(resetEn.status).toBe(200);
    const resetCall = emailService.sendEmail.mock.calls.find((call) =>
      String(call[0]?.subject).includes('Reset your password')
    );
    expect(resetCall?.[0]?.subject).toBe('Reset your password - KH Hub');
    expect(String(resetCall?.[0]?.html)).toContain('Reset your password');
    expect(String(resetCall?.[0]?.html)).toContain('Reset &lt;Admin&gt;');
    expect(String(resetCall?.[0]?.html)).not.toContain('Reset <Admin>');

    emailService.sendEmail.mockClear();
    const resetEs = await auth.handler(
      new Request(`${BASE_URL}/api/auth/request-password-reset`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', origin: BASE_URL },
        body: JSON.stringify({
          email: 'spanish@example.test',
          redirectTo: `${BASE_URL}/auth/reset-password`,
        }),
      })
    );
    expect(resetEs.status).toBe(200);
    expect(emailService.sendEmail.mock.calls[0]?.[0]?.subject).toBe(
      'Restablece tu contraseña - KH Hub'
    );

    emailService.sendEmail.mockClear();
    const verify = await auth.handler(
      new Request(`${BASE_URL}/api/auth/send-verification-email`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', origin: BASE_URL },
        body: JSON.stringify({ email: 'verify@example.test' }),
      })
    );
    expect(verify.status).toBe(200);
    expect(emailService.sendEmail.mock.calls[0]?.[0]?.subject).toBe('Verify your email - KH Hub');
    expect(String(emailService.sendEmail.mock.calls[0]?.[0]?.html)).toContain('Verify your email');
  });

  it('sends account-deleted mail in the deleted user saved language', async () => {
    const emailService = createEmailSpy();
    const repo = {
      delete: vi.fn(async () => ({
        id: 'user-ca',
        name: `Ada <script>`,
        email: 'ada@example.test',
        language: 'ca',
      })),
    };
    const cache = {
      invalidateUser: vi.fn(async () => undefined),
      delete: vi.fn(async () => undefined),
    };

    await new DeleteUserUseCase(repo as never, cache as never, emailService).execute('user-ca');

    expect(emailService.sendEmail).toHaveBeenCalledTimes(1);
    expect(emailService.sendEmail.mock.calls[0]?.[0]?.subject).toBe(
      "El teu compte de KH Hub s'ha eliminat"
    );
    expect(String(emailService.sendEmail.mock.calls[0]?.[0]?.html)).toContain(
      'El teu compte s&#x27;ha eliminat'
    );
    expect(String(emailService.sendEmail.mock.calls[0]?.[0]?.html)).toContain('Ada &lt;script&gt;');
    expect(String(emailService.sendEmail.mock.calls[0]?.[0]?.html)).not.toContain('Ada <script>');
  });

  it('keeps the current senders on the shared templates', () => {
    expect(readRepoFile('src/server/auth/better-auth.ts')).toMatch(/EmailTemplates\.passwordReset/);
    expect(readRepoFile('src/server/auth/better-auth.ts')).toMatch(
      /EmailTemplates\.emailVerification/
    );
    expect(readRepoFile('src/server/invitations/invitations.ts')).toMatch(
      /EmailTemplates\.invitation/
    );
    expect(readRepoFile('src/server/users/application/use-cases/delete-user.use-case.ts')).toMatch(
      /EmailTemplates\.accountDeleted/
    );
    expect(readRepoFile('src/server/email/application/templates.ts')).not.toMatch(
      /from ['"].*shared\/infrastructure\/i18n/
    );
  });

  it('lets a signed-in user persist language and rejects anonymous updates', async () => {
    const client = await setup();
    await insertUser(client, {
      id: 'user-1',
      email: 'ada@example.test',
      name: 'Ada',
      language: 'es',
      password: 'password1',
    });
    const auth = createAuth(createD1FromLibsql(client), {
      baseURL: BASE_URL,
      secret: AUTH_SECRET,
      emailService: createEmailSpy(),
      webAppUrl: BASE_URL,
      environment: 'development',
      basePath: '/api/auth',
    });

    const anonymous = await auth.handler(
      new Request(`${BASE_URL}/api/auth/update-user`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', origin: BASE_URL },
        body: JSON.stringify({ language: 'en' }),
      })
    );
    expect(anonymous.status).toBeGreaterThanOrEqual(400);

    const signIn = await auth.handler(
      new Request(`${BASE_URL}/api/auth/sign-in/email`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', origin: BASE_URL },
        body: JSON.stringify({ email: 'ada@example.test', password: 'password1' }),
      })
    );
    expect(signIn.status).toBe(200);
    const cookies =
      typeof signIn.headers.getSetCookie === 'function' ? signIn.headers.getSetCookie() : [];
    const cookie = cookies.map((value) => value.split(';', 1)[0]).join('; ');

    const updated = await auth.handler(
      new Request(`${BASE_URL}/api/auth/update-user`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', origin: BASE_URL, cookie },
        body: JSON.stringify({ language: 'ca' }),
      })
    );
    expect(updated.status).toBe(200);
    const stored = await client.execute(`SELECT language FROM user WHERE id = 'user-1'`);
    expect(stored.rows[0]?.language).toBe('ca');
  });
});
