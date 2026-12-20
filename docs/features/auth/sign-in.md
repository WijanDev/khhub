# Sign in

**Status:** implemented  
**Group:** auth  
**Use case:** [UC-AUTH-001](../../use-cases/auth/UC-AUTH-001-sign-in.md)

## Purpose

Authenticate an existing user with email and password, then send them to the app dashboard.

## Code

| Layer | Path |
| --- | --- |
| Page / route | [`apps/web/src/features/auth/presentation/pages/signin.tsx`](../../../apps/web/src/features/auth/presentation/pages/signin.tsx) |
| Auth layout guard | [`apps/web/src/features/auth/presentation/layout.tsx`](../../../apps/web/src/features/auth/presentation/layout.tsx) |
| Form primitives | [`apps/web/src/features/auth/presentation/ui/`](../../../apps/web/src/features/auth/presentation/ui/) |
| Client | [`apps/web/src/shared/infrastructure/lib/auth-client.ts`](../../../apps/web/src/shared/infrastructure/lib/auth-client.ts) |
| Schema | [`packages/shared/src/types/auth.ts`](../../../packages/shared/src/types/auth.ts) (`SignInSchema`) |
| API | [`apps/api/src/features/auth/presentation/router.ts`](../../../apps/api/src/features/auth/presentation/router.ts) → Better Auth |
| Server config | [`apps/api/src/features/auth/infrastructure/better-auth.ts`](../../../apps/api/src/features/auth/infrastructure/better-auth.ts) |
| Tests | [`apps/web/tests/routes/auth/signin.test.tsx`](../../../apps/web/tests/routes/auth/signin.test.tsx) |

## Behavior

- Route: `/auth/signin`
- Form: TanStack Form + `SignInSchema` (email, password 8–128)
- Submit calls `signIn.email`
- Unverified email shows [`EmailVerificationCard`](../../../apps/web/src/shared/infrastructure/ui/email-verification-card.tsx)
- Success navigates to `/app/dashboard`
- Already signed-in visitors hitting `/auth/*` are redirected to the dashboard

## Gaps

- No rate-limit UI
- API business routes do not require the session created here
