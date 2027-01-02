# UC-AUTH-009 — Link Google or Apple to an invited account

- **Status:** tested
- **Area:** auth
- **Feature docs:** [social linking](../../features/auth/social-linking.md), [sign-in](../../features/auth/sign-in.md), [settings](../../features/app/settings.md)

## Actor and goal

A person who already accepted an invitation links Google or Apple to that existing account after sign-in, then can enter with that provider. Social sign-in does not open registration.

## Preconditions

- Public signup stays closed
- The person has accepted an invitation and can sign in
- The chosen provider's credentials are configured

## Main flow

1. The invited person signs in with email and password
2. The person starts Google or Apple linking from Settings
3. That provider's sign-in completes in the same session
4. The provider account is linked, even if the social email differs, when the provider verified that email and the provider account is not linked to another user
5. Later sign-in with that linked provider opens the same invited account

## Failure flows

- Social sign-in before invitation acceptance → no account is created
- Social sign-in without an explicit earlier link → accounts stay unlinked
- Missing session, expired linking session, unverified social email, or provider account already linked to another user → server refuses the link
- Social session without congregation membership → tenant-scoped access stays closed
- Provider secrets missing → that provider stays off and its Settings icon does not appear
- Provider already linked → Settings shows that provider as linked and hides its icon control
- Sign-in Google control is icon-only and matches the Settings Google control. Linking itself stays on Settings

## Authorization

- Anonymous social sign-in: no account creation
- Linking: signed-in Better Auth session
- Congregation access: existing membership checks on the server
- UI route guard: not authorization

## Acceptance tests

- [x] Social signup stays closed even though email `disableSignUp` is a separate setting
- [x] Uninvited social sign-in creates no account
- [x] Matching emails are not auto-linked
- [x] Explicit linking succeeds for matching and different verified social emails
- [x] Unverified email, stolen provider account, missing session, and expired linking session are refused
- [x] Social session without membership cannot use tenant-scoped access
- [x] A provider's Settings icon is hidden when that provider's secrets are missing
- [x] A linked provider is shown as linked in Settings

## Code references

- [`src/server/auth/better-auth.ts`](../../../src/server/auth/better-auth.ts)
- [`src/features/settings/presentation/pages/settings.tsx`](../../../src/features/settings/presentation/pages/settings.tsx)
- [`src/features/auth/presentation/pages/signin.tsx`](../../../src/features/auth/presentation/pages/signin.tsx)

## Test references

- [`tests/auth/social-account-linking.test.ts`](../../../tests/auth/social-account-linking.test.ts)
- [`tests/routes/social-auth-ui.test.tsx`](../../../tests/routes/social-auth-ui.test.tsx)
- [`tests/functions/social-auth-config.test.ts`](../../../tests/functions/social-auth-config.test.ts)
- [`tests/browser/social-auth.browser.test.ts`](../../../tests/browser/social-auth.browser.test.ts)
