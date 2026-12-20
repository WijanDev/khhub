# KH-018 — Finish translations and escape email HTML

- **Status:** backlog
- **Priority:** P2
- **Area:** i18n, email

## Problem

UI default is Spanish, but several admin/public strings are English-only. Emails are English and interpolate `name` without escaping. Language is stored twice (`khhub-language` and Zustand).

## Outcome

- Remaining UI strings translated
- Email HTML escaped; optional localized templates
- One language persistence path

## References

- [docs/features/i18n/languages.md](../../docs/features/i18n/languages.md)
- [docs/features/email/templates.md](../../docs/features/email/templates.md)
