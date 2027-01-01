import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

export const TEMPLATE_PATH = '.github/pull_request_template.md';

const UNPADDED_JIRA_KEY = /\bKH-[1-9]\d*\b/;
const PLACEHOLDER = /<!--[\s\S]*?-->/;

export function readPullRequestTemplate(repoRoot = process.cwd()) {
  return readFileSync(join(repoRoot, TEMPLATE_PATH), 'utf8');
}

function sectionBody(markdown, heading) {
  const pattern = new RegExp(
    `^## ${heading}\\s*\\n([\\s\\S]*?)(?=^## |$)`,
    'im',
  );
  const match = String(markdown ?? '').match(pattern);
  return match ? match[1].trim() : '';
}

function isFilledSection(text) {
  const value = String(text ?? '').trim();
  return Boolean(value) && !PLACEHOLDER.test(value);
}

export function fillPullRequestBody({
  ticket,
  howToTest,
  summary = '',
  template,
} = {}) {
  const source = template ?? readPullRequestTemplate();
  const ticketText = String(ticket ?? '').trim();
  const howToTestText = String(howToTest ?? '').trim();
  const summaryText = String(summary ?? '').trim();

  return source
    .replace(
      /## Linear issue\s*\n+<!--[\s\S]*?-->/,
      `## Linear issue\n\n${ticketText}`,
    )
    .replace(
      /## Summary\s*\n+<!--[\s\S]*?-->/,
      `## Summary\n\n${summaryText || 'See the Linear issue.'}`,
    )
    .replace(
      /## How to test\s*\n+<!--[\s\S]*?-->/,
      `## How to test\n\n${howToTestText}`,
    );
}

export function checkPullRequestBody(body) {
  const errors = [];
  const ticketSection = sectionBody(body, 'Linear issue');
  const howToTestSection = sectionBody(body, 'How to test');

  if (!isFilledSection(ticketSection) || !UNPADDED_JIRA_KEY.test(ticketSection)) {
    errors.push('The pull request body has no filled Linear issue.');
  }

  if (!isFilledSection(howToTestSection)) {
    errors.push('The pull request body has no how to test notes.');
  }

  return { ok: errors.length === 0, errors };
}

function isDirectRun() {
  return Boolean(process.argv[1]) && import.meta.url === pathToFileURL(process.argv[1]).href;
}

if (isDirectRun()) {
  const ticket = process.env.LINEAR_TICKET ?? process.env.JIRA_TICKET;
  const howToTest = process.env.HOW_TO_TEST;
  const summary = process.env.PR_SUMMARY ?? '';
  const body = process.env.PR_BODY;

  try {
    if (body) {
      const result = checkPullRequestBody(body);
      if (!result.ok) {
        for (const error of result.errors) {
          console.error(error);
        }
        process.exit(1);
      }
      console.log('The pull request body includes the Linear issue and how to test.');
    } else {
      if (!ticket || !howToTest) {
        console.error('LINEAR_TICKET and HOW_TO_TEST are required to fill the body');
        process.exit(1);
      }
      process.stdout.write(
        fillPullRequestBody({ ticket, howToTest, summary }),
      );
    }
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  }
}
