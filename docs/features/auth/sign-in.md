# Sign in

**Status:** implemented  
**Group:** auth  
**Use case:** [UC-AUTH-001](../../use-cases/auth/UC-AUTH-001-sign-in.md)

## Purpose

Authenticate an existing user with email and password, then send them to the app dashboard.

## Code

| Layer | Path |
| --- | --- |
| Page / route | [`apps/web/src/features/auth/presentation/pages/signin.tsx`](../../../apps/web/src/features/auth/presentation/pages/signin.tsx) and root [`src/features/auth/presentation/pages/signin.tsx`](../../../src/features/auth/presentation/pages/signin.tsx) |
| Auth layout guard | [`apps/web/src/features/auth/presentation/layout.tsx`](../../../apps/web/src/features/auth/presentation/layout.tsx) and root copy |
| Form primitives | [`apps/web/src/features/auth/presentation/ui/`](../../../apps/web/src/features/auth/presentation/ui/) |
| Client | [`apps/web/src/shared/infrastructure/lib/auth-client.ts`](../../../apps/web/src/shared/infrastructure/lib/auth-client.ts) and root [`src/shared/infrastructure/lib/auth-client.ts`](../../../src/shared/infrastructure/lib/auth-client.ts) |
| Start server route | [`src/routes/api/auth/$.ts`](../../../src/routes/api/auth/$.ts) |
| Schema | [`src/shared/types/auth.ts`](../../../src/shared/types/auth.ts) (`SignInSchema`) |
| API | [`apps/api/src/features/auth/presentation/router.ts`](../../../apps/api/src/features/auth/presentation/router.ts) → Better Auth |
| Server config | [`src/server/auth/better-auth.ts`](../../../src/server/auth/better-auth.ts) |
| Tests | [`apps/web/tests/routes/auth/signin.test.tsx`](../../../apps/web/tests/routes/auth/signin.test.tsx) |

## Behavior

- Route: `/auth/signin`
- Form: TanStack Form + `SignInSchema` (email, password 8–128)
- Submit calls `signIn.email`
- Unverified email shows [`EmailVerificationCard`](../../../apps/web/src/shared/infrastructure/ui/email-verification-card.tsx)
- Success navigates to `/app/dashboard`
- Already signed-in visitors hitting `/auth/*` are redirected to the dashboard
- On the root Start app, sign-in talks to `/api/auth` on port 3000. `apps/web` still signs in against the API origin and `/auth`

## Gaps

- No rate-limit UI
- Hono business routes do not require the session created here. Root Start storage routes require that session, reject banned users, and do not consult membership. Hono `/storage` stays open
