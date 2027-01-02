# KH Hub (Kingdom Hall Hub)

Gestor interno de congregación.

KH Hub is an internal congregation manager. One tenant is one congregation. The generic tenant and user admin is the platform underneath. A global admin can invite anyone. A coordinator invites publishers to the assigned congregation, including an elder or a responsible person invited as publisher. Publishers are congregation records; a login may link to a publisher, and not every publisher has an account. Congregation records start in the central D1, scoped by tenant, through a tenant-scoped data layer. A later hybrid keeps that D1 as the control plane and gives each congregation its own database. The product is invite-only. Cloudflare stays. Public hosting stays parked. Local and development environments use fake data only. Real congregation personal data stays off until residency and the security bar are confirmed.

## Docs

- Product and architecture: [docs/docs.md](docs/docs.md)
- Use cases: [docs/use-cases/README.md](docs/use-cases/README.md)
- Agent workflow: [AGENTS.md](AGENTS.md)
- Feature entry skill: [.agents/skills/plan-feature/SKILL.md](.agents/skills/plan-feature/SKILL.md)
- Tickets: [Linear team KH Hub](https://linear.app/kingdom-hall-hub/team/KH/overview). Linear is the only ticket store.
- Feature plans: Linear issue and orchestrator handoff. Do not commit plans to git
- Unification process: [roadmap/unify-tanstack-start.md](roadmap/unify-tanstack-start.md)
- Git flow: [.agents/git-flow.md](.agents/git-flow.md). `main` is the live integration line. Ticket branches are `feat/KH-<linear-key>-slug`. Pull requests target `main`.

## Local development

```bash
npm install
npm run db:migrate
npm run dev
```

Copy `.dev.vars.example` to `.dev.vars` and fill secrets before starting. Generate `AUTH_SECRET` with `openssl rand -base64 32`. The Start app listens on `http://localhost:3000`.

After `npm run db:migrate`, create the first local admin with `BOOTSTRAP_ADMIN_EMAIL` and `BOOTSTRAP_ADMIN_PASSWORD` in `.dev.vars`, then `npm run bootstrap:admin`. Sign in at `/auth/signin`. Public signup is closed. New accounts come from invitations.

Local D1, KV, and R2 state lives in root `.wrangler/state` for `khhub-start-db`, `CACHE`, and `khhub-start-storage`. Plugin 2 `persistState` keeps that path so `npm run db:migrate` and `npm run dev` share one database. `npm run db:migrate` applies root `migrations/` to that local D1. API-era local data stayed in the deleted tree’s persist path and is not copied. To reset the Start database, delete root `.wrangler/state` and migrate again.
