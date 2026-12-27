# Release notes

KH-53 generates release notes from pull requests that merge to `main`. Merged pull requests are the record of what shipped. KH-44 already treats that merge as the moment a ticket is Finalizado, so the same merge is the source for these notes.

Nothing wrote release notes from those pull requests before this change. GitHub automatically generated release notes list merged pull requests. This repository uses that generator.

## What generates the notes

| Piece | Role |
| --- | --- |
| [`.github/release.yml`](../../.github/release.yml) | Configures GitHub generated notes. The `What's Changed` category uses the `*` catch-all so every merged pull request can appear |
| [`scripts/generate-release-notes.mjs`](../../scripts/generate-release-notes.mjs) | Accepts a pull request only when it merged to `main`. Writes a local preview of the note line |
| [`.github/workflows/release-notes.yml`](../../.github/workflows/release-notes.yml) | Runs when a pull request closes against `main`. If the pull request merged, it publishes a GitHub Release whose body is `gh release create --generate-notes` |

GitHub's generate-notes API builds markdown from merged pull requests since the previous tag. The workflow saves that body on a GitHub Release tagged `notes-pr-<number>` and marked as a prerelease. Public hosting stays parked. These releases are notes, not a deploy.

A pull request that closes without merging does not generate notes. A merge to a branch other than `main` does not generate notes.

Auto-merge queues the merge with the repository secret `AUTO_MERGE_TOKEN`. GitHub does not start this workflow, CI on `main`, or Sonar on `main` when the merge used `GITHUB_TOKEN`. The Auto-merge workflow fails when `AUTO_MERGE_TOKEN` is missing and does not fall back to `GITHUB_TOKEN`.

## Out of scope

- Lint and typecheck (KH-27)
- GitHub auto-merge gates (KH-34)
- The KH-44 status loop
- A coverage gate in CI. Coverage gating stays on the Sonar quality gate
- Changing GitHub admin settings, required checks, or [`.github/rulesets/development-shield.json`](../../.github/rulesets/development-shield.json)
- Public hosting or deploy

This ticket does not change KH-27 or KH-34.
