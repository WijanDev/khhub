# Home

**Status:** implemented marketing page  
**Group:** public

## Purpose

Public landing page for KH Hub, with a live status check.

## Code

| Layer   | Path                                                                                                                                                                       |
| ------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Page    | [`src/features/public/presentation/pages/home.tsx`](../../../src/features/public/presentation/pages/home.tsx)                                                              |
| Routing | [`src/routes/_public.index.tsx`](../../../src/routes/_public.index.tsx)                                                                                                    |
| Layout  | [`src/features/public/presentation/ui/public-layout.tsx`](../../../src/features/public/presentation/ui/public-layout.tsx)                                                  |
| Status  | [`src/functions/hello.ts`](../../../src/functions/hello.ts) public Start server function                                                                                   |
| Copy    | [`src/shared/infrastructure/i18n/locales/`](../../../src/shared/infrastructure/i18n/locales/) (`landing`)                                                                  |
| Tests   | [`tests/routes/pages.test.tsx`](../../../tests/routes/pages.test.tsx), [`tests/functions/remove-hono-client.test.ts`](../../../tests/functions/remove-hono-client.test.ts) |

## Behavior

- Route: `/`
- Loader calls the public Start hello server function and shows the status card
- The hello function is public and needs no session
- Hero, feature cards, and CTA use i18n
- The page uses the light paper style: charcoal hero title, solid cards, muted navy status, and no gradient wordmark, glow, glass blur, or pulsing light
- Public CTA and header actions send visitors to sign-in. Public signup is closed
- The public header wraps on a narrow viewport so Spanish, English, and Catalan labels stay fully visible
- GitHub button points at `https://github.com` (not the project repo)
- Signed-in users see a path into the dashboard from the public header

## Gaps

- Feature cards describe product intent more than shipped congregation modules
- The home `View on GitHub` label remains English
