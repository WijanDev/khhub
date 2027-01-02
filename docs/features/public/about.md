# About

**Status:** implemented static page  
**Group:** public

## Purpose

Explain the product mission and technology choices.

## Code

| Layer   | Path                                                                                                                                                               |
| ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Page    | [`src/features/public/presentation/pages/about.tsx`](../../../src/features/public/presentation/pages/about.tsx)                                                    |
| Routing | [`src/routes/_public.about.tsx`](../../../src/routes/_public.about.tsx)                                                                                            |
| Copy    | [`src/shared/infrastructure/i18n/locales/`](../../../src/shared/infrastructure/i18n/locales/) (`about`)                                                            |
| Tests   | [`tests/routes/pages.test.tsx`](../../../tests/routes/pages.test.tsx), [`tests/routes/leftover-ui-i18n.test.tsx`](../../../tests/routes/leftover-ui-i18n.test.tsx) |

## Behavior

- Route: `/about`
- Renders mission text and tech-stack cards for the current TanStack Start app
- Cards and the mission panel use solid paper surfaces in the shared light style
- Project structure prints the current root layout (`src/`, `migrations/`, Worker config)
- About copy, tech descriptions, project-structure title, and footer copyright appear in Spanish, English, and Catalan
- Footer copyright names TanStack Start

## Gaps

- Stack description should be kept in sync with [`docs/stack`](../../stack/)
- Home leftover `View on GitHub` stays out of this page
