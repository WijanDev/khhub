# About

**Status:** implemented static page; some content is stale  
**Group:** public

## Purpose

Explain the product mission and technology choices.

## Code

| Layer | Path |
| --- | --- |
| Page | [`apps/web/src/features/public/presentation/pages/about.tsx`](../../../apps/web/src/features/public/presentation/pages/about.tsx) and root [`src/features/public/presentation/pages/about.tsx`](../../../src/features/public/presentation/pages/about.tsx) |
| Routing | [`apps/web/src/features/public/presentation/routing.tsx`](../../../apps/web/src/features/public/presentation/routing.tsx); root [`src/routes/_public.about.tsx`](../../../src/routes/_public.about.tsx) |
| Copy | [`apps/web/src/shared/infrastructure/i18n/locales/`](../../../apps/web/src/shared/infrastructure/i18n/locales/) (`about`) |
| Tests | [`apps/web/tests/routes/about.test.tsx`](../../../apps/web/tests/routes/about.test.tsx) |

## Behavior

- Route: `/about`
- Renders mission text and tech-stack cards

## Gaps

- Project-structure snippet still describes file-based `src/routes` and `src/components`
- Several strings are not translated (`View on GitHub`, `Project Structure`, some tech descriptions)
- Stack description should be kept in sync with [`docs/stack`](../../stack/)
