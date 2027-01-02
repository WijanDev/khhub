# Sign in

**Status:** implemented  
**Group:** auth  
**Use case:** [UC-AUTH-001](../../use-cases/auth/UC-AUTH-001-sign-in.md)

## Purpose

Authenticate an existing user with email and password, then send them to the app dashboard.

## Code

| Layer | Path |
| --- | --- |
| Page / route | [`src/features/auth/presentation/pages/signin.tsx`](../../../src/features/auth/presentation/pages/signin.tsx) |
| Auth layout guard | [`src/features/auth/presentation/layout.tsx`](../../../src/features/auth/presentation/layout.tsx) |
| Form primitives | [`src/features/auth/presentation/ui/`](../../../src/features/auth/presentation/ui/) |
| Client | [`src/shared/infrastructure/lib/auth-client.ts`](../../../src/shared/infrastructure/lib/auth-client.ts) |
| Start server route | [`src/routes/api/auth/$.ts`](../../../src/routes/api/auth/$.ts) |
| Schema | [`src/shared/types/auth.ts`](../../../src/shared/types/auth.ts) (`SignInSchema`) |
| Server config | [`src/server/auth/better-auth.ts`](../../../src/server/auth/better-auth.ts) |
| Tests | [`tests/routes/pages.test.tsx`](../../../tests/routes/pages.test.tsx), [`tests/auth/same-origin-better-auth.test.ts`](../../../tests/auth/same-origin-better-auth.test.ts), [`tests/routes/social-auth-ui.test.tsx`](../../../tests/routes/social-auth-ui.test.tsx), [`tests/routes/guards.test.ts`](../../../tests/routes/guards.test.ts), [`tests/browser/kh-86-auth-redirect.browser.test.ts`](../../../tests/browser/kh-86-auth-redirect.browser.test.ts) |

## Behavior

- Route: `/auth/signin`
- The form sits on a solid paper auth card in the shared light style, with visible keyboard focus on the fields and buttons
- Form: TanStack Form + `SignInSchema` (email, password 8–128)
- Submit calls `signIn.email`
- Unverified email shows [`EmailVerificationCard`](../../../src/shared/infrastructure/ui/email-verification-card.tsx)
- Success navigates to `/app/dashboard`
- When Google is configured, the page offers an icon-only Google sign-in control for an account that was already linked. The control matches the Settings Google button: shared `Button` `variant="outline"` `size="icon"`, the shared `GoogleIcon` mark, accessible name `auth.signIn.google`, and no visible label text
- When Apple is configured, the page also offers Apple sign-in as the current full-width text button for an account that was already linked
- The invite-only sentence and `auth.signIn.socialHint` stay on the page
- Social sign-in does not create an account and does not auto-link a matching email
- Already signed-in visitors hitting `/auth/signin`, `/auth/signup`, `/auth/invite`, `/auth/forgot-password`, `/auth/reset-password`, or `/auth/verify-email` are redirected to `/app/dashboard`
- A signed-out visitor still sees those auth pages
- Sign-in talks to `/api/auth` on port 3000

## Gaps

- No rate-limit UI
- Storage routes require the session created here and reject banned users. Tenant files also require membership of the named congregation, or a global admin
