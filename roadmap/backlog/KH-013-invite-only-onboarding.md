# KH-013 — Replace public signup with invitations

- **Status:** backlog
- **Priority:** P1
- **Area:** auth

## Problem

Anyone can register. Congregation tools should not have open signup. There is no invite token, expiry, or tenant assignment on accept.

## Outcome

- Public signup disabled or limited to invite acceptance
- Admin can invite an email into a tenant with a role
- Invitee sets a password and lands verified in that tenant

Depends on KH-004 and KH-011.
