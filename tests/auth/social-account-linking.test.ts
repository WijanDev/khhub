import { createClient, type Client } from '@libsql/client';
import { hashPassword } from 'better-auth/crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it, vi } from 'vite-plus/test';
import { createAuth } from '../../src/server/auth/better-auth';
import {
  requireTenantMembership,
  resolveCurrentTenant,
} from '../../src/server/tenancy/current-tenant';
import { createD1CongregationClient } from '../../src/server/congregations/sql';
import { createD1FromLibsql } from './d1-from-libsql';

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');
const AUTH_SECRET = 'social-link-test-secret-at-least-32-chars';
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

function fakeGoogleIdToken(profile: {
  sub: string;
  email: string;
  email_verified: boolean;
  name?: string;
}): string {
  const header = Buffer.from(JSON.stringify({ alg: 'none', typ: 'JWT' })).toString('base64url');
  const payload = Buffer.from(
    JSON.stringify({
      iss: 'https://accounts.google.com',
      aud: 'google-client-id',
      sub: profile.sub,
      email: profile.email,
      email_verified: profile.email_verified,
      name: profile.name ?? 'Social Person',
      picture: 'https://example.test/avatar.png',
    })
  ).toString('base64url');
  return `${header}.${payload}.sig`;
}

function fakeAppleIdToken(profile: {
  sub: string;
  email: string;
  email_verified: boolean | 'true' | 'false';
  name?: string;
}): string {
  const header = Buffer.from(JSON.stringify({ alg: 'none', typ: 'JWT' })).toString('base64url');
  const payload = Buffer.from(
    JSON.stringify({
      iss: 'https://appleid.apple.com',
      aud: 'apple-client-id',
      sub: profile.sub,
      email: profile.email,
      email_verified: profile.email_verified,
      name: profile.name ?? 'Social Person',
    })
  ).toString('base64url');
  return `${header}.${payload}.sig`;
}

function cookieHeader(response: Response): string {
  const cookies =
    typeof response.headers.getSetCookie === 'function' ? response.headers.getSetCookie() : [];
  return cookies.map((cookie) => cookie.split(';', 1)[0]).join('; ');
}

function mergeCookies(...parts: Array<string | undefined>): string {
  const cookies = new Map<string, string>();
  for (const part of parts) {
    for (const cookie of (part ?? '').split('; ').filter(Boolean)) {
      const separator = cookie.indexOf('=');
      if (separator === -1) {
        continue;
      }
      cookies.set(cookie.slice(0, separator), cookie.slice(separator + 1));
    }
  }
  return [...cookies.entries()].map(([name, value]) => `${name}=${value}`).join('; ');
}

function errorFromRedirect(response: Response): string {
  const location = response.headers.get('location') ?? '';
  try {
    return new URL(location, BASE_URL).searchParams.get('error') ?? '';
  } catch {
    return location;
  }
}

describe('invite-only social linking', () => {
  const clients: Client[] = [];
  const originalFetch = globalThis.fetch;

  afterEach(() => {
    globalThis.fetch = originalFetch;
    while (clients.length > 0) {
      clients.pop()?.close();
    }
  });

  async function setup() {
    const client = createClient({ url: ':memory:' });
    clients.push(client);
    await applyMigrations(client);
    const d1 = createD1FromLibsql(client);
    const auth = createAuth(d1, {
      baseURL: BASE_URL,
      secret: AUTH_SECRET,
      emailService: { sendEmail: vi.fn(async () => undefined) },
      webAppUrl: BASE_URL,
      environment: 'development',
      basePath: '/api/auth',
      googleClientId: 'google-client-id',
      googleClientSecret: 'google-client-secret',
      appleClientId: 'apple-client-id',
      appleClientSecret: 'apple-client-secret',
    });
    return { client, d1, auth };
  }

  async function insertInvitedUser(
    client: Client,
    input: {
      id: string;
      email: string;
      password: string;
      membership?: boolean;
    }
  ) {
    const now = Math.floor(Date.now() / 1000);
    await client.execute({
      sql: `INSERT INTO user (id, name, email, email_verified, role, banned, created_at, updated_at)
            VALUES (?, ?, ?, 1, 'user', 0, ?, ?)`,
      args: [input.id, 'Invited Person', input.email, now, now],
    });
    await client.execute({
      sql: `INSERT INTO account (id, user_id, account_id, provider_id, password, created_at, updated_at)
            VALUES (?, ?, ?, 'credential', ?, ?, ?)`,
      args: [crypto.randomUUID(), input.id, input.id, await hashPassword(input.password), now, now],
    });
    if (input.membership !== false) {
      const tenants = await client.execute(`SELECT id FROM tenants WHERE slug = 'acme' LIMIT 1`);
      const tenantId = String(tenants.rows[0]?.id ?? '');
      await client.execute({
        sql: `INSERT INTO user_tenants (id, user_id, tenant_id, role) VALUES (?, ?, ?, 'member')`,
        args: [crypto.randomUUID(), input.id, tenantId],
      });
    }
  }

  async function signInWithPassword(
    auth: ReturnType<typeof createAuth>,
    email: string,
    password: string
  ): Promise<string> {
    const response = await auth.handler(
      new Request(`${BASE_URL}/api/auth/sign-in/email`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', origin: BASE_URL },
        body: JSON.stringify({ email, password }),
      })
    );
    expect(response.status).toBe(200);
    const cookie = cookieHeader(response);
    expect(cookie.length).toBeGreaterThan(0);
    return cookie;
  }

  function mockGoogleToken(profile: { sub: string; email: string; email_verified: boolean }) {
    globalThis.fetch = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.startsWith('https://oauth2.googleapis.com/token')) {
        return new Response(
          JSON.stringify({
            access_token: 'google-access-token',
            token_type: 'Bearer',
            expires_in: 3600,
            id_token: fakeGoogleIdToken(profile),
            scope: 'openid email profile',
          }),
          { status: 200, headers: { 'content-type': 'application/json' } }
        );
      }
      return originalFetch(input);
    }) as typeof fetch;
  }

  function mockAppleToken(profile: {
    sub: string;
    email: string;
    email_verified: boolean | 'true' | 'false';
  }) {
    globalThis.fetch = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.startsWith('https://appleid.apple.com/auth/token')) {
        return new Response(
          JSON.stringify({
            access_token: 'apple-access-token',
            token_type: 'Bearer',
            expires_in: 3600,
            id_token: fakeAppleIdToken(profile),
          }),
          { status: 200, headers: { 'content-type': 'application/json' } }
        );
      }
      return originalFetch(input);
    }) as typeof fetch;
  }

  async function startOAuth(
    auth: ReturnType<typeof createAuth>,
    path: '/api/auth/sign-in/social' | '/api/auth/link-social',
    cookie?: string,
    provider: 'google' | 'apple' = 'google'
  ) {
    const response = await auth.handler(
      new Request(`${BASE_URL}${path}`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          origin: BASE_URL,
          ...(cookie ? { cookie } : {}),
        },
        body: JSON.stringify({
          provider,
          callbackURL: `${BASE_URL}/app/settings`,
          errorCallbackURL: `${BASE_URL}/auth/signin`,
          disableRedirect: true,
        }),
      })
    );
    const body = (await response.json()) as { url?: string };
    expect(response.status).toBe(200);
    expect(body.url).toBeTruthy();
    const state = new URL(body.url!).searchParams.get('state');
    expect(state).toBeTruthy();
    return { state: state!, cookies: mergeCookies(cookie, cookieHeader(response)), url: body.url! };
  }

  async function finishOAuth(
    auth: ReturnType<typeof createAuth>,
    state: string,
    cookie?: string,
    provider: 'google' | 'apple' = 'google'
  ) {
    return auth.handler(
      new Request(`${BASE_URL}/api/auth/callback/${provider}?code=${provider}-code&state=${state}`, {
        method: 'GET',
        headers: {
          origin: BASE_URL,
          ...(cookie ? { cookie } : {}),
        },
        redirect: 'manual',
      })
    );
  }

  it('does not treat email disableSignUp as closing social signup', () => {
    const source = readRepoFile('src/server/auth/better-auth.ts');
    expect(source).toMatch(/emailAndPassword:[\s\S]*disableSignUp:\s*true/);
    expect(source).toMatch(/socialProviders:[\s\S]*disableSignUp:\s*true/);
    expect(source).toMatch(/providers\.apple[\s\S]*disableSignUp:\s*true/);
    expect(source).toMatch(/disableImplicitLinking:\s*true/);
    expect(source).toMatch(/allowDifferentEmails:\s*true/);
  });

  it('refuses social sign-in for a person who never accepted an invitation and creates no account', async () => {
    const { client, auth } = await setup();
    mockGoogleToken({
      sub: 'google-uninvited',
      email: 'uninvited@example.test',
      email_verified: true,
    });

    const started = await startOAuth(auth, '/api/auth/sign-in/social');
    const callback = await finishOAuth(auth, started.state, started.cookies);
    expect(callback.status).toBeGreaterThanOrEqual(300);
    expect(errorFromRedirect(callback)).toMatch(/signup_disabled|signup disabled/i);

    const users = await client.execute(
      `SELECT id FROM user WHERE email = 'uninvited@example.test'`
    );
    expect(users.rows).toHaveLength(0);
    const accounts = await client.execute(
      `SELECT id FROM account WHERE provider_id = 'google' AND account_id = 'google-uninvited'`
    );
    expect(accounts.rows).toHaveLength(0);
  });

  it('does not auto-link a matching social email on social sign-in', async () => {
    const { client, auth } = await setup();
    await insertInvitedUser(client, {
      id: 'user-same-email',
      email: 'invited@example.test',
      password: 'password1',
    });
    mockGoogleToken({
      sub: 'google-same-email',
      email: 'invited@example.test',
      email_verified: true,
    });

    const started = await startOAuth(auth, '/api/auth/sign-in/social');
    const callback = await finishOAuth(auth, started.state, started.cookies);
    expect(errorFromRedirect(callback)).toMatch(/account_not_linked|account not linked/i);

    const linked = await client.execute(
      `SELECT id FROM account WHERE user_id = 'user-same-email' AND provider_id = 'google'`
    );
    expect(linked.rows).toHaveLength(0);
  });

  it('links a different verified social email after an explicit signed-in link', async () => {
    const { client, auth } = await setup();
    await insertInvitedUser(client, {
      id: 'user-diff-email',
      email: 'invited@example.test',
      password: 'password1',
    });
    const cookie = await signInWithPassword(auth, 'invited@example.test', 'password1');
    mockGoogleToken({
      sub: 'google-diff-email',
      email: 'social.other@example.test',
      email_verified: true,
    });

    const started = await startOAuth(auth, '/api/auth/link-social', cookie);
    const callback = await finishOAuth(auth, started.state, started.cookies);
    expect(callback.status).toBeGreaterThanOrEqual(300);
    expect(errorFromRedirect(callback)).toBe('');

    const linked = await client.execute(
      `SELECT account_id FROM account WHERE user_id = 'user-diff-email' AND provider_id = 'google'`
    );
    expect(linked.rows[0]?.account_id).toBe('google-diff-email');
    const users = await client.execute(`SELECT email FROM user WHERE id = 'user-diff-email'`);
    expect(users.rows[0]?.email).toBe('invited@example.test');
  });

  it('links a matching verified social email after an explicit signed-in link', async () => {
    const { client, auth } = await setup();
    await insertInvitedUser(client, {
      id: 'user-match-email',
      email: 'invited@example.test',
      password: 'password1',
    });
    const cookie = await signInWithPassword(auth, 'invited@example.test', 'password1');
    mockGoogleToken({
      sub: 'google-match-email',
      email: 'invited@example.test',
      email_verified: true,
    });

    const started = await startOAuth(auth, '/api/auth/link-social', cookie);
    const callback = await finishOAuth(auth, started.state, started.cookies);
    expect(errorFromRedirect(callback)).toBe('');

    const linked = await client.execute(
      `SELECT account_id FROM account WHERE user_id = 'user-match-email' AND provider_id = 'google'`
    );
    expect(linked.rows[0]?.account_id).toBe('google-match-email');
  });

  it('lets a linked social account sign in without creating another user', async () => {
    const { client, auth } = await setup();
    await insertInvitedUser(client, {
      id: 'user-linked',
      email: 'invited@example.test',
      password: 'password1',
    });
    const cookie = await signInWithPassword(auth, 'invited@example.test', 'password1');
    mockGoogleToken({
      sub: 'google-linked',
      email: 'social.other@example.test',
      email_verified: true,
    });
    const linkStart = await startOAuth(auth, '/api/auth/link-social', cookie);
    await finishOAuth(auth, linkStart.state, linkStart.cookies);

    const signInStart = await startOAuth(auth, '/api/auth/sign-in/social');
    const callback = await finishOAuth(auth, signInStart.state, signInStart.cookies);
    expect(errorFromRedirect(callback)).toBe('');
    expect(cookieHeader(callback).length).toBeGreaterThan(0);

    const users = await client.execute(`SELECT id FROM user`);
    expect(users.rows).toHaveLength(1);
  });

  it('refuses linking when the social email is not verified by the provider', async () => {
    const { client, auth } = await setup();
    await insertInvitedUser(client, {
      id: 'user-unverified-social',
      email: 'invited@example.test',
      password: 'password1',
    });
    const cookie = await signInWithPassword(auth, 'invited@example.test', 'password1');
    mockGoogleToken({
      sub: 'google-unverified',
      email: 'social.other@example.test',
      email_verified: false,
    });

    const started = await startOAuth(auth, '/api/auth/link-social', cookie);
    const callback = await finishOAuth(auth, started.state, started.cookies);
    expect(errorFromRedirect(callback)).toMatch(/unable_to_link_account|unable to link account/i);

    const linked = await client.execute(
      `SELECT id FROM account WHERE user_id = 'user-unverified-social' AND provider_id = 'google'`
    );
    expect(linked.rows).toHaveLength(0);
  });

  it('refuses linking when the provider account is already linked to another user', async () => {
    const { client, auth } = await setup();
    await insertInvitedUser(client, {
      id: 'user-owner',
      email: 'owner@example.test',
      password: 'password1',
    });
    await insertInvitedUser(client, {
      id: 'user-other',
      email: 'other@example.test',
      password: 'password1',
    });
    const ownerCookie = await signInWithPassword(auth, 'owner@example.test', 'password1');
    mockGoogleToken({
      sub: 'google-shared',
      email: 'shared.social@example.test',
      email_verified: true,
    });
    const ownerLink = await startOAuth(auth, '/api/auth/link-social', ownerCookie);
    await finishOAuth(auth, ownerLink.state, ownerLink.cookies);

    const otherCookie = await signInWithPassword(auth, 'other@example.test', 'password1');
    const otherLink = await startOAuth(auth, '/api/auth/link-social', otherCookie);
    const callback = await finishOAuth(auth, otherLink.state, otherLink.cookies);
    expect(errorFromRedirect(callback)).toMatch(
      /account_already_linked_to_different_user|already linked/i
    );

    const otherLinked = await client.execute(
      `SELECT id FROM account WHERE user_id = 'user-other' AND provider_id = 'google'`
    );
    expect(otherLinked.rows).toHaveLength(0);
  });

  it('refuses explicit linking when the caller is not signed in', async () => {
    const { auth } = await setup();
    const response = await auth.handler(
      new Request(`${BASE_URL}/api/auth/link-social`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', origin: BASE_URL },
        body: JSON.stringify({
          provider: 'google',
          callbackURL: `${BASE_URL}/app/settings`,
          disableRedirect: true,
        }),
      })
    );
    expect(response.status).toBeGreaterThanOrEqual(400);
  });

  it('refuses explicit linking when the linking session is gone before the provider returns', async () => {
    const { client, auth } = await setup();
    await insertInvitedUser(client, {
      id: 'user-session',
      email: 'invited@example.test',
      password: 'password1',
    });
    const cookie = await signInWithPassword(auth, 'invited@example.test', 'password1');
    mockGoogleToken({
      sub: 'google-session',
      email: 'social.other@example.test',
      email_verified: true,
    });
    const started = await startOAuth(auth, '/api/auth/link-social', cookie);
    await client.execute(`DELETE FROM session`);

    const callback = await finishOAuth(auth, started.state, started.cookies);
    expect(errorFromRedirect(callback)).toMatch(/unable_to_link_account|unable to link account/i);
    const linked = await client.execute(
      `SELECT id FROM account WHERE user_id = 'user-session' AND provider_id = 'google'`
    );
    expect(linked.rows).toHaveLength(0);
  });

  it('does not grant congregation access to a social session without membership', async () => {
    const { client, d1, auth } = await setup();
    await insertInvitedUser(client, {
      id: 'user-no-member',
      email: 'nomember@example.test',
      password: 'password1',
      membership: false,
    });
    const cookie = await signInWithPassword(auth, 'nomember@example.test', 'password1');
    mockGoogleToken({
      sub: 'google-no-member',
      email: 'social.nomember@example.test',
      email_verified: true,
    });
    const started = await startOAuth(auth, '/api/auth/link-social', cookie);
    await finishOAuth(auth, started.state, started.cookies);

    const signInStart = await startOAuth(auth, '/api/auth/sign-in/social');
    const callback = await finishOAuth(auth, signInStart.state, signInStart.cookies);
    const socialCookie = cookieHeader(callback);
    const sessionResponse = await auth.handler(
      new Request(`${BASE_URL}/api/auth/get-session`, {
        headers: { cookie: socialCookie },
      })
    );
    const session = (await sessionResponse.json()) as { user?: { id: string; role?: string } };
    expect(session.user?.id).toBe('user-no-member');

    const current = await resolveCurrentTenant(createD1CongregationClient(d1), {
      id: session.user!.id,
      role: session.user!.role ?? 'user',
      banned: false,
    });
    expect(current.membership).toBeNull();
    expect(() => requireTenantMembership(current, 'any-tenant')).toThrow(/membership required/);
  });

  it('keeps Apple off when Apple secrets are missing', async () => {
    const client = createClient({ url: ':memory:' });
    clients.push(client);
    await applyMigrations(client);
    const auth = createAuth(createD1FromLibsql(client), {
      baseURL: BASE_URL,
      secret: AUTH_SECRET,
      emailService: { sendEmail: vi.fn(async () => undefined) },
      webAppUrl: BASE_URL,
      environment: 'development',
      basePath: '/api/auth',
      googleClientId: 'google-client-id',
      googleClientSecret: 'google-client-secret',
    });

    const response = await auth.handler(
      new Request(`${BASE_URL}/api/auth/sign-in/social`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', origin: BASE_URL },
        body: JSON.stringify({
          provider: 'apple',
          callbackURL: `${BASE_URL}/app/settings`,
          disableRedirect: true,
        }),
      })
    );
    expect(response.status).toBeGreaterThanOrEqual(400);
  });

  it('refuses Apple sign-in for a person who never accepted an invitation and creates no account', async () => {
    const { client, auth } = await setup();
    mockAppleToken({
      sub: 'apple-uninvited',
      email: 'uninvited.apple@example.test',
      email_verified: true,
    });

    const started = await startOAuth(auth, '/api/auth/sign-in/social', undefined, 'apple');
    expect(started.url).toMatch(/appleid\.apple\.com/);
    const callback = await finishOAuth(auth, started.state, started.cookies, 'apple');
    expect(callback.status).toBeGreaterThanOrEqual(300);
    expect(errorFromRedirect(callback)).toMatch(/signup_disabled|signup disabled/i);

    const users = await client.execute(
      `SELECT id FROM user WHERE email = 'uninvited.apple@example.test'`
    );
    expect(users.rows).toHaveLength(0);
  });

  it('does not auto-link a matching Apple email on Apple sign-in', async () => {
    const { client, auth } = await setup();
    await insertInvitedUser(client, {
      id: 'user-apple-same-email',
      email: 'invited@example.test',
      password: 'password1',
    });
    mockAppleToken({
      sub: 'apple-same-email',
      email: 'invited@example.test',
      email_verified: true,
    });

    const started = await startOAuth(auth, '/api/auth/sign-in/social', undefined, 'apple');
    const callback = await finishOAuth(auth, started.state, started.cookies, 'apple');
    expect(errorFromRedirect(callback)).toMatch(/account_not_linked|account not linked/i);

    const linked = await client.execute(
      `SELECT id FROM account WHERE user_id = 'user-apple-same-email' AND provider_id = 'apple'`
    );
    expect(linked.rows).toHaveLength(0);
  });

  it('links a different verified Apple email after an explicit signed-in link', async () => {
    const { client, auth } = await setup();
    await insertInvitedUser(client, {
      id: 'user-apple-diff-email',
      email: 'invited@example.test',
      password: 'password1',
    });
    const cookie = await signInWithPassword(auth, 'invited@example.test', 'password1');
    mockAppleToken({
      sub: 'apple-diff-email',
      email: 'social.apple@example.test',
      email_verified: true,
    });

    const started = await startOAuth(auth, '/api/auth/link-social', cookie, 'apple');
    const callback = await finishOAuth(auth, started.state, started.cookies, 'apple');
    expect(callback.status).toBeGreaterThanOrEqual(300);
    expect(errorFromRedirect(callback)).toBe('');

    const linked = await client.execute(
      `SELECT account_id FROM account WHERE user_id = 'user-apple-diff-email' AND provider_id = 'apple'`
    );
    expect(linked.rows[0]?.account_id).toBe('apple-diff-email');
    const users = await client.execute(`SELECT email FROM user WHERE id = 'user-apple-diff-email'`);
    expect(users.rows[0]?.email).toBe('invited@example.test');
  });

  it('links a matching verified Apple email after an explicit signed-in link', async () => {
    const { client, auth } = await setup();
    await insertInvitedUser(client, {
      id: 'user-apple-match-email',
      email: 'invited@example.test',
      password: 'password1',
    });
    const cookie = await signInWithPassword(auth, 'invited@example.test', 'password1');
    mockAppleToken({
      sub: 'apple-match-email',
      email: 'invited@example.test',
      email_verified: true,
    });

    const started = await startOAuth(auth, '/api/auth/link-social', cookie, 'apple');
    const callback = await finishOAuth(auth, started.state, started.cookies, 'apple');
    expect(errorFromRedirect(callback)).toBe('');

    const linked = await client.execute(
      `SELECT account_id FROM account WHERE user_id = 'user-apple-match-email' AND provider_id = 'apple'`
    );
    expect(linked.rows[0]?.account_id).toBe('apple-match-email');
  });

  it('refuses Apple linking when the Apple email is not verified by the provider', async () => {
    const { client, auth } = await setup();
    await insertInvitedUser(client, {
      id: 'user-apple-unverified',
      email: 'invited@example.test',
      password: 'password1',
    });
    const cookie = await signInWithPassword(auth, 'invited@example.test', 'password1');
    mockAppleToken({
      sub: 'apple-unverified',
      email: 'social.apple@example.test',
      email_verified: false,
    });

    const started = await startOAuth(auth, '/api/auth/link-social', cookie, 'apple');
    const callback = await finishOAuth(auth, started.state, started.cookies, 'apple');
    expect(errorFromRedirect(callback)).toMatch(/unable_to_link_account|unable to link account/i);

    const linked = await client.execute(
      `SELECT id FROM account WHERE user_id = 'user-apple-unverified' AND provider_id = 'apple'`
    );
    expect(linked.rows).toHaveLength(0);
  });

  it('does not grant congregation access to an Apple session without membership', async () => {
    const { client, d1, auth } = await setup();
    await insertInvitedUser(client, {
      id: 'user-apple-no-member',
      email: 'nomember.apple@example.test',
      password: 'password1',
      membership: false,
    });
    const cookie = await signInWithPassword(auth, 'nomember.apple@example.test', 'password1');
    mockAppleToken({
      sub: 'apple-no-member',
      email: 'social.nomember.apple@example.test',
      email_verified: true,
    });
    const started = await startOAuth(auth, '/api/auth/link-social', cookie, 'apple');
    await finishOAuth(auth, started.state, started.cookies, 'apple');

    const signInStart = await startOAuth(auth, '/api/auth/sign-in/social', undefined, 'apple');
    const callback = await finishOAuth(auth, signInStart.state, signInStart.cookies, 'apple');
    const socialCookie = cookieHeader(callback);
    const sessionResponse = await auth.handler(
      new Request(`${BASE_URL}/api/auth/get-session`, {
        headers: { cookie: socialCookie },
      })
    );
    const session = (await sessionResponse.json()) as { user?: { id: string; role?: string } };
    expect(session.user?.id).toBe('user-apple-no-member');

    const current = await resolveCurrentTenant(createD1CongregationClient(d1), {
      id: session.user!.id,
      role: session.user!.role ?? 'user',
      banned: false,
    });
    expect(current.membership).toBeNull();
    expect(() => requireTenantMembership(current, 'any-tenant')).toThrow(/membership required/);
  });
});
