# UC-AUTH-008 — Invite a person and accept the invitation

- **Status:** tested
- **Area:** auth
- **Feature docs:** [docs/features/auth/invitations.md](../../features/auth/invitations.md)

## Actor and goal

A global admin or a congregation coordinator invites a person. The invited person accepts and enters KH Hub.

## Preconditions

- Public signup is closed
- The inviter is a signed-in, non-banned admin or coordinator
- One tenant is one congregation
- The invited person does not already belong to a congregation

## Main flow

1. Admin or coordinator opens `/app/invitations` and sends an invitation
2. The invited person opens `/auth/invite?token=...`
3. A new person sets name and password; an existing account with that email accepts
4. Membership is created for that one congregation
5. The person signs in

## Failure flows

- Anonymous, banned, publisher, or cross-congregation invite → server rejects
- Coordinator invite as `coordinator` → server rejects
- Expired, unknown, or already accepted token → server rejects
- Person already in a congregation → server rejects acceptance
- Signed-in visitor opens `/auth/invite` → redirect to `/app/dashboard`

## Authorization

- Admin: invite anyone to a named congregation as `member` or `coordinator`
- Coordinator: invite publishers to the assigned congregation only
- Acceptance: valid invitation token
- Global admin stays `admin`. Stored tenant management role stays `coordinator`

## Acceptance tests

- [x] Admin invite stores a pending invitation and sends email
- [x] Failed invitation email does not report success and revokes the pending invitation
- [x] Coordinator invite stores `member` for the assigned congregation
- [x] Forbidden invite attempts are rejected
- [x] Acceptance creates or attaches the account and one membership
- [x] Invalid tokens and second-congregation acceptance are rejected

## Code references

- [`src/server/invitations/invitations.ts`](../../../src/server/invitations/invitations.ts)
- [`src/functions/invitations.ts`](../../../src/functions/invitations.ts)

## Test references

- [`tests/auth/invite-only-onboarding.test.ts`](../../../tests/auth/invite-only-onboarding.test.ts)
- [`tests/functions/invitations-authz.test.ts`](../../../tests/functions/invitations-authz.test.ts)
- [`tests/functions/invitations-coverage.test.ts`](../../../tests/functions/invitations-coverage.test.ts)
- [`tests/routes/invitation-pages.test.tsx`](../../../tests/routes/invitation-pages.test.tsx)
