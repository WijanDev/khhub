# Evidence — KH-027

- **Ticket:** KH-027
- **Jira:** KH-11
- **Use cases:** tenant files and avatars stay feature documentation; UC-PLAT-001 status note only
- **Result:** pass
- **Date:** 2026-12-21

## Artifacts

| File or command | What it proves |
| --- | --- |
| `commands/root-tests.txt` | Root KH-027 storage-route tests and existing root tests: 10 files, 96 tests passed |
| `commands/npm-test.txt` | Existing suites plus KH-027 tests: 59 files, 1091 tests passed |
| `commands/root-files.txt` | Start storage routes exist; R2 `STORAGE` is bound; D1 and KV remain; Hono still mounts `/storage`; `apps/web` still exports `storageApi` |
| `commands/old-apps-start.txt` | API, `apps/web`, and the root Start app still start |
| `http/admin-upload.txt` | Admin upload on port 3000 stores a sanitized object key |
| `http/admin-list.txt` | Admin list returns the uploaded tenant file |
| `http/admin-info.txt` | Admin info returns metadata for the tenant-scoped key |
| `http/admin-download.txt` | Admin download returns the file bytes with `Cache-Control: private` |
| `http/anon-denied.txt` | Anonymous Start storage list returns 401 and no file metadata |
| `http/banned-denied.txt` | A banned user avatar download returns 403 and no image bytes |
| `http/nonadmin-tenant-denied.txt` | A signed-in non-admin tenant list returns 403 |
| `http/prefix-escape-denied.txt` | A download key outside `tenants/{tenantId}/files/` is rejected |
| `http/avatar-upload-url.txt` | Avatar upload returns `/api/storage/users/{userId}/avatar` |
| `http/hono-still-open.txt` | Hono `/storage` still answers without auth |
| `http/csrf-cross-origin-denied.txt` | An admin mutation with `Origin: https://evil.example` returns 403 Forbidden |
| `http/csrf-same-origin-allowed.txt` | An admin mutation with `Origin: http://localhost:3000` still uploads |

## Notes

- Jira KH-11 is named here only. Product docs stay free of the Jira key.
- Evidence stays under `evidence/KH-027/` until local ids are remapped.
- Session cookies, `.dev.vars`, and secret values are not stored in this folder.
- `@tanstack/react-start` moved from 1.149.0 to 1.168.0 so `createCsrfMiddleware` exists. Mutating Start storage routes use `createCsrfMiddleware()`. The earlier same-origin substitute was removed. Start 1.168.0 depends on `@tanstack/react-router` 1.170.0.
- Installed TanStack Router matches `/files/$` for `/files`, `/files/`, and `/files/info/...`. The splat handler dispatches empty keys to list/upload and `info/` keys to file info.
- Membership and per-user tenant access stay out of this ticket.
