# Social linking

**Status:** implemented  
**Group:** auth  
**Use case:** [UC-AUTH-009](../../use-cases/auth/UC-AUTH-009-link-social-account.md)

## Purpose

Let a person who already accepted an invitation link Google or Apple to that existing account after they sign in. Social sign-in does not create accounts. Linking is explicit. A different social email is allowed only when the safe-link checks pass.

## Code

| Layer | Path |
| --- | --- |
| Better Auth | [`src/server/auth/better-auth.ts`](../../../src/server/auth/better-auth.ts) |
| Provider config | [`src/functions/social-auth.ts`](../../../src/functions/social-auth.ts), [`src/functions/social-auth-config.ts`](../../../src/functions/social-auth-config.ts) |
| Sign-in UI | [`src/features/auth/presentation/pages/signin.tsx`](../../../src/features/auth/presentation/pages/signin.tsx) |
| Settings UI | [`src/features/settings/presentation/pages/settings.tsx`](../../../src/features/settings/presentation/pages/settings.tsx) |
| Client | [`src/shared/infrastructure/lib/auth-client.ts`](../../../src/shared/infrastructure/lib/auth-client.ts) |
| Tests | [`tests/auth/social-account-linking.test.ts`](../../../tests/auth/social-account-linking.test.ts), [`tests/routes/social-auth-ui.test.tsx`](../../../tests/routes/social-auth-ui.test.tsx), [`tests/functions/social-auth-config.test.ts`](../../../tests/functions/social-auth-config.test.ts), [`tests/browser/social-auth.browser.test.ts`](../../../tests/browser/social-auth.browser.test.ts) |

## Behavior

- Google is enabled only when `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` are set
- Apple is enabled only when `APPLE_CLIENT_ID` and `APPLE_CLIENT_SECRET` are set
- When a provider's secrets are missing, that provider's icon does not appear in Settings
- Settings shows the Google and Apple icons side by side, with accessible names for screen readers
- When Google is configured, `/auth/signin` uses the same icon-only Google control and shared `GoogleIcon` mark, with accessible name `auth.signIn.google`
- When a configured provider is already linked, Settings shows that provider as linked and hides its icon control
- Email `disableSignUp` does not close social signup. Google and Apple also set `disableSignUp: true`
- Social sign-in for a person with no linked account does not create a user
- Accounts are not linked automatically, even when the social email matches
- After password sign-in, Settings can start `linkSocial` for each configured provider
- Linking requires the same signed-in session when the provider returns
- Linking requires a provider-verified social email
- Linking is refused when that provider account is already linked to another user
- A different social email is allowed on that explicit flow. The invited account email stays unchanged
- After a successful link, that provider's sign-in opens the existing account
- A social session still needs congregation membership for tenant-scoped access. Authorization stays on the server
- Local Google redirect URI: `http://localhost:3000/api/auth/callback/google`
- Apple return URLs require HTTPS. Apple does not accept `http://localhost` as a return URL

## Gaps

- Unlinking a social provider is not offered
