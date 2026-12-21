# Data model

## Stores

| Store | Technology | Contents |
| --- | --- | --- |
| Primary DB | D1 `khhub-db` | Tenants, connections, Better Auth, memberships |
| Cache | KV `CACHE` | JSON read models |
| Files | R2 `khhub-storage` on the API; R2 `khhub-start-storage` on the root Start Worker | Tenant files and user avatars |

Schema source: [`src/server/db/schema.ts`](../../src/server/db/schema.ts).

## Entity relationship

```
tenants 1──* tenant_connections
tenants 1──* user_tenants *──1 user
user    1──* session
user    1──* account
verification   (standalone tokens)
```

## Tables

### `tenants`

| Column | Type | Notes |
| --- | --- | --- |
| `id` | text PK | UUID default in Drizzle |
| `name` | text | |
| `slug` | text unique | Create-only; update schema cannot change slug |
| `status` | text | `active` / `inactive` / `suspended` |
| `created_at`, `updated_at` | text | SQL `datetime('now')` |

### `tenant_connections`

| Column | Notes |
| --- | --- |
| `tenant_id` | FK cascade |
| `name` | Connection label |
| `db_type` | `postgresql` / `mysql` / `sqlite` / `d1` |
| `connection_string` | Stored in plaintext in D1. Hono responses return it. Start function responses omit it |
| `is_primary` | boolean |
| `status` | `active` / `inactive` / `error` |

Migration `0001` also has unique `(tenant_id, name)`. Drizzle schema does not declare that unique index.

### `user` (Better Auth)

Identity, email, verification, image, global `role` (`user`/`admin`), ban fields. Timestamps are integers (`mode: 'timestamp'`).

### `session`, `account`, `verification`

Standard Better Auth tables. `account.password` holds the credential hash for email/password. Sessions are opaque tokens, not JWTs.

### `user_tenants`

Membership of a user in a tenant with role `owner` / `admin` / `member` / `viewer`. Timestamps are text. Migrations `0002`/`0003` dropped the original unique `(user_id, tenant_id)` and did not restore it. Duplicate memberships are possible at the SQL level.

## Migration history and leftover seed

| Step | Effect on data |
| --- | --- |
| 0001 | Demo tenants, placeholder connections, old `users` rows |
| 0002 | Drops old users/sessions; seeds `admin-001` / `admin@example.com` without a password account |
| 0003 | Drops auth tables and memberships again; **admin seed is gone** |

After a clean migrate, the database has demo tenants and **no users**. Local databases that were used after 0003 contain real signed-up users.

## Cache model

Keys are prefixed `khhub:`. Important entries:

- `users:all`, `user:{id}`
- `tenants:all`, `tenant:{id}`, `tenant:{id}:connections`

Connection cache stores the same plaintext strings as D1.

## Object storage model

R2 is not relational. Isolation is by key prefix only. Hono download and delete accept a full key, so prefix isolation is not enforced on those routes. Start download, info, and delete stay inside `tenants/{tenantId}/files/` or `users/{userId}/avatar`. Start storage routes require a session and reject banned users. Tenant files require admin. Avatar writes require the owner or an admin. Membership is not consulted. Hono `/storage` stays open.

## Shared TypeScript model vs database

`UserSchema` in `src/shared` describes Better Auth fields `image`, `role`, and `banned`. Date fields in the shared schemas are still strings, while D1 auth timestamps are integers.

## Congregation domain

There are no tables for publishers, families, groups, meetings, territories, or reports. The current model is a generic tenant/user admin schema.
