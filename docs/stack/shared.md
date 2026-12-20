# Shared contracts

Source of truth: [`src/shared`](../../src/shared).

Workspace package: [`packages/shared`](../../packages/shared) (`@khhub/shared`) is a re-export shim so the current apps can keep importing `@khhub/shared` until workspaces are deleted.

## Tools

| Tool | Role |
| --- | --- |
| Zod 4 | Runtime schemas and inferred types |
| tsup | ESM + `.d.ts` build of the shim to `dist/` |
| Vitest | Root flatten tests in `tests/shared/` and remaining package helper tests |
| TypeScript | Root `src/shared` is covered by the root `tsconfig.json`. The shim package typechecks those same files. |

Exports from `@khhub/shared`:

- `.` → types + validation helpers
- `./types`
- `./validation`

Consumers import `@khhub/shared`. Subpath imports are unused today.

## What it contains

| File | Contents |
| --- | --- |
| [`src/shared/types/common.ts`](../../src/shared/types/common.ts) | Tenant/user/connection status, membership roles, DB types, pagination, API envelope types |
| [`src/shared/types/auth.ts`](../../src/shared/types/auth.ts) | Sign-in/up, forgot/reset/change password, session user schemas. Messages are i18n keys (`validation.*`) |
| [`src/shared/types/tenant.ts`](../../src/shared/types/tenant.ts) | Tenant and connection entities; create/update payloads (snake_case request fields) |
| [`src/shared/types/user.ts`](../../src/shared/types/user.ts) | User entity aligned with Better Auth (`image`, `role`, `banned`) plus membership schemas |
| [`src/shared/validation/index.ts`](../../src/shared/validation/index.ts) | `validate`, `parse`, `safeParse`, `formatApiErrors`, re-export of `z` |

## How apps use it

- Web sign-in/sign-up import `SignInSchema` and `SignUpSchema`
- API tenants router imports create/update tenant and connection schemas
- API users router imports membership schemas and the aligned `UpdateUserSchema`

## Remaining drift

| Shared schema | Live API / Better Auth |
| --- | --- |
| `UserStatusSchema` | Leftover from migration 0001; no longer used by `UserSchema` |
| Date fields as strings | Auth timestamps are integers in D1 |
