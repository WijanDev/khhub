# KH-011 — Resolve current tenant and enforce membership

- **Status:** backlog
- **Priority:** P1
- **Area:** multi-tenancy

## Problem

`X-Tenant-ID` and `Variables.tenantId` are unused. Membership APIs exist, but no request checks them. The web app has no tenant switcher. Local users currently have no memberships.

## Outcome

- Authenticated requests resolve a current tenant
- Handlers reject callers who are not members
- Tenant role (`owner`/`admin`/`member`/`viewer`) gates mutations
- Web shell can select the active tenant

Depends on KH-001 and KH-006.

## References

- [docs/architecture/multi-tenancy.md](../../docs/architecture/multi-tenancy.md)
