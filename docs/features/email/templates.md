# Email templates

**Status:** implemented; one unused template  
**Group:** email

## Purpose

Render branded HTML for account emails.

## Code

| Layer         | Path                                                                                                                                                                                                                                  |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Templates     | [`src/server/email/application/templates.ts`](../../../src/server/email/application/templates.ts)                                                                                                                                     |
| HTML escape   | [`src/server/email/application/html.ts`](../../../src/server/email/application/html.ts)                                                                                                                                               |
| Mail language | [`src/server/email/application/mail-language.ts`](../../../src/server/email/application/mail-language.ts), [`mail-i18n.ts`](../../../src/server/email/application/mail-i18n.ts)                                                       |
| Tests         | [`tests/server/email/templates.test.ts`](../../../tests/server/email/templates.test.ts), [`tests/server/email/mail-language.test.ts`](../../../tests/server/email/mail-language.test.ts)                                              |
| Call sites    | [`better-auth.ts`](../../../src/server/auth/better-auth.ts), [`invitations.ts`](../../../src/server/invitations/invitations.ts), [`delete-user.use-case.ts`](../../../src/server/users/application/use-cases/delete-user.use-case.ts) |

## Templates

| Name                | Trigger                              |
| ------------------- | ------------------------------------ |
| `emailVerification` | Unused while public signup is closed |
| `invitation`        | Invitation send                      |
| `passwordReset`     | Forgot password                      |
| `accountDeleted`    | User delete                          |
| `welcome`           | Never sent                           |

Layout is a light paper HTML email: warm off-white background, slightly lighter card, charcoal text, and a muted navy wordmark and action button. Subjects and bodies use the recipient's saved language (`es`, `en`, or `ca`). Missing or unknown language uses Spanish. An invitation address with no user row uses Spanish.

User-controlled `name` values, interpolated `href` URLs, and template titles are HTML-escaped before they enter the message. A normal name remains readable text.

Mail rendering uses a Worker-safe translator with imported locale JSON. It does not reuse the browser i18n singleton.

## Gaps

- Welcome mail is unused while public signup is closed
