# Database stack

## Tools

| Tool                       | Role                                                                                     |
| -------------------------- | ---------------------------------------------------------------------------------------- |
| Cloudflare D1              | Primary SQLite database, Worker binding `DB`, database name `khhub-start-db`             |
| Drizzle ORM `^0.45.4`      | Typed queries and schema                                                                 |
| Drizzle Kit `^0.31.11`     | Studio / generate (migrations in repo are handwritten SQL)                               |
| `@libsql/client` `^0.18.0` | Development SQLite driver so `db:studio` can open the local Miniflare file after `npm i` |
| Wrangler D1 migrations     | Applies root `migrations/*.sql` locally                                                  |

Schema: [`src/server/db/schema.ts`](../../src/server/db/schema.ts).  
Client factory: [`src/server/db/index.ts`](../../src/server/db/index.ts).  
Kit config: [`drizzle.config.ts`](../../drizzle.config.ts).

## How it is mounted

The Worker receives `env.DB`. Use-case factories call `createDb(env.DB)` and pass the Drizzle instance into repositories.

Local development stores D1 under root `.wrangler/state/v3/d1/` for `khhub-start-db`. Drizzle Kit finds the first `.sqlite` file there. Plugin 2 would otherwise persist under `.cloudflare/state`; `vite.config.ts` sets `persistState` to `.wrangler/state` so migrate, studio, and the running Worker share that database.

`npm run db:studio` uses Drizzle Kit against that local SQLite file. Drizzle Kit 0.31.11 needs `@libsql/client` or `better-sqlite3` to open it. `npm i` installs `@libsql/client` as a development dependency because those packages are optional peers of `drizzle-orm`. The Worker still uses `drizzle-orm/d1` against the D1 binding. This driver is only for Drizzle Kit on a developer machine.

## Migrations

Handwritten files, applied in order:

| File                                                                          | Purpose                                                                                                                       |
| ----------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| [`0001_initial_schema.sql`](../../migrations/0001_initial_schema.sql)         | Original tenants, connections, users, memberships, sessions + demo seed                                                       |
| [`0002_better_auth.sql`](../../migrations/0002_better_auth.sql)               | Replaces auth tables with Better Auth schema; seeds `admin@example.com` without a password account                            |
| [`0003_auth_timestamps.sql`](../../migrations/0003_auth_timestamps.sql)       | Recreates auth tables with integer timestamps; **does not re-seed** the admin user                                            |
| [`0004_account_id_token.sql`](../../migrations/0004_account_id_token.sql)     | Adds optional `account.id_token` required by Better Auth 1.7 schema validation                                                |
| [`0005_tenant_coordinador.sql`](../../migrations/0005_tenant_coordinador.sql) | Recreates `user_tenants` and stores the tenant management role as `coordinator`                                               |
| [`0006_tenant_coordinator.sql`](../../migrations/0006_tenant_coordinator.sql) | Converts a leftover stored `coordinador` identifier to `coordinator`                                                          |
| [`0007_invitations.sql`](../../migrations/0007_invitations.sql)               | Adds hashed invitation records and one congregation membership per user                                                       |
| [`0008_congregation_admin.sql`](../../migrations/0008_congregation_admin.sql) | Adds archived congregation status, defaults new congregations to inactive, and keeps at most one coordinator per congregation |
| [`0009_congregation_elder.sql`](../../migrations/0009_congregation_elder.sql) | Adds `user_tenants.is_elder` and marks existing coordinators as elders                                                        |
| [`0010_user_language.sql`](../../migrations/0010_user_language.sql)           | Adds nullable `user.language` (`es` / `en` / `ca`) for account mail                                                           |
| [`0011_publishers.sql`](../../migrations/0011_publishers.sql)                 | Adds congregation publisher records with an optional linked login                                                             |

There is no `migrations/meta/_journal.json`. `db:generate` is available but current SQL is not Drizzle Kit output.

Apply locally with Wrangler raw SQL. `db:migrate` and `db:migrate:start` stay `wrangler d1 migrations apply khhub-start-db --local`. They do not use Drizzle Kit.

```bash
npm run db:migrate
```

## Current tables

| Table                | Owner       | Notes                                                                                                                                                                                                                                               |
| -------------------- | ----------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `tenants`            | App         | `name`, unique `slug`, `status`, text timestamps                                                                                                                                                                                                    |
| `tenant_connections` | App         | Per-tenant external DB descriptors. New `connection_string` values are encrypted at rest                                                                                                                                                            |
| `user`               | Better Auth | email, verification, `image`, `role` (`user`/`admin`), ban fields, optional `language`, integer timestamps                                                                                                                                          |
| `session`            | Better Auth | token, expiry, ip, user agent, impersonation                                                                                                                                                                                                        |
| `account`            | Better Auth | provider accounts, optional `id_token`, and password hash                                                                                                                                                                                           |
| `verification`       | Better Auth | email verify / reset tokens                                                                                                                                                                                                                         |
| `user_tenants`       | App         | membership role `owner`/`coordinator`/`member`/`viewer`. Tenant management is stored as `coordinator`. `is_elder` is the minimal elder mark used to assign or replace the coordinator. Global `admin` stays on `user.role`. One membership per user |
| `invitations`        | App         | hashed invite token, congregation, membership role, expiry                                                                                                                                                                                          |
| `publishers`         | App         | congregation publisher records: display name, optional email/phone/notes/linked login, `tenant_id`, `active`/`inactive`, timestamps                                                                                                                 |

Details and drift vs migrations: [../architecture/data-model.md](../architecture/data-model.md).

## Seed data that still exists after a full migrate

From `0001` only:

- Tenants `tenant-001` Acme Corp, `tenant-002` Stark Industries
- Placeholder connection strings (`postgresql://user:pass@localhost:...`). These seed rows stay legacy plaintext until rewritten

Auth users are **not** seeded after `0003`. Accounts in a long-lived local DB come from invitations or earlier sign-ups. The first admin comes from `npm run bootstrap:admin`.

## Congregation data and leftover connection metadata

Congregation reads and writes go through the tenant-scoped data layer in [`src/server/tenancy/tenant-data.ts`](../../src/server/tenancy/tenant-data.ts) on `khhub-start-db`, bound by `tenant_id`. The publishers module owns the `publishers` table. Each remaining congregation module will add the tables that module needs. A later hybrid keeps this D1 as the control plane and gives each congregation its own database. Migration stays bounded if `tenant_id`, the access layer, and tenant-bound R2 keys are kept from the start.

`tenant_connections` stores leftover connection metadata for PostgreSQL, MySQL, SQLite, or D1. The live app only CRUDs those rows. [`tenant-repo.ts`](../../src/server/tenants/infrastructure/persistence/tenant-repo.ts) (`TenantDbManager`) can list connections but does not open tenant databases.
