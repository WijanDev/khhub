import { createClient, type Client } from '@libsql/client';
import { hashPassword, verifyPassword } from 'better-auth/crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it, vi } from 'vite-plus/test';
import type { EmailService } from '../../src/server/email/domain/types';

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

function createEmailSpy(): EmailService & { sendEmail: ReturnType<typeof vi.fn> } {
  return {
    sendEmail: vi.fn(async () => undefined),
  };
}

async function insertUser(
  client: Client,
  input: {
    id: string;
    email: string;
    name: string;
    role: 'user' | 'admin';
    verified?: boolean;
    banned?: boolean;
    password?: string;
  },
): Promise<void> {
  const now = Math.floor(Date.now() / 1000);
  await client.execute({
    sql: `INSERT INTO user (id, name, email, email_verified, role, banned, created_at, updated_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    args: [
      input.id,
      input.name,
      input.email,
      input.verified ? 1 : 0,
      input.role,
      input.banned ? 1 : 0,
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

async function insertMembership(
  client: Client,
  input: { userId: string; tenantId: string; role: string },
): Promise<void> {
  await client.execute({
    sql: `INSERT INTO user_tenants (id, user_id, tenant_id, role) VALUES (?, ?, ?, ?)`,
    args: [crypto.randomUUID(), input.userId, input.tenantId, input.role],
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

function tokenFromEmail(email: EmailService & { sendEmail: ReturnType<typeof vi.fn> }): string {
  const html = String(email.sendEmail.mock.calls[0]?.[0]?.html ?? '');
  const match = html.match(/token=([A-Za-z0-9_-]+)/);
  if (!match?.[1]) {
    throw new Error('Invitation email did not include a token');
  }
  return match[1];
}

describe('invite-only onboarding', () => {
  const clients: Client[] = [];

  afterEach(() => {
    while (clients.length > 0) {
      clients.pop()?.close();
    }
  });

  it('disables Better Auth public email signup', () => {
    const source = readRepoFile('src/server/auth/better-auth.ts');
    expect(source).toMatch(/disableSignUp:\s*true/);
  });

  it('lets a new invited person accept without retyping the invited email', () => {
    const source = readRepoFile('src/features/auth/presentation/pages/invite.tsx');
    expect(source).toMatch(/SignUpSchema\.omit\(\{\s*email:\s*true\s*\}\)/);
    expect(source).not.toMatch(/name="email"/);
  });

  it('lets a global admin invite anyone to a congregation as member or coordinator', async () => {
    const { createInvitation } = await import('../../src/server/invitations/invitations');
    const client = await createMigratedClient();
    clients.push(client);
    const tenants = await tenantIds(client);
    const email = createEmailSpy();

    await insertUser(client, {
      id: 'admin-1',
      email: 'admin@example.test',
      name: 'Global Admin',
      role: 'admin',
      verified: true,
    });

    const memberInvite = await createInvitation(client, email, {
      actor: { id: 'admin-1', role: 'admin', banned: false },
      email: 'publisher@example.test',
      tenantId: tenants.acme,
      membershipRole: 'member',
      webAppUrl: 'http://localhost:3000',
    });

    expect(memberInvite.email).toBe('publisher@example.test');
    expect(memberInvite.membershipRole).toBe('member');
    expect(memberInvite).not.toHaveProperty('token');
    expect(email.sendEmail).toHaveBeenCalledTimes(1);

    const stored = await client.execute('SELECT email, token_hash, membership_role, status FROM invitations');
    expect(stored.rows).toHaveLength(1);
    expect(stored.rows[0]?.token_hash).toBeTruthy();
    expect(String(stored.rows[0]?.token_hash)).not.toBe(tokenFromEmail(email));

    const coordinatorInvite = await createInvitation(client, email, {
      actor: { id: 'admin-1', role: 'admin', banned: false },
      email: 'elder@example.test',
      tenantId: tenants.stark,
      membershipRole: 'coordinator',
      webAppUrl: 'http://localhost:3000',
    });
    expect(coordinatorInvite.membershipRole).toBe('coordinator');
  });

  it('rejects a global admin inviting their own email as coordinator', async () => {
    const { createInvitation } = await import('../../src/server/invitations/invitations');
    const client = await createMigratedClient();
    clients.push(client);
    const tenants = await tenantIds(client);
    const email = createEmailSpy();

    await insertUser(client, {
      id: 'admin-1',
      email: 'admin@example.test',
      name: 'Global Admin',
      role: 'admin',
      verified: true,
    });

    await expect(
      createInvitation(client, email, {
        actor: { id: 'admin-1', role: 'admin', banned: false },
        email: 'admin@example.test',
        tenantId: tenants.acme,
        membershipRole: 'coordinator',
        webAppUrl: 'http://localhost:3000',
      }),
    ).rejects.toThrow(/appoint themselves/);
  });

  it('does not report invitation success when the invitation email fails to send', async () => {
    const { createInvitation } = await import('../../src/server/invitations/invitations');
    const client = await createMigratedClient();
    clients.push(client);
    const tenants = await tenantIds(client);
    const email = createEmailSpy();
    email.sendEmail.mockResolvedValue({ status: 'failed', error: 'mailbox unavailable' });

    await insertUser(client, {
      id: 'admin-1',
      email: 'admin@example.test',
      name: 'Global Admin',
      role: 'admin',
      verified: true,
    });

    await expect(
      createInvitation(client, email, {
        actor: { id: 'admin-1', role: 'admin', banned: false },
        email: 'unsent@example.test',
        tenantId: tenants.acme,
        membershipRole: 'member',
        webAppUrl: 'http://localhost:3000',
      }),
    ).rejects.toThrow(/Invitation email was not sent/);

    const stored = await client.execute(
      "SELECT status FROM invitations WHERE email = 'unsent@example.test'",
    );
    expect(stored.rows).toHaveLength(1);
    expect(stored.rows[0]?.status).toBe('revoked');
  });

  it('lets a coordinator invite a publisher, including an elder invited as publisher, to their congregation', async () => {
    const { createInvitation } = await import('../../src/server/invitations/invitations');
    const client = await createMigratedClient();
    clients.push(client);
    const tenants = await tenantIds(client);
    const email = createEmailSpy();

    await insertUser(client, {
      id: 'coord-1',
      email: 'coord@example.test',
      name: 'Congregation Coordinator',
      role: 'user',
      verified: true,
    });
    await insertMembership(client, {
      userId: 'coord-1',
      tenantId: tenants.acme,
      role: 'coordinator',
    });

    const invite = await createInvitation(client, email, {
      actor: { id: 'coord-1', role: 'user', banned: false },
      email: 'elder-as-publisher@example.test',
      tenantId: tenants.acme,
      membershipRole: 'member',
      webAppUrl: 'http://localhost:3000',
    });

    expect(invite.membershipRole).toBe('member');
    expect(invite.tenantId).toBe(tenants.acme);
  });

  it('rejects a coordinator invite to another congregation or as coordinator', async () => {
    const { createInvitation } = await import('../../src/server/invitations/invitations');
    const client = await createMigratedClient();
    clients.push(client);
    const tenants = await tenantIds(client);
    const email = createEmailSpy();

    await insertUser(client, {
      id: 'coord-1',
      email: 'coord@example.test',
      name: 'Congregation Coordinator',
      role: 'user',
      verified: true,
    });
    await insertMembership(client, {
      userId: 'coord-1',
      tenantId: tenants.acme,
      role: 'coordinator',
    });

    await expect(
      createInvitation(client, email, {
        actor: { id: 'coord-1', role: 'user', banned: false },
        email: 'other@example.test',
        tenantId: tenants.stark,
        membershipRole: 'member',
        webAppUrl: 'http://localhost:3000',
      }),
    ).rejects.toThrow(/Forbidden/);

    await expect(
      createInvitation(client, email, {
        actor: { id: 'coord-1', role: 'user', banned: false },
        email: 'other-coord@example.test',
        tenantId: tenants.acme,
        membershipRole: 'coordinator',
        webAppUrl: 'http://localhost:3000',
      }),
    ).rejects.toThrow(/Forbidden/);
  });

  it('rejects invitation creation from a publisher, banned user, or missing actor', async () => {
    const { createInvitation } = await import('../../src/server/invitations/invitations');
    const client = await createMigratedClient();
    clients.push(client);
    const tenants = await tenantIds(client);
    const email = createEmailSpy();

    await insertUser(client, {
      id: 'member-1',
      email: 'member@example.test',
      name: 'Publisher',
      role: 'user',
      verified: true,
    });
    await insertMembership(client, {
      userId: 'member-1',
      tenantId: tenants.acme,
      role: 'member',
    });
    await insertUser(client, {
      id: 'banned-admin',
      email: 'banned@example.test',
      name: 'Banned Admin',
      role: 'admin',
      verified: true,
      banned: true,
    });

    await expect(
      createInvitation(client, email, {
        actor: { id: 'member-1', role: 'user', banned: false },
        email: 'new@example.test',
        tenantId: tenants.acme,
        membershipRole: 'member',
        webAppUrl: 'http://localhost:3000',
      }),
    ).rejects.toThrow(/Forbidden/);

    await expect(
      createInvitation(client, email, {
        actor: { id: 'banned-admin', role: 'admin', banned: true },
        email: 'new@example.test',
        tenantId: tenants.acme,
        membershipRole: 'member',
        webAppUrl: 'http://localhost:3000',
      }),
    ).rejects.toThrow(/Forbidden: banned/);

    await expect(
      createInvitation(client, email, {
        actor: null,
        email: 'new@example.test',
        tenantId: tenants.acme,
        membershipRole: 'member',
        webAppUrl: 'http://localhost:3000',
      }),
    ).rejects.toThrow(/Unauthorized/);
  });

  it('accepts a valid invitation, creates a verified user, and attaches one congregation membership', async () => {
    const { createInvitation, acceptInvitation } = await import(
      '../../src/server/invitations/invitations'
    );
    const client = await createMigratedClient();
    clients.push(client);
    const tenants = await tenantIds(client);
    const email = createEmailSpy();

    await insertUser(client, {
      id: 'admin-1',
      email: 'admin@example.test',
      name: 'Global Admin',
      role: 'admin',
      verified: true,
    });

    await createInvitation(client, email, {
      actor: { id: 'admin-1', role: 'admin', banned: false },
      email: 'invitee@example.test',
      tenantId: tenants.acme,
      membershipRole: 'member',
      webAppUrl: 'http://localhost:3000',
    });

    const accepted = await acceptInvitation(client, {
      token: tokenFromEmail(email),
      name: 'Invited Publisher',
      password: 'invite-pass-1',
    });

    expect(accepted.email).toBe('invitee@example.test');
    expect(accepted.role).toBe('user');
    expect(accepted.membershipRole).toBe('member');
    expect(accepted.tenantId).toBe(tenants.acme);

    const users = await client.execute(
      "SELECT email, email_verified, role FROM user WHERE email = 'invitee@example.test'",
    );
    expect(users.rows[0]).toMatchObject({
      email: 'invitee@example.test',
      email_verified: 1,
      role: 'user',
    });

    const memberships = await client.execute(
      `SELECT tenant_id, role FROM user_tenants WHERE user_id = '${accepted.userId}'`,
    );
    expect(memberships.rows).toHaveLength(1);
    expect(memberships.rows[0]).toMatchObject({
      tenant_id: tenants.acme,
      role: 'member',
    });

    const accounts = await client.execute(
      `SELECT password FROM account WHERE user_id = '${accepted.userId}' AND provider_id = 'credential'`,
    );
    expect(accounts.rows).toHaveLength(1);
    await expect(
      verifyPassword({
        hash: String(accounts.rows[0]?.password),
        password: 'invite-pass-1',
      }),
    ).resolves.toBe(true);
  });

  it('attaches membership for an existing account with the invited email and no congregation', async () => {
    const { createInvitation, acceptInvitation } = await import(
      '../../src/server/invitations/invitations'
    );
    const client = await createMigratedClient();
    clients.push(client);
    const tenants = await tenantIds(client);
    const email = createEmailSpy();

    await insertUser(client, {
      id: 'admin-1',
      email: 'admin@example.test',
      name: 'Global Admin',
      role: 'admin',
      verified: true,
    });
    await insertUser(client, {
      id: 'existing-1',
      email: 'existing@example.test',
      name: 'Existing User',
      role: 'user',
      verified: false,
      password: 'existing-pass-1',
    });

    await createInvitation(client, email, {
      actor: { id: 'admin-1', role: 'admin', banned: false },
      email: 'existing@example.test',
      tenantId: tenants.acme,
      membershipRole: 'coordinator',
      webAppUrl: 'http://localhost:3000',
    });

    const accepted = await acceptInvitation(client, {
      token: tokenFromEmail(email),
    });

    expect(accepted.userId).toBe('existing-1');
    expect(accepted.membershipRole).toBe('coordinator');

    const users = await client.execute("SELECT id FROM user WHERE email = 'existing@example.test'");
    expect(users.rows).toHaveLength(1);

    const verified = await client.execute(
      "SELECT email_verified FROM user WHERE id = 'existing-1'",
    );
    expect(verified.rows[0]?.email_verified).toBe(1);
  });

  it('rejects acceptance when the person already belongs to a congregation', async () => {
    const { createInvitation, acceptInvitation } = await import(
      '../../src/server/invitations/invitations'
    );
    const client = await createMigratedClient();
    clients.push(client);
    const tenants = await tenantIds(client);
    const email = createEmailSpy();

    await insertUser(client, {
      id: 'admin-1',
      email: 'admin@example.test',
      name: 'Global Admin',
      role: 'admin',
      verified: true,
    });
    await insertUser(client, {
      id: 'member-1',
      email: 'member@example.test',
      name: 'Already Member',
      role: 'user',
      verified: true,
    });
    await insertMembership(client, {
      userId: 'member-1',
      tenantId: tenants.acme,
      role: 'member',
    });

    await createInvitation(client, email, {
      actor: { id: 'admin-1', role: 'admin', banned: false },
      email: 'member@example.test',
      tenantId: tenants.stark,
      membershipRole: 'member',
      webAppUrl: 'http://localhost:3000',
    });

    await expect(
      acceptInvitation(client, { token: tokenFromEmail(email) }),
    ).rejects.toThrow(/already belongs to a congregation/);
  });

  it('rejects expired, unknown, or already accepted invitation tokens', async () => {
    const { createInvitation, acceptInvitation } = await import(
      '../../src/server/invitations/invitations'
    );
    const client = await createMigratedClient();
    clients.push(client);
    const tenants = await tenantIds(client);
    const email = createEmailSpy();

    await insertUser(client, {
      id: 'admin-1',
      email: 'admin@example.test',
      name: 'Global Admin',
      role: 'admin',
      verified: true,
    });

    await createInvitation(client, email, {
      actor: { id: 'admin-1', role: 'admin', banned: false },
      email: 'once@example.test',
      tenantId: tenants.acme,
      membershipRole: 'member',
      webAppUrl: 'http://localhost:3000',
    });
    const token = tokenFromEmail(email);

    await acceptInvitation(client, {
      token,
      name: 'Once Only',
      password: 'invite-pass-1',
    });

    await expect(
      acceptInvitation(client, {
        token,
        name: 'Once Only',
        password: 'invite-pass-1',
      }),
    ).rejects.toThrow(/Invitation is not valid/);

    await expect(
      acceptInvitation(client, {
        token: 'missing-token',
        name: 'Nobody',
        password: 'invite-pass-1',
      }),
    ).rejects.toThrow(/Invitation is not valid/);

    await createInvitation(client, email, {
      actor: { id: 'admin-1', role: 'admin', banned: false },
      email: 'expired@example.test',
      tenantId: tenants.acme,
      membershipRole: 'member',
      webAppUrl: 'http://localhost:3000',
    });
    const expiredToken = tokenFromEmail({
      sendEmail: email.sendEmail,
    } as EmailService & { sendEmail: ReturnType<typeof vi.fn> });
    void expiredToken;

    await client.execute(
      "UPDATE invitations SET expires_at = datetime('now', '-1 day') WHERE email = 'expired@example.test'",
    );
    const expiredHtml = String(email.sendEmail.mock.calls.at(-1)?.[0]?.html ?? '');
    const expiredMatch = expiredHtml.match(/token=([A-Za-z0-9_-]+)/);

    await expect(
      acceptInvitation(client, {
        token: expiredMatch?.[1] ?? 'missing',
        name: 'Expired Invitee',
        password: 'invite-pass-1',
      }),
    ).rejects.toThrow(/Invitation is not valid/);
  });

  it('covers remaining invitation validation, context, and preview branches', async () => {
    const {
      createInvitation,
      getInvitationContext,
      previewInvitation,
      acceptInvitation,
    } = await import('../../src/server/invitations/invitations');
    const client = await createMigratedClient();
    clients.push(client);
    const tenants = await tenantIds(client);
    const email = createEmailSpy();

    await insertUser(client, {
      id: 'admin-1',
      email: 'admin@example.test',
      name: 'Global Admin',
      role: 'admin',
      verified: true,
    });
    await insertUser(client, {
      id: 'coord-1',
      email: 'coord@example.test',
      name: 'Congregation Coordinator',
      role: 'user',
      verified: true,
    });
    await insertMembership(client, {
      userId: 'coord-1',
      tenantId: tenants.acme,
      role: 'coordinator',
    });
    await insertUser(client, {
      id: 'member-1',
      email: 'member@example.test',
      name: 'Publisher',
      role: 'user',
      verified: true,
    });
    await insertMembership(client, {
      userId: 'member-1',
      tenantId: tenants.acme,
      role: 'member',
    });

    await expect(
      createInvitation(client, email, {
        actor: { id: 'admin-1', role: 'admin', banned: false },
        email: 'not-an-email',
        tenantId: tenants.acme,
        membershipRole: 'member',
        webAppUrl: 'http://localhost:3000',
      }),
    ).rejects.toThrow(/Email must be valid/);

    await expect(
      createInvitation(client, email, {
        actor: { id: 'admin-1', role: 'admin', banned: false },
        email: 'new@example.test',
        tenantId: '   ',
        membershipRole: 'member',
        webAppUrl: 'http://localhost:3000',
      }),
    ).rejects.toThrow(/Tenant is required/);

    await expect(
      createInvitation(client, email, {
        actor: { id: 'admin-1', role: 'admin', banned: false },
        email: 'new@example.test',
        tenantId: 'missing-tenant',
        membershipRole: 'member',
        webAppUrl: 'http://localhost:3000',
      }),
    ).rejects.toThrow(/Tenant not found/);

    email.sendEmail.mockRejectedValueOnce(new Error('smtp down'));
    await expect(
      createInvitation(client, email, {
        actor: { id: 'admin-1', role: 'admin', banned: false },
        email: 'throw@example.test',
        tenantId: tenants.acme,
        webAppUrl: 'http://localhost:3000/',
      }),
    ).rejects.toThrow(/Invitation email was not sent/);

    await expect(getInvitationContext(client, null)).rejects.toThrow(/Unauthorized/);
    await expect(
      getInvitationContext(client, { id: 'admin-1', role: 'admin', banned: true }),
    ).rejects.toThrow(/Forbidden: banned/);

    const adminContext = await getInvitationContext(client, {
      id: 'admin-1',
      role: 'admin',
      banned: false,
    });
    expect(adminContext.canInviteAnyone).toBe(true);
    expect(adminContext.tenants.map((tenant) => tenant.slug).sort()).toEqual(['acme', 'stark']);

    const coordinatorContext = await getInvitationContext(client, {
      id: 'coord-1',
      role: 'user',
      banned: false,
    });
    expect(coordinatorContext).toMatchObject({
      canInvite: true,
      canInviteAnyone: false,
      canAssignCoordinator: false,
    });
    expect(coordinatorContext.tenants).toHaveLength(1);

    const publisherContext = await getInvitationContext(client, {
      id: 'member-1',
      role: 'user',
      banned: false,
    });
    expect(publisherContext.canInvite).toBe(false);

    await expect(previewInvitation(client, '   ')).rejects.toThrow(/Invitation is not valid/);

    await createInvitation(client, email, {
      actor: { id: 'admin-1', role: 'admin', banned: false },
      email: 'preview@example.test',
      tenantId: tenants.acme,
      membershipRole: 'member',
      webAppUrl: 'http://localhost:3000',
    });
    const previewToken = String(email.sendEmail.mock.calls.at(-1)?.[0]?.html ?? '').match(
      /token=([A-Za-z0-9_-]+)/,
    )?.[1];
    expect(previewToken).toBeTruthy();
    const preview = await previewInvitation(client, previewToken ?? '');
    expect(preview).toMatchObject({
      email: 'preview@example.test',
      tenantName: 'Acme Corp',
      membershipRole: 'member',
      accountExists: false,
    });

    await expect(
      previewInvitation(
        {
          execute: async () => ({
            rows: [
              {
                id: 'inv-bad-role',
                email: 'preview@example.test',
                tenant_id: tenants.acme,
                membership_role: 'owner',
                status: 'pending',
                expires_at: '2099-01-01 00:00:00',
              },
            ],
          }),
        },
        previewToken ?? '',
      ),
    ).rejects.toThrow(/Invitation is not valid/);

    await createInvitation(client, email, {
      actor: { id: 'admin-1', role: 'admin', banned: false },
      email: 'short@example.test',
      tenantId: tenants.acme,
      membershipRole: 'member',
      webAppUrl: 'http://localhost:3000',
    });
    const shortToken = String(email.sendEmail.mock.calls.at(-1)?.[0]?.html ?? '').match(
      /token=([A-Za-z0-9_-]+)/,
    )?.[1];
    await expect(
      acceptInvitation(client, { token: shortToken ?? '', name: 'A', password: 'invite-pass-1' }),
    ).rejects.toThrow(/Name must be 2 to 100 characters/);
    await expect(
      acceptInvitation(client, {
        token: shortToken ?? '',
        name: 'Valid Name',
        password: 'short',
      }),
    ).rejects.toThrow(/Password must be 8 to 128 characters/);
    await expect(
      acceptInvitation(client, {
        token: shortToken ?? '',
        name: 'Valid Name',
        password: 'x'.repeat(129),
      }),
    ).rejects.toThrow(/Password must be 8 to 128 characters/);
  });

  it('keeps stored coordinator and Spanish coordinador, and keeps global admin as admin', () => {
    expect(readRepoFile('src/shared/types/roles.ts')).toMatch(/TENANT_COORDINATOR_ROLE = 'coordinator'/);
    expect(readRepoFile('src/shared/infrastructure/i18n/locales/es.json')).toMatch(
      /"coordinator": "coordinador"/,
    );
    expect(readRepoFile('src/shared/types/roles.ts')).toMatch(/GLOBAL_ADMIN_ROLE = 'admin'/);
  });
});
