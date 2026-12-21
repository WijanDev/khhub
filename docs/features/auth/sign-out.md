# Sign out

**Status:** implemented  
**Group:** auth  
**Use case:** [UC-AUTH-006](../../use-cases/auth/UC-AUTH-006-sign-out.md)

## Purpose

End the Better Auth session and return the user to the public site.

## Code

| Layer | Path |
| --- | --- |
| Control | [`src/features/app/presentation/ui/signout.tsx`](../../../src/features/app/presentation/ui/signout.tsx) |
| Sidebar host | [`src/features/app/presentation/ui/app-sidebar.tsx`](../../../src/features/app/presentation/ui/app-sidebar.tsx) |
| Client | [`src/shared/infrastructure/lib/auth-client.ts`](../../../src/shared/infrastructure/lib/auth-client.ts) (`signOut`) |
| Tests | [`tests/routes/guards.test.ts`](../../../tests/routes/guards.test.ts) |

## Behavior

- Available from the authenticated sidebar
- Calls `signOut`, then navigates to `/`
- Session cookie is cleared by Better Auth
- Sign-out posts to `/api/auth` on the same origin

## Gaps

- No “sign out everywhere” UI
