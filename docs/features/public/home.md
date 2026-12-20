# Home

**Status:** implemented marketing page  
**Group:** public

## Purpose

Public landing page for KH Hub, with a live API status check.

## Code

| Layer | Path |
| --- | --- |
| Page | [`apps/web/src/features/public/presentation/pages/home.tsx`](../../../apps/web/src/features/public/presentation/pages/home.tsx) and root [`src/features/public/presentation/pages/home.tsx`](../../../src/features/public/presentation/pages/home.tsx) |
| Routing | [`apps/web/src/features/public/presentation/routing.tsx`](../../../apps/web/src/features/public/presentation/routing.tsx); root [`src/routes/_public.index.tsx`](../../../src/routes/_public.index.tsx) |
| Layout | [`apps/web/src/features/public/presentation/ui/public-layout.tsx`](../../../apps/web/src/features/public/presentation/ui/public-layout.tsx) and root copy |
| API client | [`apps/web/src/shared/infrastructure/lib/api-client.ts`](../../../apps/web/src/shared/infrastructure/lib/api-client.ts) and root copy |
| Copy | [`apps/web/src/shared/infrastructure/i18n/locales/`](../../../apps/web/src/shared/infrastructure/i18n/locales/) (`landing`) |
| Tests | [`apps/web/tests/routes/index.test.tsx`](../../../apps/web/tests/routes/index.test.tsx), [`tests/routes/pages.test.tsx`](../../../tests/routes/pages.test.tsx) |

## Behavior

- Route: `/`
- Loader calls `GET /hello` and shows API status
- Hero, feature cards, and CTA use i18n
- GitHub button points at `https://github.com` (not the project repo)
- Signed-in users see a path into the dashboard from the public header

## Gaps

- Feature cards describe product intent more than shipped congregation modules
- Some chrome strings on related public pages are still English-only
