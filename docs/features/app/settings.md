# Settings

**Status:** display-only stub, except language switching  
**Group:** app

## Purpose

Let the signed-in user manage profile, language, password, and account deletion.

## Code

| Layer | Path |
| --- | --- |
| Page | [`apps/web/src/features/settings/presentation/pages/settings.tsx`](../../../apps/web/src/features/settings/presentation/pages/settings.tsx) and root [`src/features/settings/presentation/pages/settings.tsx`](../../../src/features/settings/presentation/pages/settings.tsx) |
| Routing | [`apps/web/src/features/settings/presentation/routing.tsx`](../../../apps/web/src/features/settings/presentation/routing.tsx); root [`src/routes/app.settings.tsx`](../../../src/routes/app.settings.tsx) |
| Language switcher | [`apps/web/src/shared/infrastructure/ui/language-switcher.tsx`](../../../apps/web/src/shared/infrastructure/ui/language-switcher.tsx) |
| Shared schemas (unused here) | [`src/shared/types/auth.ts`](../../../src/shared/types/auth.ts) (`ChangePasswordSchema`), [`user.ts`](../../../src/shared/types/user.ts) (`UpdateProfileSchema`) |
| Tests | [`apps/web/tests/routes/app/settings.test.tsx`](../../../apps/web/tests/routes/app/settings.test.tsx) |

## Behavior

- `apps/web` route: `/app/settings/`. Root Start app route: `/app/settings`
- Shows session name and email (email disabled)
- Language switcher works
- Password fields and danger-zone buttons render
- Save / Update password / Delete Account have no submit handlers

## Gaps

- Profile save is not wired to `PUT /users/:id`
- Password change is not wired to Better Auth
- Account deletion is not wired
- Label `"Language"` is hardcoded English
- Page does not use TanStack Form
