# Settings

**Status:** display-only stub, except language switching  
**Group:** app

## Purpose

Let the signed-in user manage profile, language, password, and account deletion.

## Code

| Layer | Path |
| --- | --- |
| Page | [`src/features/settings/presentation/pages/settings.tsx`](../../../src/features/settings/presentation/pages/settings.tsx) |
| Routing | [`src/routes/app.settings.tsx`](../../../src/routes/app.settings.tsx) |
| Language switcher | [`src/shared/infrastructure/ui/language-switcher.tsx`](../../../src/shared/infrastructure/ui/language-switcher.tsx) |
| Shared schemas (unused here) | [`src/shared/types/auth.ts`](../../../src/shared/types/auth.ts) (`ChangePasswordSchema`), [`user.ts`](../../../src/shared/types/user.ts) (`UpdateProfileSchema`) |
| Tests | [`tests/routes/pages.test.tsx`](../../../tests/routes/pages.test.tsx) |

## Behavior

- Route: `/app/settings`
- Shows session name and email (email disabled)
- Language switcher works
- Password fields and danger-zone buttons render
- Save / Update password / Delete Account have no submit handlers

## Gaps

- Profile save is not wired to `updateUser`
- Password change is not wired to Better Auth
- Account deletion is not wired
- Label `"Language"` is hardcoded English
- Page does not use TanStack Form
