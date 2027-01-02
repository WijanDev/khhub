# Invitations

**Status:** implemented  
**Group:** auth  
**Use case:** [UC-AUTH-008](../../use-cases/auth/UC-AUTH-008-invite-only-onboarding.md)

## Purpose

Invite a person into one congregation and let that person accept the invitation and enter. Public signup stays closed.

## Code

| Layer            | Path                                                                                                                                                                                                                                                                                                                                                                                                       |
| ---------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Domain           | [`src/server/invitations/invitations.ts`](../../../src/server/invitations/invitations.ts)                                                                                                                                                                                                                                                                                                                  |
| Server functions | [`src/functions/invitations.ts`](../../../src/functions/invitations.ts)                                                                                                                                                                                                                                                                                                                                    |
| Session check    | [`src/functions/invitations-auth.ts`](../../../src/functions/invitations-auth.ts)                                                                                                                                                                                                                                                                                                                          |
| Invite UI        | [`src/features/invitations/presentation/pages/invitations.tsx`](../../../src/features/invitations/presentation/pages/invitations.tsx)                                                                                                                                                                                                                                                                      |
| Accept UI        | [`src/features/auth/presentation/pages/invite.tsx`](../../../src/features/auth/presentation/pages/invite.tsx)                                                                                                                                                                                                                                                                                              |
| Table            | [`invitations`](../../../src/server/db/schema.ts)                                                                                                                                                                                                                                                                                                                                                          |
| Tests            | [`tests/auth/invite-only-onboarding.test.ts`](../../../tests/auth/invite-only-onboarding.test.ts), [`tests/functions/invitations-authz.test.ts`](../../../tests/functions/invitations-authz.test.ts), [`tests/functions/invitations-coverage.test.ts`](../../../tests/functions/invitations-coverage.test.ts), [`tests/routes/invitation-pages.test.tsx`](../../../tests/routes/invitation-pages.test.tsx) |

## Behavior

- Global `admin` can invite any email to a named congregation as publisher (`member`) or as `coordinator`. The admin cannot invite their own email as coordinator
- A `coordinator` invites publishers (`member`) only to the congregation they were assigned to, including an elder or a responsible person invited as publisher
- Invitation tokens are stored hashed. The email link is `/auth/invite?token=...` and expires after 7 days
- If the invitation email fails to send, create fails and the pending invitation is revoked
- Acceptance creates a verified `user` account when needed, or attaches membership to an existing account with that email and no congregation
- Accepting a coordinator invitation stores the elder mark on that membership
- A person who already belongs to a congregation cannot accept another invitation
- Authorization is on the server. Anonymous, banned, and publisher callers cannot create invitations
- Invitation writes for one congregation, and the membership insert on accept, go through the tenant-scoped data layer
- Spanish UI shows stored `coordinator` as «coordinador». Global admin stays `admin`
- Invitation mail uses the recipient's saved language when a user row exists, otherwise Spanish
- `/auth/invite` and the invitation email use the shared light paper style
- A signed-in visitor who opens `/auth/invite` is redirected to `/app/dashboard`. A signed-out visitor still sees the invitation page

## Gaps

- Current-tenant membership enforcement on other requests is a later change
- Assistant coordinator invite rights are not implemented
