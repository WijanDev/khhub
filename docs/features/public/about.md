# About

**Status:** implemented static page; some content is stale leftover UI  
**Group:** public

## Purpose

Explain the product mission and technology choices.

## Code

| Layer | Path |
| --- | --- |
| Page | [`src/features/public/presentation/pages/about.tsx`](../../../src/features/public/presentation/pages/about.tsx) |
| Routing | [`src/routes/_public.about.tsx`](../../../src/routes/_public.about.tsx) |
| Copy | [`src/shared/infrastructure/i18n/locales/`](../../../src/shared/infrastructure/i18n/locales/) (`about`) |
| Tests | [`tests/routes/pages.test.tsx`](../../../tests/routes/pages.test.tsx) |

## Behavior

- Route: `/about`
- Renders mission text and tech-stack cards

## Gaps

- The about page still lists Hono as a backend card. That Hono copy is leftover UI; Hono is gone from the running app
- The project-structure snippet still prints the deleted `apps/` / `packages/` tree
- Footer i18n still says the product is built with Hono + TanStack Start
- Several strings are not translated (`View on GitHub`, `Project Structure`, some tech descriptions)
- Stack description should be kept in sync with [`docs/stack`](../../stack/)
