# KH-106 — Agent operating system and E2E development loop

- **Status:** done
- **Priority:** P1
- **Area:** tooling
- **Use cases:** none (chore: process setup)

## Summary

Defined the always-on agent contract, `.agents/` workflow, skills, use-case catalog, tests-as-acceptance rule, and the requirement that every development change updates implicated docs and roadmap tickets.

## Outcome

- [`AGENTS.md`](../../AGENTS.md) is the agent README
- [`.agents/`](../../.agents/README.md) holds workflow, practices, use-case rules, skills, and templates
- [`.cursor/rules/development-loop.mdc`](../../.cursor/rules/development-loop.mdc) keeps the loop always on in Cursor
- [`docs/use-cases/`](../../docs/use-cases/README.md) catalogs current flows and acceptance-test gaps
- README, `docs/docs.md`, and this roadmap point at the new sources of truth

Unification coding (KH-020 / KH-021) starts only when the user asks.

## References

- [AGENTS.md](../../AGENTS.md)
- [.agents/workflow.md](../../.agents/workflow.md)
- [docs/use-cases/README.md](../../docs/use-cases/README.md)
