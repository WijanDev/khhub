# KH-019 — Add file/avatar UI and sync user.image

- **Status:** backlog
- **Priority:** P2
- **Area:** storage, frontend

## Problem

Storage and avatar APIs exist. The web app never calls `storageApi`. Avatar upload returns a `/api/storage/...` URL and does not update `user.image`.

## Outcome

- Settings or profile can upload/remove an avatar
- Users list shows the stored image
- Returned URLs match `/storage/files/...`
- Optional tenant file browser

Depends on KH-002.

## References

- [docs/features/storage/avatars.md](../../docs/features/storage/avatars.md)
