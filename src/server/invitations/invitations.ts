import { hashPassword } from 'better-auth/crypto';
import type { EmailService } from '../email/domain/types';
import { EmailTemplates } from '../email/application/templates';
import { isGlobalAdminRole, isTenantCoordinatorRole } from '../../shared/types/roles';
import type { InvitationSqlClient } from './sql';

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
const INVITE_TTL_DAYS = 7;
const MIN_PASSWORD_LENGTH = 8;
const MAX_PASSWORD_LENGTH = 128;

export type InvitationMembershipRole = 'coordinator' | 'member';

export interface InvitationActorInput {
  id: string;
  role: string | null;
  banned: boolean;
}

export interface CreateInvitationInput {
  actor: InvitationActorInput | null;
  email: string;
  tenantId: string;
  membershipRole?: InvitationMembershipRole;
  webAppUrl: string;
}

export interface CreateInvitationResult {
  id: string;
  email: string;
  tenantId: string;
  membershipRole: InvitationMembershipRole;
  status: 'pending';
}

export interface AcceptInvitationInput {
  token: string;
  name?: string;
  password?: string;
}

export interface AcceptInvitationResult {
  userId: string;
  email: string;
  role: 'user';
  tenantId: string;
  membershipRole: InvitationMembershipRole;
}

export interface InvitationPreview {
  email: string;
  tenantId: string;
  tenantName: string;
  membershipRole: InvitationMembershipRole;
  accountExists: boolean;
}

export interface InvitationContext {
  canInvite: boolean;
  canInviteAnyone: boolean;
  canAssignCoordinator: boolean;
  tenants: Array<{ id: string; name: string; slug: string }>;
}

export async function createInvitation(
  client: InvitationSqlClient,
  emailService: EmailService,
  input: CreateInvitationInput,
): Promise<CreateInvitationResult> {
  const actor = requireActor(input.actor);
  const email = normalizeEmail(input.email);
  const tenantId = input.tenantId.trim();
  if (!tenantId) {
    throw new Error('Tenant is required');
  }

  const tenant = await client.execute({
    sql: 'SELECT id, status FROM tenants WHERE id = ? LIMIT 1',
    args: [tenantId],
  });
  if (!tenant.rows[0]?.id) {
    throw new Error('Tenant not found');
  }
  if (sqlText(tenant.rows[0]?.status) === 'archived') {
    throw new Error('Archived congregations cannot receive invitations');
  }

  const membershipRole = await resolveInviteRole(client, actor, tenantId, input.membershipRole);
  if (isGlobalAdminRole(actor.role) && membershipRole === 'coordinator') {
    const actorAccount = await client.execute({
      sql: 'SELECT email FROM user WHERE id = ? LIMIT 1',
      args: [actor.id],
    });
    if (normalizeEmail(sqlText(actorAccount.rows[0]?.email)) === email) {
      throw new Error('Admin cannot appoint themselves');
    }
  }
  if (membershipRole === 'coordinator') {
    const existingCoordinator = await client.execute({
      sql: `SELECT id FROM user_tenants WHERE tenant_id = ? AND role = 'coordinator' LIMIT 1`,
      args: [tenantId],
    });
    if (existingCoordinator.rows[0]?.id) {
      throw new Error('A congregation has exactly one coordinator');
    }
  }

  await client.execute({
    sql: `UPDATE invitations SET status = 'revoked'
          WHERE email = ? AND tenant_id = ? AND status = 'pending'`,
    args: [email, tenantId],
  });

  const token = createInviteToken();
  const tokenHash = await hashInviteToken(token);
  const id = crypto.randomUUID();

  await client.execute({
    sql: `INSERT INTO invitations (
            id, email, tenant_id, membership_role, token_hash, invited_by, status, expires_at
          ) VALUES (?, ?, ?, ?, ?, ?, 'pending', datetime('now', ?))`,
    args: [id, email, tenantId, membershipRole, tokenHash, actor.id, `+${INVITE_TTL_DAYS} days`],
  });

  const inviteUrl = `${input.webAppUrl.replace(/\/$/, '')}/auth/invite?token=${token}`;
  try {
    const sendResult = await emailService.sendEmail({
      to: email,
      subject: 'You are invited to KH Hub',
      html: EmailTemplates.invitation(inviteUrl),
    });
    if (sendResult?.status === 'failed') {
      throw new Error(sendResult.error || 'Invitation email was not sent');
    }
  } catch {
    await client.execute({
      sql: `UPDATE invitations SET status = 'revoked' WHERE id = ?`,
      args: [id],
    });
    throw new Error('Invitation email was not sent');
  }

  return {
    id,
    email,
    tenantId,
    membershipRole,
    status: 'pending',
  };
}

export async function previewInvitation(
  client: InvitationSqlClient,
  token: string,
): Promise<InvitationPreview> {
  const invitation = await loadValidInvitation(client, token);
  const tenant = await client.execute({
    sql: 'SELECT name FROM tenants WHERE id = ? LIMIT 1',
    args: [invitation.tenantId],
  });
  const existing = await client.execute({
    sql: 'SELECT id FROM user WHERE email = ? LIMIT 1',
    args: [invitation.email],
  });

  return {
    email: invitation.email,
    tenantId: invitation.tenantId,
    tenantName: sqlText(tenant.rows[0]?.name),
    membershipRole: invitation.membershipRole,
    accountExists: Boolean(existing.rows[0]?.id),
  };
}

export async function acceptInvitation(
  client: InvitationSqlClient,
  input: AcceptInvitationInput,
): Promise<AcceptInvitationResult> {
  const invitation = await loadValidInvitation(client, input.token);
  const existing = await client.execute({
    sql: 'SELECT id, email, role FROM user WHERE email = ? LIMIT 1',
    args: [invitation.email],
  });

  let userId: string;
  if (existing.rows[0]?.id) {
    userId = sqlText(existing.rows[0].id);
    const membership = await client.execute({
      sql: 'SELECT id FROM user_tenants WHERE user_id = ? LIMIT 1',
      args: [userId],
    });
    if (membership.rows[0]?.id) {
      throw new Error('This person already belongs to a congregation');
    }

    const now = Math.floor(Date.now() / 1000);
    await client.execute({
      sql: 'UPDATE user SET email_verified = 1, updated_at = ? WHERE id = ?',
      args: [now, userId],
    });
  } else {
    const name = input.name?.trim() ?? '';
    const password = input.password ?? '';
    if (name.length < 2 || name.length > 100) {
      throw new Error('Name must be 2 to 100 characters');
    }
    assertPassword(password);
    userId = await createInvitedUser(client, invitation.email, name, password);
  }

  if (invitation.membershipRole === 'coordinator') {
    const existingCoordinator = await client.execute({
      sql: `SELECT id FROM user_tenants WHERE tenant_id = ? AND role = 'coordinator' LIMIT 1`,
      args: [invitation.tenantId],
    });
    if (existingCoordinator.rows[0]?.id) {
      throw new Error('A congregation has exactly one coordinator');
    }
  }

  await client.execute({
    sql: `INSERT INTO user_tenants (id, user_id, tenant_id, role, is_elder) VALUES (?, ?, ?, ?, ?)`,
    args: [
      crypto.randomUUID(),
      userId,
      invitation.tenantId,
      invitation.membershipRole,
      invitation.membershipRole === 'coordinator' ? 1 : 0,
    ],
  });

  await client.execute({
    sql: `UPDATE invitations
          SET status = 'accepted', accepted_at = datetime('now')
          WHERE id = ?`,
    args: [invitation.id],
  });

  return {
    userId,
    email: invitation.email,
    role: 'user',
    tenantId: invitation.tenantId,
    membershipRole: invitation.membershipRole,
  };
}

export async function getInvitationContext(
  client: InvitationSqlClient,
  actor: InvitationActorInput | null,
): Promise<InvitationContext> {
  if (!actor) {
    throw new Error('Unauthorized');
  }
  if (actor.banned) {
    throw new Error('Forbidden: banned');
  }

  if (isGlobalAdminRole(actor.role)) {
    const tenants = await client.execute(
      `SELECT id, name, slug FROM tenants WHERE status != 'archived' ORDER BY name`,
    );
    return {
      canInvite: true,
      canInviteAnyone: true,
      canAssignCoordinator: true,
      tenants: tenants.rows.map((row) => ({
        id: String(row.id),
        name: String(row.name),
        slug: String(row.slug),
      })),
    };
  }

  const memberships = await client.execute({
    sql: `SELECT t.id, t.name, t.slug, ut.role
          FROM user_tenants ut
          JOIN tenants t ON t.id = ut.tenant_id
          WHERE ut.user_id = ?`,
    args: [actor.id],
  });
  const coordinatorTenants = memberships.rows
    .filter((row) => isTenantCoordinatorRole(String(row.role)))
    .map((row) => ({
      id: String(row.id),
      name: String(row.name),
      slug: String(row.slug),
    }));

  return {
    canInvite: coordinatorTenants.length > 0,
    canInviteAnyone: false,
    canAssignCoordinator: false,
    tenants: coordinatorTenants,
  };
}

function requireActor(actor: InvitationActorInput | null): InvitationActorInput {
  if (!actor) {
    throw new Error('Unauthorized');
  }
  if (actor.banned) {
    throw new Error('Forbidden: banned');
  }
  return actor;
}

async function resolveInviteRole(
  client: InvitationSqlClient,
  actor: InvitationActorInput,
  tenantId: string,
  requestedRole: InvitationMembershipRole | undefined,
): Promise<InvitationMembershipRole> {
  if (isGlobalAdminRole(actor.role)) {
    return requestedRole === 'coordinator' ? 'coordinator' : 'member';
  }

  const membership = await client.execute({
    sql: 'SELECT role FROM user_tenants WHERE user_id = ? AND tenant_id = ? LIMIT 1',
    args: [actor.id, tenantId],
  });
  if (!isTenantCoordinatorRole(sqlText(membership.rows[0]?.role))) {
    throw new Error('Forbidden: invitation not allowed');
  }
  if (requestedRole && requestedRole !== 'member') {
    throw new Error('Forbidden: coordinator invites publishers');
  }
  return 'member';
}

async function loadValidInvitation(
  client: InvitationSqlClient,
  token: string,
): Promise<{
  id: string;
  email: string;
  tenantId: string;
  membershipRole: InvitationMembershipRole;
}> {
  if (!token.trim()) {
    throw new Error('Invitation is not valid');
  }

  const tokenHash = await hashInviteToken(token.trim());
  const result = await client.execute({
    sql: `SELECT id, email, tenant_id, membership_role, status, expires_at
          FROM invitations WHERE token_hash = ? LIMIT 1`,
    args: [tokenHash],
  });
  const row = result.rows[0];
  if (!row || String(row.status) !== 'pending') {
    throw new Error('Invitation is not valid');
  }

  const expiresAt = Date.parse(String(row.expires_at).replace(' ', 'T') + 'Z');
  if (!Number.isFinite(expiresAt) || expiresAt <= Date.now()) {
    throw new Error('Invitation is not valid');
  }

  const membershipRole = String(row.membership_role);
  if (membershipRole !== 'coordinator' && membershipRole !== 'member') {
    throw new Error('Invitation is not valid');
  }

  return {
    id: String(row.id),
    email: String(row.email),
    tenantId: String(row.tenant_id),
    membershipRole,
  };
}

async function createInvitedUser(
  client: InvitationSqlClient,
  email: string,
  name: string,
  password: string,
): Promise<string> {
  const userId = crypto.randomUUID();
  const now = Math.floor(Date.now() / 1000);
  const passwordHash = await hashPassword(password);

  await client.execute({
    sql: `INSERT INTO user (id, name, email, email_verified, role, banned, created_at, updated_at)
          VALUES (?, ?, ?, 1, 'user', 0, ?, ?)`,
    args: [userId, name, email, now, now],
  });
  await client.execute({
    sql: `INSERT INTO account (id, user_id, account_id, provider_id, password, created_at, updated_at)
          VALUES (?, ?, ?, 'credential', ?, ?, ?)`,
    args: [crypto.randomUUID(), userId, userId, passwordHash, now, now],
  });

  return userId;
}

function normalizeEmail(email: string): string {
  const value = email.trim().toLowerCase();
  if (!isValidEmail(value)) {
    throw new Error('Email must be valid');
  }
  return value;
}

function assertPassword(password: string): void {
  if (password.length < MIN_PASSWORD_LENGTH || password.length > MAX_PASSWORD_LENGTH) {
    throw new Error('Password must be 8 to 128 characters');
  }
}

function createInviteToken(): string {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
}

async function hashInviteToken(token: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
}
