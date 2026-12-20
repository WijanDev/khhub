# KH-108 — Wire Vitest browser evidence after Vite+

- **Status:** backlog
- **Priority:** P1
- **Area:** tooling
- **Depends on:** KH-109
- **Use cases:** none (chore: test infrastructure)

## Problem

The workflow requires ticket evidence: any proof that the outcome is true, preferring more proof and E2E proof. Until Vite+ lands, browser captures are one local option among tests, HTTP transcripts, and CLI output. The target runner is Vitest browser mode on Vite+, which uses Playwright as the browser provider.

## Outcome

- Browser-mode specs live with the Vitest suite
- Playwright is installed as the Vitest browser provider, not as a second test runner
- Proving screenshots are copied to `evidence/<ticket-id>/`
- Raw browser artifacts stay gitignored
- CI can run the browser suite against the local app
- Agent docs already updated by KH-109 stay aligned with the working commands

## References

- [KH-109](./KH-109-migrate-vite-plus.md)
- [`evidence/README.md`](../../evidence/README.md)
- [`.agents/workflow.md`](../../.agents/workflow.md)
