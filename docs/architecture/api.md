# Server boundary architecture

## Style

- The Start app is same-origin on port 3000
- Home status, users, tenants, connections, cache purge, invitations, and congregation lifecycle use `createServerFn`
- Storage uses authenticated server routes under `/api/storage`
- Better Auth owns `/api/auth/*`
- The previous Hono client and second origin are gone
- Errors from server functions throw. Storage routes return small JSON objects (`error`)
- Cross-origin browser calls are not part of the current product

Base URL:

- Local: `http://localhost:3000`

There is no `/health` route, no cross-origin allowlist, and no second-origin API client.

## Cross-cutting server work

| Concern | Implementation |
| --- | --- |
| Validation | Zod on server-function inputs and shared schemas |
| Authn/z | Better Auth at `/api/auth`. Server functions for users, tenants, connections, cache purge, and congregation admin operations require an admin session. Congregation activation requires the assigned coordinator or an admin. Congregation access and current-tenant resolution require a signed-in, non-banned session. Invitation create requires a signed-in admin or coordinator. Invitation context requires a signed-in, non-banned session. Invitation preview and accept use a valid invitation token. Publishers server functions require a signed-in, non-banned coordinator of that congregation, or a global admin. Storage routes require a session. Tenant files require membership of the named congregation, or a global admin. The coordinator of an inactive congregation may read and mutate those files before activation. Publisher members of an inactive congregation cannot use tenant files. Archived congregation tenant files stay closed for every non-admin member, including the coordinator. Mutating storage routes use `createCsrfMiddleware()` |
| CSRF | Mutating storage routes reject a cross-origin mutation |
| UI guards | UX only. `beforeLoad` is not the data boundary |

## Surface

### Home status

| Call | Auth |
| --- | --- |
| `getHello` in [`src/functions/hello.ts`](../../src/functions/hello.ts) | Public Start server function |

### Auth (Better Auth)

`GET`/`POST /api/auth/$` — sign-in, sign-out, session, forget/reset password, verify email, Google and Apple sign-in, Google and Apple account linking, and related Better Auth endpoints. Email sign-up and social sign-up are disabled.

### Invitations

Server functions in [`src/functions/invitations.ts`](../../src/functions/invitations.ts):

| Function | Auth |
| --- | --- |
| `createInvitationFn` | Signed-in admin or coordinator |
| `getInvitationContextFn` | Signed-in session |
| `previewInvitationFn` | Public, valid token |
| `acceptInvitationFn` | Public, valid token |

### Users

Server functions in [`src/functions/users.ts`](../../src/functions/users.ts):

| Function | Notes |
| --- | --- |
| `listUsers` | Cached full user rows; admin session |
| `getUser` | User plus tenants |
| `updateUser` | name, image, role, banned |
| `deleteUser` | Deletes user, sends email. Cannot delete the current coordinator until `replaceCoordinatorFn` assigns a successor in the same operation |
| `addUserToTenant` | Add membership. Cannot assign `coordinator` |
| `updateUserRole` | Change membership role. Cannot promote to `coordinator` or demote the current coordinator |
| `removeUserFromTenant` | Remove membership. Cannot remove the current coordinator |
| `purgeUsersCache` | Users cache purge |

### Tenants

Server functions in [`src/functions/tenants.ts`](../../src/functions/tenants.ts): list, get, create, update, and connection CRUD. `updateTenant` may change the name and cannot change lifecycle status. `deleteTenant` rejects deletion because congregations are archived, not deleted. Create/update bodies use snake_case (`db_type`, `connection_string`, `is_primary`). Responses omit `connectionString`. Stored strings are encrypted at rest.

### Congregations

Server functions in [`src/functions/congregations.ts`](../../src/functions/congregations.ts):

| Function | Auth |
| --- | --- |
| `createCongregationFn`, `updateCongregationFn`, `archiveCongregationFn`, `markCongregationElderFn`, `assignCoordinatorFn`, `listCongregationMembersFn`, `listCongregationsFn` | Admin session. Assigning the coordinator requires the elder mark |
| `activateCongregationFn`, `replaceCoordinatorFn`, `listOwnCongregationMembersFn` | Signed-in session; coordinator or admin rules in the domain. Replacement requires an elder successor |
| `getCongregationAccessFn` | Signed-in, not banned |
| `getCurrentTenantFn` | Signed-in, not banned. Returns the caller’s current congregation |

### Publishers

Server functions in [`src/functions/publishers.ts`](../../src/functions/publishers.ts):

| Function | Auth |
| --- | --- |
| `listPublishersFn`, `createPublisherFn`, `updatePublisherFn`, `markPublisherInactiveFn`, `linkPublisherLoginFn`, `unlinkPublisherLoginFn`, `listPublisherLoginsFn` | Signed-in, not banned. Domain allows the coordinator of that congregation, or a global admin. A `member` is rejected. Inactive congregation: coordinator allowed. Archived congregation: closed for every non-admin member, including the coordinator |

### Storage

Session required:

| Method | Path | Auth |
| --- | --- | --- |
| GET | `/api/storage/tenants/:tenantId/files` | Member of that active congregation, coordinator of that inactive congregation, or admin. Closed for publisher members of an inactive congregation and for every non-admin member of an archived congregation |
| POST | `/api/storage/tenants/:tenantId/files` | Coordinator of that inactive or active congregation, or admin. Closed for every non-admin member of an archived congregation |
| GET | `/api/storage/tenants/:tenantId/files/info/*` | Member of that active congregation, coordinator of that inactive congregation, or admin. Closed for publisher members of an inactive congregation and for every non-admin member of an archived congregation |
| GET | `/api/storage/tenants/:tenantId/files/*` | Member of that active congregation, coordinator of that inactive congregation, or admin. Closed for publisher members of an inactive congregation and for every non-admin member of an archived congregation |
| DELETE | `/api/storage/tenants/:tenantId/files/*` | Coordinator of that inactive or active congregation, or admin. Closed for every non-admin member of an archived congregation |
| GET | `/api/storage/users/:userId/avatar` | Signed-in, not banned |
| POST/DELETE | `/api/storage/users/:userId/avatar` | Owner or admin |

### Cache

Admin server functions in [`src/functions/cache.ts`](../../src/functions/cache.ts): `purgeCache` and `purgeCacheByType` (`users` \| `tenants` \| `sessions`).

## Versioning

There is no `/v1` prefix and no API version header. Compatibility is the same Start app.
