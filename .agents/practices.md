# Practices to review before implementation

Review this list at the start of each ticket. Then read the matching `docs/` pages and current library documentation.

## Industry practices

| Practice | How KH Hub applies it |
| --- | --- |
| [AGENTS.md](https://agents.md/) | Root [`AGENTS.md`](../AGENTS.md) is the always-on agent contract |
| [Agent Skills](https://agentskills.io/) | Procedures live in [`.agents/skills/`](skills/) |
| Use-case driven delivery | The live ticket contract is the Jira work item. [`docs/use-cases/`](../docs/use-cases/README.md) stays product documentation, named by use-case name |
| Test the use case, not only the unit | Each new behavior contract has acceptance tests for success and key failures |
| Ticket evidence | Proof of resolution is attached to the Jira ticket, or to the pull request when that is the review record; prefer more proof and E2E proof. Do not commit evidence to git |
| Independent review | A new reviewer records the result on the pull request; the implementer fixes findings |
| Pull request as the handoff | The synchronizer opens a PR and checks CI. GitHub auto-merge completes low and medium risk pull requests after the required checks are green and no review requests changes. Sensitive paths wait for a human merge. Nobody can bypass the required checks |
| Docs as code | `docs/` changes in the same ticket as the behavior |
| Work tracking in Jira | Jira project KH is the only ticket store. If Jira cannot be read, stop. Do not invent a local ticket file. Writing rules live in [`skills/write-jira-ticket/SKILL.md`](skills/write-jira-ticket/SKILL.md) |
| Least privilege | Private server functions/routes check session, ban, and role |
| Defense in depth | UI guards are UX; server checks are mandatory |
| Secrets hygiene | No secrets in git, docs, or tickets |
| Same-origin sessions | Target architecture removes cross-origin API cookies |
| Progressive disclosure | Agents read `AGENTS.md` first, then skills and docs as needed |

## Project practices

- Current code map: [`docs/docs.md`](../docs/docs.md)
- Target architecture: [`roadmap/unify-tanstack-start.md`](../roadmap/unify-tanstack-start.md)
- Auth: Better Auth cookie sessions, email verification required
- Data: D1 + Drizzle, KV cache, R2 files
- Validation: Zod schemas; user-facing messages are i18n keys where the UI already does that
- UI: TanStack Start, Query, Form, Tailwind, existing `shared` UI kit
- Languages: `es` default, plus `en` and `ca`
- Tests: Vitest; the suite lives in `tests/` and runs with `npm test`. Server tests use Node. Route and page tests use jsdom through file-level comments
- Ticket evidence: attach to the Jira ticket or the pull request. Do not commit evidence to git
- Jira writing: look up current Jira Cloud field, work-type, and MCP field names at write time; do not rely on memory
- Documentation path: [`docs/docs.md`](../docs/docs.md), [`docs/features/`](../docs/features/), [`docs/use-cases/`](../docs/use-cases/README.md), named by feature or use-case name
- Target toolchain: Vite+ ([KH-33](https://wijandev.atlassian.net/browse/KH-33))
- Target browser runner: Vitest browser mode with the Playwright provider ([KH-32](https://wijandev.atlassian.net/browse/KH-32))
- Until KH-33, keep the current Vitest configs and collect evidence with the available local tools

## Library lookup

Before using or changing a library API, read current docs (Context7 or official docs) for:

- TanStack Start server functions, server routes, middleware
- TanStack Router file-based routing
- Better Auth handlers and session APIs
- Drizzle / D1
- Runtime bindings and Wrangler
- Vite+ and Vitest browser mode, once KH-33 starts

Do not rely on memory for framework APIs.

## Security checklist

- [ ] Private operations reject anonymous callers
- [ ] Banned users cannot act
- [ ] Admin or tenant role is checked where required
- [ ] Connection strings and tokens are not returned unless the use case requires it and the caller is authorized
- [ ] R2 keys are scoped to the caller
- [ ] Email HTML escapes user-controlled values
- [ ] `AUTH_SECRET` has no production fallback

## Testing checklist

- [ ] Happy path
- [ ] Unauthorized / forbidden path for private use cases
- [ ] Validation or not-found path
- [ ] Existing tests for touched modules still pass
- [ ] Evidence attached to the Jira ticket or the pull request

## Documentation checklist

- [ ] Use case file updated
- [ ] Feature doc updated
- [ ] Architecture/stack doc updated if the design changed
- [ ] `docs/docs.md` updated if the high-level status changed
