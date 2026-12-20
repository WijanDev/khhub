# Sign out

**Status:** implemented  
**Group:** auth  
**Use case:** [UC-AUTH-006](../../use-cases/auth/UC-AUTH-006-sign-out.md)

## Purpose

End the Better Auth session and return the user to the public site.

## Code

| Layer | Path |
| --- | --- |
| Control | [`apps/web/src/features/app/presentation/ui/signout.tsx`](../../../apps/web/src/features/app/presentation/ui/signout.tsx) and root [`src/features/app/presentation/ui/signout.tsx`](../../../src/features/app/presentation/ui/signout.tsx) |
| Sidebar host | [`apps/web/src/features/app/presentation/ui/app-sidebar.tsx`](../../../apps/web/src/features/app/presentation/ui/app-sidebar.tsx) and root copy |
| Client | [`apps/web/src/shared/infrastructure/lib/auth-client.ts`](../../../apps/web/src/shared/infrastructure/lib/auth-client.ts) (`signOut`) |
| Tests | [`apps/web/tests/routes/app.test.tsx`](../../../apps/web/tests/routes/app.test.tsx) |

## Behavior

- Available from the authenticated sidebar
- Calls `signOut`, then navigates to `/`
- Session cookie is cleared by Better Auth
- On the root Start app, sign-out posts to `/api/auth` on the same origin

## Gaps

- No “sign out everywhere” UI
