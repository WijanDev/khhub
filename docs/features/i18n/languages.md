# Languages

**Status:** implemented  
**Group:** i18n

## Purpose

Serve the web UI in Spanish, English, and Catalan.

## Code

| Layer           | Path                                                                                                                                                                                                                                                         |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Init            | [`src/shared/infrastructure/i18n/index.ts`](../../../src/shared/infrastructure/i18n/index.ts)                                                                                                                                                                |
| Dictionaries    | [`locales/es.json`](../../../src/shared/infrastructure/i18n/locales/es.json), [`en.json`](../../../src/shared/infrastructure/i18n/locales/en.json), [`ca.json`](../../../src/shared/infrastructure/i18n/locales/ca.json)                                     |
| Switcher        | [`language-switcher.tsx`](../../../src/shared/infrastructure/ui/language-switcher.tsx), [`language-switcher-content.tsx`](../../../src/shared/infrastructure/ui/language-switcher-content.tsx), [`flag.tsx`](../../../src/shared/infrastructure/ui/flag.tsx) |
| Persist         | i18next `khhub-language`; Zustand [`app-store.ts`](../../../src/shared/application/stores/app-store.ts); signed-in `user.language`                                                                                                                           |
| Validation keys | [`src/shared/types/auth.ts`](../../../src/shared/types/auth.ts)                                                                                                                                                                                              |
| Tests           | [`tests/routes/pages.test.tsx`](../../../tests/routes/pages.test.tsx), [`tests/routes/leftover-ui-i18n.test.tsx`](../../../tests/routes/leftover-ui-i18n.test.tsx)                                                                                           |

## Behavior

- Default language: Spanish
- Detection: `localStorage` → navigator → `htmlTag`
- Region codes are stripped (`es-ES` → `es`)
- Single i18next namespace `translation` with keys `validation`, `roles`, `common`, `nav`, `landing`, `about`, `auth`, `app`
- Role labels live under `roles`. Stored `coordinator` displays as «coordinador» in Spanish and Catalan, and as «coordinator» in English. The users list translates the displayed global role with those labels
- The access-denied page uses `app.accessDenied` in Spanish, English, and Catalan
- Root sets `<html lang>`
- Spanish, English, and Catalan labels stay on the shared light layout
- The public header wraps on a narrow viewport so translated labels stay fully visible
- The users list wraps on a narrow viewport so translated role, status, and action labels stay fully visible
- A signed-in language change writes `user.language` through Better Auth `updateUser`. Anonymous changes stay in the browser stores
- Account mail reads that saved language. Missing or unknown values use Spanish

## Gaps

- Two persistence keys can drift
- SSR cannot read `localStorage`, so first paint may not match the saved language
- Home leftover `View on GitHub` remains English
- Server error strings are English
