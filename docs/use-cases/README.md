# Use cases

Product documentation for required KH Hub behavior. Agents write and update these files through [`.agents/use-cases.md`](../../.agents/use-cases.md). Name each file by use-case name. Do not name these files by ticket id.

Feature implementation notes stay in [`docs/features/`](../features/). This catalog tracks **required behavior** and test status. The live ticket contract is the Linear issue.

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
| [UC-AUTH-002](auth/UC-AUTH-002-sign-up.md) | Register a new account | deprecated | [sign-up](../features/auth/sign-up.md) |
| [UC-AUTH-008](auth/UC-AUTH-008-invite-only-onboarding.md) | Invite a person and accept the invitation | tested | [invitations](../features/auth/invitations.md) |
| [UC-AUTH-009](auth/UC-AUTH-009-link-social-account.md) | Link Google or Apple to an invited account | tested | [social linking](../features/auth/social-linking.md) |
| [UC-AUTH-003](auth/UC-AUTH-003-verify-email.md) | Verify email before sign-in | implemented | [email-verification](../features/auth/email-verification.md) |
| [UC-AUTH-004](auth/UC-AUTH-004-reset-password.md) | Reset a forgotten password | implemented | [reset-password](../features/auth/reset-password.md) |
| [UC-AUTH-005](auth/UC-AUTH-005-session.md) | Keep a signed-in session | partial | [session](../features/auth/session.md) |
| [UC-AUTH-006](auth/UC-AUTH-006-sign-out.md) | Sign out | implemented | [sign-out](../features/auth/sign-out.md) |
| [UC-AUTH-007](auth/UC-AUTH-007-bootstrap-admin.md) | Bootstrap the first admin | tested | [admin-bootstrap](../features/auth/admin-bootstrap.md) |

### Users and tenants

| ID | Use case | Status | Feature doc |
| --- | --- | --- | --- |
| [UC-USER-001](users/UC-USER-001-list-users.md) | List users | partial | [list-users](../features/users/list-users.md) |
| [UC-USER-002](users/UC-USER-002-delete-user.md) | Delete a user | partial | [delete-user](../features/users/delete-user.md) |
| [UC-TENANT-001](tenants/UC-TENANT-001-list-tenants.md) | List tenants | partial | [list-tenants](../features/tenants/list-tenants.md) |
| [UC-TENANT-002](tenants/UC-TENANT-002-resolve-current-tenant.md) | Resolve the current tenant and enforce membership | tested | [current tenant](../features/tenants/current-tenant.md) |
| [UC-ADMIN-001](admin/UC-ADMIN-001-global-admin-module.md) | Manage congregations and global accounts | tested | [global admin module](../features/admin/global-admin-module.md) |

### Publishers

| ID | Use case | Status | Feature doc |
| --- | --- | --- | --- |
| [UC-PUBLISHER-001](publishers/UC-PUBLISHER-001-list-and-maintain-publishers.md) | List and maintain publishers | tested | [publishers](../features/publishers/publishers.md) |
| [UC-PUBLISHER-002](publishers/UC-PUBLISHER-002-link-a-login-to-a-publisher.md) | Link a login to a publisher | tested | [publishers](../features/publishers/publishers.md) |

### App and platform

| ID | Use case | Status | Feature doc |
| --- | --- | --- | --- |
| [UC-APP-001](app/UC-APP-001-open-authenticated-app.md) | Open the authenticated app shell | partial | [navigation](../features/app/navigation.md) |
| [UC-PLAT-001](platform/UC-PLAT-001-unify-tanstack-start.md) | Use one same-origin Start app | implemented | [unify-tanstack-start](../../roadmap/unify-tanstack-start.md) |

New behavior adds a named row here when product documentation is needed. Do not implement new behavior without a confirmed Linear contract.
