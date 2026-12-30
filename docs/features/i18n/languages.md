# Languages

**Status:** implemented, with leftover English strings  
**Group:** i18n

## Purpose

Serve the web UI in Spanish, English, and Catalan.

## Code

| Layer | Path |
| --- | --- |
| Init | [`src/shared/infrastructure/i18n/index.ts`](../../../src/shared/infrastructure/i18n/index.ts) |
| Dictionaries | [`locales/es.json`](../../../src/shared/infrastructure/i18n/locales/es.json), [`en.json`](../../../src/shared/infrastructure/i18n/locales/en.json), [`ca.json`](../../../src/shared/infrastructure/i18n/locales/ca.json) |
| Switcher | [`language-switcher.tsx`](../../../src/shared/infrastructure/ui/language-switcher.tsx), [`language-switcher-content.tsx`](../../../src/shared/infrastructure/ui/language-switcher-content.tsx), [`flag.tsx`](../../../src/shared/infrastructure/ui/flag.tsx) |
| Persist | i18next `khhub-language`; Zustand [`app-store.ts`](../../../src/shared/application/stores/app-store.ts) |
| Validation keys | [`src/shared/types/auth.ts`](../../../src/shared/types/auth.ts) |
| Tests | [`tests/routes/pages.test.tsx`](../../../tests/routes/pages.test.tsx) |

## Behavior

- Default language: Spanish
- Detection: `localStorage` → navigator → `htmlTag`
- Region codes are stripped (`es-ES` → `es`)
- Single i18next namespace `translation` with keys `validation`, `roles`, `common`, `nav`, `landing`, `about`, `auth`, `app`
- Role labels live under `roles`. Stored `coordinator` displays as «coordinador» in Spanish and Catalan, and as «coordinator» in English. The users list translates the displayed global role with those labels
- The access-denied page uses `app.accessDenied` in Spanish, English, and Catalan
- Root sets `<html lang>`

## Gaps

- Two persistence keys can drift
- SSR cannot read `localStorage`, so first paint may not match the saved language
- Hardcoded English remains on users delete confirm, settings “Language”, and parts of about/home
- Footer copyright still says the product is built with Hono + TanStack Start. That leftover UI stays out of this docs rewrite
- Email templates are English-only
- Server error strings are English
