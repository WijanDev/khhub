# UC-AUTH-006 — Sign out

- **Status:** implemented
- **Area:** auth
- **Tickets:** KH-36, KH-9
- **Feature docs:** [docs/features/auth/sign-out.md](../../features/auth/sign-out.md)

## Actor and goal

A signed-in user ends the session and returns to the public site.

## Preconditions

- Actor has a valid session

## Main flow

1. User chooses sign out from the authenticated sidebar
2. Better Auth clears the session cookie
3. App navigates to `/`
4. `/app` routes reject the next visit

## Failure flows

- Sign-out request fails → session may remain; user stays in the shell
- Expired session → app guard already treats the user as anonymous

## Authorization

- Anonymous: no session to end
- Signed-in user: may sign out

## Acceptance tests

- [x] Sign-out control on the app shell — Start app shell
- [x] Same-origin session clear on the root Start app — the evidence on [PR 37](https://github.com/WijanDev/khhub/pull/37)

## Code references

- [`src/features/app/presentation/ui/signout.tsx`](../../../src/features/app/presentation/ui/signout.tsx)
- [`src/shared/infrastructure/lib/auth-client.ts`](../../../src/shared/infrastructure/lib/auth-client.ts)

## Test references

- [`tests/routes/guards.test.ts`](../../../tests/routes/guards.test.ts)

Status note: the current path is the Start sign-out control. The old `apps/` paths are gone.
