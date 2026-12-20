# Languages

**Status:** implemented, with leftover English strings  
**Group:** i18n

## Purpose

Serve the web UI in Spanish, English, and Catalan.

## Code

| Layer | Path |
| --- | --- |
| Init | [`apps/web/src/shared/infrastructure/i18n/index.ts`](../../../apps/web/src/shared/infrastructure/i18n/index.ts) and root [`src/shared/infrastructure/i18n/index.ts`](../../../src/shared/infrastructure/i18n/index.ts) |
| Dictionaries | [`locales/es.json`](../../../apps/web/src/shared/infrastructure/i18n/locales/es.json), [`en.json`](../../../apps/web/src/shared/infrastructure/i18n/locales/en.json), [`ca.json`](../../../apps/web/src/shared/infrastructure/i18n/locales/ca.json) |
| Switcher | [`language-switcher.tsx`](../../../apps/web/src/shared/infrastructure/ui/language-switcher.tsx), [`language-switcher-content.tsx`](../../../apps/web/src/shared/infrastructure/ui/language-switcher-content.tsx), [`flag.tsx`](../../../apps/web/src/shared/infrastructure/ui/flag.tsx) |
| Persist | i18next `khhub-language`; Zustand [`app-store.ts`](../../../apps/web/src/shared/application/stores/app-store.ts) |
| Validation keys | [`src/shared/types/auth.ts`](../../../src/shared/types/auth.ts) |
| Tests | [`apps/web/tests/shared/infrastructure/ui/language-switcher.test.tsx`](../../../apps/web/tests/shared/infrastructure/ui/language-switcher.test.tsx) |

## Behavior

- Default language: Spanish
- Detection: `localStorage` → navigator → `htmlTag`
- Region codes are stripped (`es-ES` → `es`)
- Single i18next namespace `translation` with keys `validation`, `common`, `nav`, `landing`, `about`, `auth`, `app`
- Root sets `<html lang>`

## Gaps

- Two persistence keys can drift
- SSR cannot read `localStorage`, so first paint may not match the saved language
- Hardcoded English remains on users delete confirm, settings “Language”, and parts of about/home
- Email templates are English-only
- API error strings are English
