# Settings

**Status:** implemented  
**Group:** app

## Purpose

Let the signed-in user manage profile name, language, password, Google or Apple linking, and account deletion.

## Code

| Layer | Path |
| --- | --- |
| Page | [`src/features/settings/presentation/pages/settings.tsx`](../../../src/features/settings/presentation/pages/settings.tsx) |
| Google mark | [`src/shared/infrastructure/ui/google-icon.tsx`](../../../src/shared/infrastructure/ui/google-icon.tsx) |
| Routing | [`src/routes/app.settings.tsx`](../../../src/routes/app.settings.tsx) |
| Language switcher | [`src/shared/infrastructure/ui/language-switcher.tsx`](../../../src/shared/infrastructure/ui/language-switcher.tsx) |
| Client | [`src/shared/infrastructure/lib/auth-client.ts`](../../../src/shared/infrastructure/lib/auth-client.ts) (`updateUser`, `changePassword`, `deleteUser`, `linkSocial`, `listAccounts`) |
| Auth | [`src/server/auth/better-auth.ts`](../../../src/server/auth/better-auth.ts), [`src/server/auth/self-account-delete.ts`](../../../src/server/auth/self-account-delete.ts) |
| Shared schemas | [`src/shared/types/auth.ts`](../../../src/shared/types/auth.ts) (`ChangePasswordWithConfirmSchema`), [`user.ts`](../../../src/shared/types/user.ts) (`UpdateProfileSchema`) |
| Tests | [`tests/routes/dashboard-settings-ui.test.tsx`](../../../tests/routes/dashboard-settings-ui.test.tsx), [`tests/auth/self-account-delete.test.ts`](../../../tests/auth/self-account-delete.test.ts), [`tests/routes/social-auth-ui.test.tsx`](../../../tests/routes/social-auth-ui.test.tsx) |

## Behavior

- Route: `/app/settings`
- Settings cards use the shared light paper surfaces
- Shows session name and email (email disabled)
- Language switcher works. The language label is translated
- Saving the profile updates the signed-in person's name through Better Auth `updateUser`
- Password change requires the current password, a new password, and confirmation, then calls Better Auth `changePassword`
- When Google is configured, Settings can start explicit Google linking from the Google icon
- When Apple is configured, Settings can start explicit Apple linking from the Apple icon
- The Google and Apple icons sit side by side. Each icon keeps an accessible name for screen readers
- When a configured provider is already linked, Settings shows that provider as linked and hides its icon control
- When a provider's secrets are missing, that provider's icon does not appear
- Linking is refused unless the person started it while signed in, the provider returns in that same session, the social email is verified, and that provider account is not already linked to another user
- Account deletion asks for confirmation, then calls Better Auth `deleteUser` for the signed-in account
- Self-delete is blocked for the current coordinator until a successor exists, and for the last global admin
- After a successful delete, the session ends and the person is sent to sign-in
- Authorization stays on the Better Auth session boundary. The page is not the control

## Gaps

- Avatar upload stays on the storage ticket
- Email change is not offered
