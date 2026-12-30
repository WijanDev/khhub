# Email templates

**Status:** implemented; one unused template  
**Group:** email

## Purpose

Render branded HTML for account emails.

## Code

| Layer | Path |
| --- | --- |
| Templates | [`src/server/email/application/templates.ts`](../../../src/server/email/application/templates.ts) |
| Tests | [`tests/server/email/templates.test.ts`](../../../tests/server/email/templates.test.ts) |
| Call sites | [`better-auth.ts`](../../../src/server/auth/better-auth.ts), [`invitations.ts`](../../../src/server/invitations/invitations.ts), [`delete-user.use-case.ts`](../../../src/server/users/application/use-cases/delete-user.use-case.ts) |

## Templates

| Name | Trigger |
| --- | --- |
| `emailVerification` | Unused while public signup is closed |
| `invitation` | Invitation send |
| `passwordReset` | Forgot password |
| `accountDeleted` | User delete |
| `welcome` | Never sent |

Layout is a dark branded HTML email. Subjects are English.

## Gaps

- User-controlled `name` is interpolated without HTML escaping
- No localization of email bodies (UI has es/en/ca)
- Welcome mail is unused while public signup is closed
