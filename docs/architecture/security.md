# Security architecture

This document describes the **current** posture, not the desired one. KH Hub will hold congregation personal data; the platform is not ready for that yet.

## Trust boundaries

```
Untrusted browser
    → web origin (UI guards only)
    → API origin (CORS allowlist)
        → D1 / KV / R2
        → email provider
```

Anyone who can reach the Hono API origin can still call business routes. The root Start app now protects users, tenants, connections, and cache purge with an admin server-function check, and protects storage with authenticated server routes. UI login is not a control.

## Authentication

Strengths:

- Passwords handled by Better Auth, not custom hashing in app code
- Email verification required
- Session cookies with credentialed CORS
- Reset/verify tokens stored in `verification`

Weaknesses:

- Hono `AUTH_SECRET` still falls back to a hardcoded development string. The Start Worker requires `AUTH_SECRET`
- Local `.dev.vars` still uses the example `AUTH_SECRET` placeholder
- Better Auth trusted origins omit production apex hosts
- Hono auth middleware unused on business routes
- Root Start server functions reject missing sessions, banned users, and non-admin roles
- Root Start storage routes reject missing sessions and banned users; tenant files require admin; avatar writes require the owner or an admin
- Mutating Start storage routes use `createCsrfMiddleware()` and reject a cross-origin mutation
- Banned flag unused on Hono
- Public signup with no invite and no remaining admin bootstrap

## Authorization

There is no effective authorization on Hono `/users`, `/tenants`, `/storage`, or `/cache`. The root Start server functions for users, tenants, connections, and cache purge require an admin session. Root Start storage routes require a session. Concrete Hono impacts:

- List all users, including emails and ban fields
- `PUT /users/:id` can set `role: admin` or `banned: true`
- Delete users
- Read and write tenant connection strings
- Upload/download/delete R2 objects by key
- Purge KV

The web app’s admin screens do not compensate for this.

## Secrets and sensitive fields

| Secret / field | Handling |
| --- | --- |
| Email API keys, `AUTH_SECRET` | `.dev.vars` locally; Wrangler secrets in prod |
| Tenant `connection_string` | Plaintext in D1, Hono JSON responses, and KV. Start function responses omit `connectionString` |
| Session tokens | D1 `session.token` |
| Seed connections | `0001` inserts localhost URLs with `user:pass` |

Connection strings should be treated as credentials. They are not encrypted. D1 still stores them. Hono responses still include them. Start function responses omit `connectionString`.

## Input and content risks

- Email templates interpolate user `name` into HTML without escaping
- Hono tenant upload filenames are not sanitized; Start uploads drop path segments and replace unsafe characters
- Hono storage download/delete accept arbitrary keys after the route prefix; Start download, info, and delete stay inside `tenants/{tenantId}/files/`
- Some routes skip param Zod validation (`GET /users/:id`, several tenant GETs/DELETEs)

## Multi-tenant isolation

No membership check and no current-tenant resolver. Start tenant files require admin. Start avatar writes require the owner or an admin. See [multi-tenancy.md](./multi-tenancy.md).

## Transport and browser

- Production hosts in CORS assume HTTPS on `khhub.app`
- Cookie `Domain` / `SameSite` for cross-subdomain `khhub.app` ↔ `api.khhub.app` is not configured in app code; it depends on Better Auth defaults and deploy setup
- SSR loaders that skip cookies will break as soon as APIs require a session

## Operational security

- `.dev.vars` is gitignored
- CI does not scan for secrets as a dedicated job
- Wrangler production IDs are placeholders, so a real production deploy is unfinished
- Debug logs include Better Auth 403 bodies and the web session object

## Minimum bar before real congregation data

1. Mount `requireAuth` / `requireAdmin` (or tenant-role equivalents) on every business route
2. Stop returning connection strings to unauthorized callers; encrypt or vault them
3. Scope storage keys to the caller’s tenant/user
4. Require a strong `AUTH_SECRET` with no fallback in production
5. Align CORS, trusted origins, and cookie settings for `khhub.app`
6. Replace public signup with invite-only onboarding and a real admin bootstrap
7. Escape email HTML and sanitize upload names

Track these as roadmap tickets under `roadmap/todo` and `roadmap/backlog`.
