import { spawnSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';

export const UNPADDED_JIRA_KEY = /\bKH-[1-9]\d*\b/;

export function hasUnpaddedJiraKey(text) {
  return UNPADDED_JIRA_KEY.test(String(text ?? ''));
}

function firstLine(message) {
  return String(message ?? '').split('\n')[0];
}

export const DEPENDABOT_AUTHOR = 'dependabot[bot]';

export function checkJiraKey({ title, commits, author }) {
  if (author === DEPENDABOT_AUTHOR) {
    return { ok: true, errors: [] };
  }

  const errors = [];

  if (!hasUnpaddedJiraKey(title)) {
    errors.push('The pull request title has no unpadded Linear key (KH-N).');
  }

  for (const commit of commits ?? []) {
    const parents = commit.parents ?? [];
    if (parents.length > 1) {
      continue;
    }
    if (!hasUnpaddedJiraKey(commit.message)) {
      errors.push(
        `A commit message has no unpadded Linear key (KH-N): ${firstLine(commit.message)}`,
      );
    }
  }

  return { ok: errors.length === 0, errors };
}

export function parseGitLog(output) {
  return String(output ?? '')
    .split('\x1e')
    .map((entry) => entry.replace(/^\n/, '').trimEnd())
    .filter((entry) => entry.trim())
    .map((entry) => {
      const [sha, parents, ...messageParts] = entry.split('\x00');
      return {
        sha,
        parents: String(parents ?? '')
          .trim()
          .split(/\s+/)
          .filter(Boolean),
        message: messageParts.join('\x00').trim(),
      };
    });
}

function readCommitsFromGit(baseSha, headSha) {
  const result = spawnSync(
    'git',
    ['log', '--format=%H%x00%P%x00%B%x1e', `${baseSha}..${headSha}`],
    { encoding: 'utf8' },
  );

  if (result.status !== 0) {
    throw new Error(result.stderr || result.stdout || 'git log failed');
  }

  return parseGitLog(result.stdout);
}

function isDirectRun() {
  return Boolean(process.argv[1]) && import.meta.url === pathToFileURL(process.argv[1]).href;
}

if (isDirectRun()) {
  const title = process.env.PR_TITLE;
  const author = process.env.PR_AUTHOR;
  const baseSha = process.env.BASE_SHA;
  const headSha = process.env.HEAD_SHA;

  if (!title || !baseSha || !headSha) {
    console.error('PR_TITLE, BASE_SHA, and HEAD_SHA are required');
    process.exit(1);
  }

  try {
    const commits = readCommitsFromGit(baseSha, headSha);
    const result = checkJiraKey({ title, commits, author });

    if (!result.ok) {
      for (const error of result.errors) {
        console.error(error);
      }
      process.exit(1);
    }

    if (author === DEPENDABOT_AUTHOR) {
      console.log('Dependabot pull requests are exempt from the Linear key check.');
    } else {
      console.log('The pull request title and commit messages include an unpadded Linear key.');
    }
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  }
}
