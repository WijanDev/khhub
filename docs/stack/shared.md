# Shared contracts

Source of truth: [`src/shared`](../../src/shared).

## Tools

| Tool | Role |
| --- | --- |
| Zod 4 | Runtime schemas and inferred types |
| Vitest | Root flatten tests in `tests/shared/` |
| TypeScript | Root `src/shared` is covered by the root `tsconfig.json` |

Consumers import from `@shared` or `@/shared`.

## What it contains

| File | Contents |
| --- | --- |
| [`src/shared/types/common.ts`](../../src/shared/types/common.ts) | Tenant/user/connection status, membership roles, DB types, pagination, API envelope types |
| [`src/shared/types/roles.ts`](../../src/shared/types/roles.ts) | Global `admin` and tenant `coordinator` role identifiers, helpers, and i18n label keys |
| [`src/shared/types/auth.ts`](../../src/shared/types/auth.ts) | Sign-in/up, forgot/reset/change password, session user schemas. Messages are i18n keys (`validation.*`) |
| [`src/shared/types/tenant.ts`](../../src/shared/types/tenant.ts) | Tenant and connection entities; create/update payloads (snake_case request fields) |
| [`src/shared/types/user.ts`](../../src/shared/types/user.ts) | User entity aligned with Better Auth (`image`, `role`, `banned`) plus membership schemas |
| [`src/shared/validation/index.ts`](../../src/shared/validation/index.ts) | `validate`, `parse`, `safeParse`, `formatApiErrors`, re-export of `z` |

## How the app uses it

- Sign-in imports `SignInSchema`. Invitation acceptance imports `SignUpSchema` without email. The public signup page does not collect those fields
- Tenant server functions import create/update tenant and connection schemas
- User server functions import membership schemas and the aligned `UpdateUserSchema`

## Remaining drift

| Shared schema | Live Better Auth |
| --- | --- |
| `UserStatusSchema` | Leftover from migration 0001; no longer used by `UserSchema` |
| Date fields as strings | Auth timestamps are integers in D1 |
