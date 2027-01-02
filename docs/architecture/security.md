# Security architecture

This document describes the **current** posture, not the desired one. KH Hub is an internal congregation manager and will hold congregation personal data. The platform is not ready for that yet. Real congregation personal data stays off until residency and the security bar are confirmed. Local and development environments use fake data only. Cloudflare stays. Public hosting stays parked.

## Trust boundaries

```
Untrusted browser
    → Start origin on port 3000
        → UI guards (UX only)
        → server functions and server routes
            → D1 / KV / R2
            → email provider
```

The Start app protects users, tenants, connections, cache purge, and congregation admin operations with an admin server-function check, protects congregation activation with coordinator or admin rules, protects invitation create with a signed-in admin or coordinator check, protects invitation context, congregation access, and current-tenant resolution with a signed-in, non-banned session, and protects storage with authenticated server routes. Tenant files also require membership of the named congregation, unless the caller is a global admin. Invitation preview and accept use a valid invitation token. UI login is not a control.

## Authentication

Strengths:

- Passwords handled by Better Auth, not custom hashing in app code
- Email verification required
- First-party session cookies on the same origin
- Reset/verify tokens stored in `verification`
- Start `getStartAuth()` requires a strong `AUTH_SECRET` of at least 32 characters and rejects placeholder values
- Session cookies are `HttpOnly`, `SameSite=Lax`, and `Secure` in production

Weaknesses:

- Better Auth trusted origins omit parked production apex hosts
- Public signup is closed. Onboarding is invite-only. The first admin comes from local `npm run bootstrap:admin`
- Google and Apple signup are closed separately from email `disableSignUp`. Social accounts link only after an explicit signed-in request, and a social session does not replace congregation membership

## Authorization

Start server functions for users, tenants, connections, cache purge, and congregation admin operations require an admin session and reject banned users. Congregation activation requires the assigned coordinator or an admin, and only after a coordinator exists. Invitation create requires a signed-in admin or coordinator and consults coordinator membership. Invitation context, congregation access, and current-tenant resolution require a signed-in, non-banned session. Publishers server functions require a signed-in, non-banned session and then allow only the coordinator of that congregation, or a global admin. A `member` is rejected. The coordinator of an inactive congregation may maintain publishers. An archived congregation stays closed for every non-admin member, including the coordinator. Start storage routes require a session and reject banned users. Tenant files require membership of the named congregation, or a global admin. File mutations require the coordinator of that congregation, or a global admin. The coordinator of an inactive congregation may read and mutate those files before activation. Publisher members of an inactive congregation cannot use tenant files. Archived congregation tenant files stay closed for every non-admin member, including the coordinator. Avatar writes require the owner or an admin.

The web app hides congregations and users from non-admin signed-in users. The server functions still reject those callers. The rejection is shown as an access-denied page in the app shell. Anonymous visitors are redirected to sign-in.

## Secrets and sensitive fields

| Secret / field                                                                                                                   | Handling                                                                                                                                                                                  |
| -------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Email API keys, `AUTH_SECRET`, optional `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `APPLE_CLIENT_ID`, and `APPLE_CLIENT_SECRET` | Root `.dev.vars` locally; production uses a Cloudflare Worker secret from the dashboard or Wrangler. Hosting stays parked. A social provider stays off unless both of its secrets are set |
| Tenant `connection_string`                                                                                                       | Encrypted in D1 with a key derived from `AUTH_SECRET`. KV cache entries and Start function responses omit `connectionString`                                                              |
| Session tokens                                                                                                                   | D1 `session.token`                                                                                                                                                                        |
| Seed connections                                                                                                                 | `0001` inserts localhost URLs with `user:pass`. Those rows stay legacy plaintext until updated                                                                                            |
| R2 objects                                                                                                                       | Server-only `STORAGE` binding. No R2 access keys in git or the client                                                                                                                     |

Connection strings are credentials. The Worker encrypts them at rest. Dashboard and Wrangler still configure D1, KV, and R2 bindings, the required `AUTH_SECRET` Worker secret, and the optional Google and Apple Worker secrets. Those values stay out of git.

## Input and content risks

- Email templates HTML-escape user `name`, interpolated URLs, and titles before they enter the message
- Start uploads drop path segments and replace unsafe characters
- Start storage download, info, and delete stay inside `tenants/{tenantId}/files/`
- Mutating Start storage routes use `createCsrfMiddleware()`

## Multi-tenant isolation

Authenticated requests resolve the current tenant from the caller’s single congregation membership. Tenant files check that membership. Invitation create checks coordinator membership for the named congregation. Congregation records start in central D1, scoped by `tenant_id`, through the tenant-scoped data layer. Callers do not pass SQL. The layer injects the scoped `tenant_id` on every congregation read and write. Tenant-bound R2 keys (`tenants/{id}/...`) stay required so a later hybrid can move each congregation to its own database without rewriting file identity. Start avatar writes require the owner or a global `admin`. The stored tenant management role is `coordinator` and does not grant global admin operations. See [multi-tenancy.md](./multi-tenancy.md).

## Transport and browser

- Public hosting stays parked
- Session cookies are first-party on the Start origin
- Hono is gone, so there is no CORS allowlist and no second-origin API client

## Operational security

- `.dev.vars` and `.dev.vars.*` are gitignored; `.dev.vars.example` stays committed
- Wrangler `vars` hold non-secret values only. `AUTH_SECRET` is a required Worker secret. `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `APPLE_CLIENT_ID`, and `APPLE_CLIENT_SECRET` are optional Worker secrets
- CI does not scan for secrets as a dedicated job
- Dependabot reports dependency vulnerabilities. [`.github/dependabot.yml`](../../.github/dependabot.yml) configures weekly grouped version updates for npm and GitHub Actions. Dependabot alerts and Dependabot security updates are repository admin settings. CI does not run `npm audit`, and a vulnerability finding does not fail CI or block merge
- After the Node 26 and lockfile update, leftover dependency findings can remain for nested packages such as Miniflare, drizzle-kit, and esbuild. Dependabot reports those findings. Compatible upgrades that need `--force` stay out of an automatic fix
- Wrangler production IDs are placeholders, so a real production deploy is unfinished
- There is no Start `/health` route

## Minimum bar before real congregation data

1. Keep session, ban, admin, and ownership checks on every private server function and storage route
2. Keep connection strings encrypted at rest and omitted from cache and client responses
3. Scope storage keys to the caller’s tenant membership when that check exists
4. Keep a strong `AUTH_SECRET` with no weak local placeholder
5. Keep invite-only onboarding and the first-admin bootstrap
6. Escape email HTML
7. Keep cache purge deleting every written users and tenants key, including detail keys, and following KV list pagination
8. Confirm data residency for congregation personal data
9. Keep local and development environments on fake data only until that bar and residency are confirmed

Track these in [Linear team KH Hub](https://linear.app/kingdom-hall-hub/team/KH/overview).
