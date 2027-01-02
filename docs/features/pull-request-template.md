# Pull request template

KH-51 fills a new pull request body from the repository template. The template asks for the Linear issue and how to test. Filling those notes gives reviewers and KH-44 a consistent body.

The template lives at [`.github/pull_request_template.md`](../../.github/pull_request_template.md). GitHub uses that file for a browser pull request after the template is on `main`. Agents that open a pull request through the API fill the same template themselves.

## What the template asks for

| Section | What to fill |
| --- | --- |
| Linear issue | The unpadded Linear key, such as `KH-51` |
| Summary | What the pull request changes |
| How to test | Commands and steps a reviewer can run |

[`scripts/fill-pull-request-body.mjs`](../../scripts/fill-pull-request-body.mjs) copies the template and writes the Linear issue and how-to-test notes into those sections. An unfilled template, a body with no Linear issue, or a body with no how-to-test notes is not a filled body.

## Agent loop

The synchronizer fills the pull request body from the repository template when it opens a pull request against `main`. The body includes the Linear issue and how to test. See [`.agents/skills/synchronize/SKILL.md`](../../.agents/skills/synchronize/SKILL.md) and [`.agents/git-flow.md`](../../.agents/git-flow.md).

## Out of scope

- Lint and typecheck (KH-27)
- GitHub auto-merge gates (KH-34)
- The KH-44 status loop
- The KH-50 Linear-key check
- Changing GitHub admin settings, required checks, or [`.github/rulesets/development-shield.json`](../../.github/rulesets/development-shield.json)

This ticket does not change GitHub admin settings.
