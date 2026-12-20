# Shared package

Package: [`packages/shared`](../../packages/shared) (`@khhub/shared`).

## Tools

| Tool | Role |
| --- | --- |
| Zod 4 | Runtime schemas and inferred types |
| tsup | ESM + `.d.ts` build to `dist/` |
| Vitest | Helper tests |
| TypeScript | Standalone `tsconfig.json` (does not extend the repo base) |

Exports:

- `.` → types + validation helpers
- `./types`
- `./validation`

Consumers import `@khhub/shared`. Subpath imports are unused today.

## What it contains

| File | Contents |
| --- | --- |
| [`src/types/common.ts`](../../packages/shared/src/types/common.ts) | Tenant/user/connection status, membership roles, DB types, pagination, API envelope types |
| [`src/types/auth.ts`](../../packages/shared/src/types/auth.ts) | Sign-in/up, forgot/reset/change password, session user schemas. Messages are i18n keys (`validation.*`) |
| [`src/types/tenant.ts`](../../packages/shared/src/types/tenant.ts) | Tenant and connection entities; create/update payloads (snake_case request fields) |
| [`src/types/user.ts`](../../packages/shared/src/types/user.ts) | User entity still shaped like the pre-Better-Auth model (`avatarUrl`, `status`) plus membership schemas |
| [`src/validation/index.ts`](../../packages/shared/src/validation/index.ts) | `validate`, `parse`, `safeParse`, `formatApiErrors`, re-export of `z` |

## How apps use it

- Web sign-in/sign-up import `SignInSchema` and `SignUpSchema`
- API tenants router imports create/update tenant and connection schemas
- API users router imports membership schemas, but user update uses a **local** `UpdateUserApiSchema` (`image`, `role`, `banned`) because `UserSchema` is stale

## Drift to be aware of

| Shared schema | Live API / Better Auth |
| --- | --- |
| `UserSchema.avatarUrl`, `status` | `user.image`, `role`, `banned` |
| `UserStatusSchema` | Leftover from migration 0001 |
| `UpdateUserSchema.avatar_url` | API accepts `image` |
| Date fields as strings | Auth timestamps are integers in D1 |

Until those schemas are updated, treat `@khhub/shared` user types as incomplete for admin user APIs.
