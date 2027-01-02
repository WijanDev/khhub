import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vite-plus/test';
import {
  TEMPLATE_PATH,
  checkPullRequestBody,
  fillPullRequestBody,
  readPullRequestTemplate,
} from '../../scripts/fill-pull-request-body.mjs';

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');

function readRepoFile(relativePath: string): string {
  return readFileSync(join(repoRoot, relativePath), 'utf8');
}

describe('KH-51 pull request template', () => {
  it('keeps the repository template and asks for the Linear issue and how to test', () => {
    expect(existsSync(join(repoRoot, TEMPLATE_PATH))).toBe(true);

    const template = readPullRequestTemplate(repoRoot);
    expect(template).toMatch(/Linear issue/i);
    expect(template).not.toMatch(/Jira ticket/i);
    expect(template).toMatch(/How to test/i);
  });

  it('fills a new pull request body from the template with the ticket and how to test', () => {
    const body = fillPullRequestBody({
      ticket: 'KH-51',
      howToTest: 'npm test && npm run typecheck',
      summary: 'Fill the pull request body from the repository template',
    });

    expect(body).toMatch(/## Linear issue/);
    expect(body).toMatch(/KH-51/);
    expect(body).toMatch(/## How to test/);
    expect(body).toMatch(/npm test && npm run typecheck/);
    expect(checkPullRequestBody(body).ok).toBe(true);
  });

  it('fails when the body is still the unfilled template', () => {
    const template = readRepoFile('.github/pull_request_template.md');
    const result = checkPullRequestBody(template);

    expect(result.ok).toBe(false);
    expect(result.errors.join('\n')).toMatch(/Linear issue/i);
    expect(result.errors.join('\n')).toMatch(/how to test/i);
  });

  it('fails when the body has no Linear issue', () => {
    const result = checkPullRequestBody(`## Linear issue

## How to test

npm test
`);

    expect(result.ok).toBe(false);
    expect(result.errors.join('\n')).toMatch(/Linear issue/i);
  });

  it('fails when the body has no how to test notes', () => {
    const result = checkPullRequestBody(`## Linear issue

KH-51

## How to test

`);

    expect(result.ok).toBe(false);
    expect(result.errors.join('\n')).toMatch(/how to test/i);
  });

  it('tells the synchronizer to fill the pull request body from the repository template', () => {
    const sync = readRepoFile('.agents/skills/synchronize/SKILL.md');
    const gitFlow = readRepoFile('.agents/git-flow.md');
    const docs = readRepoFile('docs/features/pull-request-template.md');

    expect(sync).toMatch(/pull_request_template\.md/);
    expect(sync).toMatch(/Linear issue/);
    expect(sync).toMatch(/how to test/i);
    expect(gitFlow).toMatch(/pull_request_template\.md/);
    expect(docs).toMatch(/KH-51/);
    expect(docs).toMatch(/Linear issue/);
    expect(docs).toMatch(/how to test/i);
  });

  it('leaves KH-27 lint, KH-34 auto-merge, and GitHub admin settings unchanged', () => {
    const ci = readRepoFile('.github/workflows/ci.yml');
    const autoMerge = readRepoFile('.github/workflows/auto-merge.yml');
    const ruleset = readRepoFile('.github/rulesets/development-shield.json');
    const docs = readRepoFile('docs/features/pull-request-template.md');

    expect(ci).not.toMatch(/eslint/i);
    expect(autoMerge).toMatch(/auto-merge/i);
    expect(ruleset).toMatch(/Run Tests & Coverage/);
    expect(docs).toMatch(/KH-27/);
    expect(docs).toMatch(/KH-34/);
    expect(docs).toMatch(/does not change GitHub admin settings/i);
    expect(existsSync(join(repoRoot, '.github/workflows/pull-request-body.yml'))).toBe(
      false,
    );
  });
});
