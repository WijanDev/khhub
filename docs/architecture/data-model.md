# Data model

## Stores

| Store      | Technology               | Contents                                                                                                                                                   |
| ---------- | ------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Primary DB | D1 `khhub-start-db`      | Control plane: tenants, connections, Better Auth, memberships. Congregation reads and writes go through the tenant-scoped data layer, bound by `tenant_id` |
| Cache      | KV `CACHE`               | JSON read models                                                                                                                                           |
| Files      | R2 `khhub-start-storage` | Tenant files and user avatars                                                                                                                              |

Schema source: [`src/server/db/schema.ts`](../../src/server/db/schema.ts).

## Entity relationship

```
tenants 1──* tenant_connections
tenants 1──* user_tenants *──1 user
user    1──* session
user    1──* account
user    1──* invitations
tenants 1──* invitations
tenants 1──* publishers
user    1──o publishers
verification   (standalone tokens)
```

## Tables

### `tenants`

| Column                     | Type        | Notes                                                                                     |
| -------------------------- | ----------- | ----------------------------------------------------------------------------------------- |
| `id`                       | text PK     | UUID default in Drizzle                                                                   |
| `name`                     | text        |                                                                                           |
| `slug`                     | text unique | Create-only; update schema cannot change slug                                             |
| `status`                   | text        | `active` / `inactive` / `suspended` / `archived`. New congregations default to `inactive` |
| `created_at`, `updated_at` | text        | SQL `datetime('now')`                                                                     |

### `tenant_connections`

| Column              | Notes                                                                                                                                                      |
| ------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `tenant_id`         | FK cascade                                                                                                                                                 |
| `name`              | Connection label                                                                                                                                           |
| `db_type`           | `postgresql` / `mysql` / `sqlite` / `d1`                                                                                                                   |
| `connection_string` | Encrypted in D1 with a key derived from `AUTH_SECRET`. Seed rows from `0001` remain legacy plaintext until updated. KV and Start responses omit the string |
| `is_primary`        | boolean                                                                                                                                                    |
| `status`            | `active` / `inactive` / `error`                                                                                                                            |

Migration `0001` also has unique `(tenant_id, name)`. Drizzle schema does not declare that unique index.

### `user` (Better Auth)

Identity, email, verification, image, global `role` (`user`/`admin`), ban fields, optional `language` (`es` / `en` / `ca`). Timestamps are integers (`mode: 'timestamp'`).

### `session`, `account`, `verification`

Standard Better Auth tables. `account.password` holds the credential hash for email/password. `account.id_token` stores an optional provider ID token. Sessions are opaque tokens, not JWTs.

### `user_tenants`

Membership of a user in a tenant with role `owner` / `coordinator` / `member` / `viewer`. The stored tenant management identifier is `coordinator`. Spanish UI shows «coordinador»; English UI shows «coordinator». Global `user.role` stays `user` / `admin`. `is_elder` is a minimal integer mark, default `0`. Assigning or replacing the coordinator requires that mark. Accepting a coordinator invitation stores `is_elder = 1`. Timestamps are text. A unique index on `user_id` keeps one congregation membership per person. A partial unique index keeps at most one `coordinator` per congregation.

### `invitations`

Pending invite for one email and one congregation. `token_hash` stores a SHA-256 hash of the accept token. `membership_role` is `member` or `coordinator`. Status is `pending`, `accepted`, or `revoked`.

### `publishers`

Congregation publisher records. Required `display_name`; optional `email`, `phone`, `notes`, and `linked_user_id`; `tenant_id`; `status` `active` or `inactive`; text timestamps. A unique partial index keeps at most one publisher per linked login.

## Migration history and leftover seed

| Step | Effect on data                                                                                                                |
| ---- | ----------------------------------------------------------------------------------------------------------------------------- |
| 0001 | Demo tenants, placeholder connections, old `users` rows                                                                       |
| 0002 | Drops old users/sessions; seeds `admin-001` / `admin@example.com` without a password account                                  |
| 0003 | Drops auth tables and memberships again; **admin seed is gone**                                                               |
| 0004 | Adds optional `account.id_token` for Better Auth 1.7 schema validation                                                        |
| 0005 | Recreates `user_tenants` so membership `admin` becomes stored `coordinator`. Global `user.role` stays `user` / `admin`        |
| 0006 | Converts a leftover stored `coordinador` identifier to `coordinator`                                                          |
| 0007 | Adds `invitations` and a unique congregation membership per user                                                              |
| 0008 | Adds archived congregation status, defaults new congregations to inactive, and keeps at most one coordinator per congregation |
| 0009 | Adds `user_tenants.is_elder` and marks existing coordinators as elders                                                        |
| 0010 | Adds nullable `user.language` for account-mail localization                                                                   |
| 0011 | Adds congregation `publishers` records with optional login link                                                               |

After a clean migrate, the database has demo tenants and **no users**. Local databases that were used after 0003 may contain earlier accounts. Create the first admin with `npm run bootstrap:admin`. New accounts come from invitations.

## Cache model

Keys are prefixed `khhub:`. Important entries:

- `users:all`, `user:{id}`
- `tenants:all`, `tenant:{id}`, `tenant:{id}:connections`

Tenant detail and connection cache entries omit `connectionString`.

## Object storage model

R2 is not relational. Isolation is by key prefix and congregation membership. Start download, info, and delete stay inside `tenants/{tenantId}/files/` or `users/{userId}/avatar`. Start storage routes require a session and reject banned users. Tenant files require membership of that congregation, or a global admin. File mutations require the coordinator of that congregation, or a global admin. The coordinator of an inactive congregation may read and mutate those files before activation. Publisher members of an inactive congregation cannot use tenant files. Archived congregation tenant files stay closed for every non-admin member, including the coordinator. Avatar writes require the owner or an admin.

## Shared TypeScript model vs database

`UserSchema` in `src/shared` describes Better Auth fields `image`, `role`, and `banned`. Date fields in the shared schemas are still strings, while D1 auth timestamps are integers.

## Congregation domain

Product scope: one tenant is one congregation. Publishers are congregation records. A login user may link to a publisher. Not every publisher has an account. The product includes publishers, families, groups, meetings, territories, field service reports, and assignments.

The `publishers` table stores congregation publisher records: required display name; optional email, phone, notes, and linked user id; `tenant_id`; `active` or `inactive`; and timestamps. There are no tables yet for families, groups, meetings, territories, field service reports, or assignments. Each congregation module adds the tables that module needs. Congregation reads and writes go through the tenant-scoped data layer on central D1 `khhub-start-db`, bound by `tenant_id`. A later hybrid keeps that D1 as the control plane and gives each congregation its own database. Migration stays bounded if `tenant_id`, the access layer, and tenant-bound R2 keys are kept from the start.
