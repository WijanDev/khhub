# KH Hub (Kingdom Hall Hub)

Gestor interno de congregación.

## Docs

- Product and architecture: [docs/docs.md](docs/docs.md)
- Use cases: [docs/use-cases/README.md](docs/use-cases/README.md)
- Agent workflow: [AGENTS.md](AGENTS.md)
- Feature entry skill: [.agents/skills/plan-feature/SKILL.md](.agents/skills/plan-feature/SKILL.md)
- Feature plans: [roadmap/plans/](roadmap/plans/README.md)
- Roadmap: [roadmap/roadmap.md](roadmap/roadmap.md)
- Git flow: [.agents/git-flow.md](.agents/git-flow.md). `main` is the live integration line. Ticket branches are `feat/KH-XXX-slug`. Pull requests target `main`.

## Local development

```bash
npm install
npm run db:migrate
npm run dev
```

Copy `apps/api/.dev.vars.example` to `apps/api/.dev.vars` and fill secrets before starting. The API listens on `http://localhost:8787` and the web app on `http://localhost:5173`.
