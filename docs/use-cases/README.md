# Use cases

Behavior contracts for KH Hub. Agents write and update these files through [`.agents/use-cases.md`](../../.agents/use-cases.md).

Feature implementation notes stay in [`docs/features/`](../features/). This catalog tracks **required behavior** and test status.

## Status legend

| Status | Meaning |
| --- | --- |
| `draft` | Specified, not implemented |
| `implemented` | Code exists |
| `tested` | Acceptance tests exist |
| `partial` | Some flows exist; gaps remain |
| `deprecated` | Replaced |

## Catalog

### Auth

| ID | Use case | Status | Feature doc |
| --- | --- | --- | --- |
| [UC-AUTH-001](auth/UC-AUTH-001-sign-in.md) | Sign in with email and password | partial | [sign-in](../features/auth/sign-in.md) |
| [UC-AUTH-002](auth/UC-AUTH-002-sign-up.md) | Register a new account | partial | [sign-up](../features/auth/sign-up.md) |
| [UC-AUTH-003](auth/UC-AUTH-003-verify-email.md) | Verify email before sign-in | implemented | [email-verification](../features/auth/email-verification.md) |
| [UC-AUTH-004](auth/UC-AUTH-004-reset-password.md) | Reset a forgotten password | implemented | [reset-password](../features/auth/reset-password.md) |
| [UC-AUTH-005](auth/UC-AUTH-005-session.md) | Keep a signed-in session | partial | [session](../features/auth/session.md) |
| [UC-AUTH-006](auth/UC-AUTH-006-sign-out.md) | Sign out | implemented | [sign-out](../features/auth/sign-out.md) |

### Users and tenants

| ID | Use case | Status | Feature doc |
| --- | --- | --- | --- |
| [UC-USER-001](users/UC-USER-001-list-users.md) | List users | partial | [list-users](../features/users/list-users.md) |
| [UC-USER-002](users/UC-USER-002-delete-user.md) | Delete a user | partial | [delete-user](../features/users/delete-user.md) |
| [UC-TENANT-001](tenants/UC-TENANT-001-list-tenants.md) | List tenants | partial | [list-tenants](../features/tenants/list-tenants.md) |

### App and platform

| ID | Use case | Status | Feature doc |
| --- | --- | --- | --- |
| [UC-APP-001](app/UC-APP-001-open-authenticated-app.md) | Open the authenticated app shell | partial | [navigation](../features/app/navigation.md) |
| [UC-PLAT-001](platform/UC-PLAT-001-unify-tanstack-start.md) | Use one same-origin Start app | draft | [unify-tanstack-start](../../roadmap/unify-tanstack-start.md) |

New tickets add rows here. Do not implement a new use case that is missing from this catalog.
