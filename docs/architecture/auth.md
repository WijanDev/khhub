# Authentication and authorization architecture

## Intended model

- Browser users authenticate with email and password. After invitation acceptance and sign-in, they can link Google or Apple and later sign in with that linked provider
- Better Auth issues a same-origin session cookie
- Email must be verified before password sign-in succeeds
- Global role is `user` or `admin` (Better Auth admin plugin). The global application administrator stays `admin`
- Tenant membership role is `owner` / `coordinator` / `member` / `viewer` on `user_tenants`. The stored tenant management identifier is English `coordinator`. It is not stored as `admin`, administrador, or `coordinador`. `is_elder` is the minimal elder mark required to assign or replace the coordinator
- Role labels are translatable. Spanish shows `coordinator` as «coordinador». English shows «coordinator»
- A `coordinator` manages only the congregation/tenant of that membership. That tenant role does not grant global application administration
- The web app hides `/app` from anonymous visitors
- The congregation product is invite-only. A global admin can invite anyone. A coordinator invites publishers to the assigned congregation. The first admin comes from the local admin bootstrap
- Publishers are congregation records. A login may link to a publisher. Not every publisher has an account. A coordinator can invite a publisher, including an elder or a responsible person invited as publisher

## Actual request path

```
Start sign-in form
  → authClient.signIn.email
  → POST /api/auth/sign-in/email on the same origin
  → Better Auth checks account password + emailVerified
  → first-party session cookie
```

Password reset and verification emails contain links back to the Start app (`WEB_APP_URL` + token query). Local `WEB_APP_URL` is `http://localhost:3000`.

## Web guards

| Guard | File | Behavior |
| --- | --- | --- |
| App | [`src/features/app/presentation/layout.tsx`](../../src/features/app/presentation/layout.tsx) | No session → redirect sign-in |
| Auth pages | [`src/features/auth/presentation/layout.tsx`](../../src/features/auth/presentation/layout.tsx) | Session present → redirect dashboard, except `/auth/invite`. The loader forwards SSR cookies |

These guards are **UI-only**. Start server functions and storage routes load the session themselves. A signed-in non-admin who opens an admin page sees the access-denied page in the app shell. That page explains the missing permission and links home and to the dashboard. It does not replace the server check.

## Server checks

| Boundary | Behavior |
| --- | --- |
| Users, tenants, connections, cache purge | Global `admin` session required; banned users rejected |
| Invitation create | Signed-in, not banned. Admin may invite anyone. Coordinator may invite publishers only to the assigned congregation |
| Invitation context | Signed-in, not banned |
| Invitation preview and accept | Valid invitation token |
| Current tenant | Signed-in, not banned |
| Publishers | Signed-in, not banned. Coordinator of that congregation, or global admin. Member rejected |
| Storage routes | Session required; banned users rejected |
| Tenant files | Membership of the named congregation, or global `admin`. Mutations require the coordinator or global `admin`. The coordinator of an inactive congregation may read and mutate those files before activation. Publisher members of an inactive congregation cannot use tenant files. Archived congregation tenant files stay closed for every non-admin member, including the coordinator |
| Avatar writes | Owner or global `admin` |
| Avatar reads | Any signed-in non-banned user |
| Home hello | Public |

Invitation create consults coordinator membership. Current-tenant resolution and tenant files consult membership, including a global admin who belongs to a congregation. Global admin APIs still require the global `admin` role. Membership does not grant that global module. UI `beforeLoad` is not the control. A coordinator who is not a global `admin` is rejected from those global operations.

## Origins and cookies

The Start Worker is same-origin on port 3000. Hono is gone, so there is no CORS allowlist. Better Auth `baseURL` uses the Start origin (`WEB_APP_URL`, local `http://localhost:3000`). `trustedOrigins` includes that Start origin. When Apple is configured, `trustedOrigins` also includes `https://appleid.apple.com` so the Apple `form_post` callback is accepted. Session cookies stay first-party on the Start origin: `HttpOnly`, `SameSite=Lax`, and `Secure` when `ENVIRONMENT` is `production`. `getStartAuth()` refuses a missing, short, or placeholder `AUTH_SECRET`. Parked production hosts are not a live deploy path.

## Account lifecycle

| Step | Implementation |
| --- | --- |
| Register | Invite-only. Public `/auth/signup` does not create an account. Acceptance is `/auth/invite?token=` |
| Verify email | Token link → `/auth/verify-email` |
| Sign in | Blocked until verified. Google or Apple sign-in works only for an already linked account |
| Link Google or Apple | Settings, signed-in Better Auth `linkSocial`. Explicit, same session, verified social email, provider account not linked to another user. The Google and Apple icons sit side by side. A provider's icon is hidden when that provider's secrets are missing |
| Reset password | Email link → `/auth/reset-password?token=` |
| Change password | Settings, signed-in Better Auth `changePassword` |
| Update profile name | Settings, signed-in Better Auth `updateUser` |
| Delete own account | Settings, Better Auth `deleteUser`. Blocked for the current coordinator and the last global admin |
| Bootstrap admin | `npm run bootstrap:admin` creates the first verified admin on local D1. Invitation acceptance creates `role: user` |
| Ban / impersonate | Users page can ban. Server functions and storage routes reject banned users. Impersonate has no route |

## Authorization matrix (today)

| Action | UI | Server |
| --- | --- | --- |
| Open `/app` | Session required | n/a |
| List/update/delete users | Any signed-in UI user | Admin session |
| Promote `role` to `admin` or ban | Users page | Admin session |
| Congregation create, edit, archive, coordinator | `/app/tenants` | Admin session |
| Congregation activation | `/app/congregation` | Assigned coordinator or admin; coordinator required |
| Mark elder | `/app/tenants` | Admin session |
| Change coordinator | `/app/tenants` or `/app/congregation` | Current coordinator or admin; successor is an elder of the same congregation |
| Congregation waiting state | `/app/congregation` | Signed-in member of that congregation. A global admin whose congregation is inactive does not see the waiting screen |
| Create invitation | `/app/invitations` | Signed-in admin or coordinator; banned users rejected |
| Invitation context | `/app/invitations` | Signed-in, not banned |
| Preview or accept invitation | `/auth/invite` | Valid invitation token |
| Current tenant | Dashboard | Signed-in, not banned |
| List and maintain publishers, link or unlink a login | `/app/publishers` | Coordinator of that congregation, or global admin. Member rejected. Inactive coordinator allowed. Archived closed for non-admin members |
| Update own name, password, or delete own account | Settings | Signed-in Better Auth session. Self-delete rejects the current coordinator and the last global admin |
| Storage read/write | No UI | Session required; banned users rejected; tenant files require membership of that congregation or a global admin; file mutations require the coordinator or a global admin; the coordinator of an inactive congregation may use those files before activation; publisher members of an inactive congregation cannot; archived congregation files stay closed for every non-admin member, including the coordinator; avatar writes require the owner or an admin |
| Cache purge | Users page button | Admin session |

Remaining gaps stay on their own tickets. See [security.md](./security.md).
