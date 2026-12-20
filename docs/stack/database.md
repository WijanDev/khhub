# Database stack

## Tools

| Tool | Role |
| --- | --- |
| Cloudflare D1 | Primary SQLite database, Worker binding `DB`, database name `khhub-db` |
| Drizzle ORM `^0.45.1` | Typed queries and schema |
| Drizzle Kit `^0.31.8` | Studio / push / generate (migrations in repo are handwritten SQL) |
| Wrangler D1 migrations | Applies `apps/api/migrations/*.sql` locally or remotely |
| better-sqlite3 | Used by tests / local tooling |

Schema: [`apps/api/src/shared/infrastructure/db/schema.ts`](../../apps/api/src/shared/infrastructure/db/schema.ts).  
Client factory: [`apps/api/src/shared/infrastructure/db/index.ts`](../../apps/api/src/shared/infrastructure/db/index.ts).  
Kit config: [`apps/api/drizzle.config.ts`](../../apps/api/drizzle.config.ts).

## How it is mounted

The Worker receives `env.DB`. Use-case factories call `createDb(c.env.DB)` and pass the Drizzle instance into repositories.

Local development stores D1 under `apps/api/.wrangler/state/v3/d1/`. Drizzle Kit finds the first `.sqlite` file there unless `CLOUDFLARE_API_TOKEN` is set, in which case it uses the D1 HTTP driver.

`wrangler.json` still has `database_id: "YOUR_DATABASE_ID"`. Remote migrate/deploy cannot succeed until a real D1 id is filled in.

## Migrations

Handwritten files, applied in order:

| File | Purpose |
| --- | --- |
| [`0001_initial_schema.sql`](../../apps/api/migrations/0001_initial_schema.sql) | Original tenants, connections, users, memberships, sessions + demo seed |
| [`0002_better_auth.sql`](../../apps/api/migrations/0002_better_auth.sql) | Replaces auth tables with Better Auth schema; seeds `admin@example.com` without a password account |
| [`0003_auth_timestamps.sql`](../../apps/api/migrations/0003_auth_timestamps.sql) | Recreates auth tables with integer timestamps; **does not re-seed** the admin user |

There is no `migrations/meta/_journal.json`. `db:generate` is available but current SQL is not Drizzle Kit output.

Apply locally:

```bash
npm run db:migrate
```

## Current tables

| Table | Owner | Notes |
| --- | --- | --- |
| `tenants` | App | `name`, unique `slug`, `status`, text timestamps |
| `tenant_connections` | App | Per-tenant external DB descriptors, including plaintext `connection_string` |
| `user` | Better Auth | email, verification, `image`, `role` (`user`/`admin`), ban fields, integer timestamps |
| `session` | Better Auth | token, expiry, ip, user agent, impersonation |
| `account` | Better Auth | provider accounts and password hash |
| `verification` | Better Auth | email verify / reset tokens |
| `user_tenants` | App | membership role `owner`/`admin`/`member`/`viewer` |

Details and drift vs migrations: [../architecture/data-model.md](../architecture/data-model.md).

## Seed data that still exists after a full migrate

From `0001` only:

- Tenants `tenant-001` Acme Corp, `tenant-002` Stark Industries
- Placeholder connection strings (`postgresql://user:pass@localhost:...`)

Auth users are **not** seeded after `0003`. Accounts in a long-lived local DB come from real sign-ups.

## Multi-database intent

`tenant_connections` stores connection metadata for PostgreSQL, MySQL, SQLite, or D1. The live API only CRUDs those rows. [`tenant-repo.ts`](../../apps/api/src/features/tenants/infrastructure/persistence/tenant-repo.ts) (`TenantDbManager`) can list connections but does not open real tenant databases. Congregation data is not stored in per-tenant databases yet.
