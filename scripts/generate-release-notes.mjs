import { pathToFileURL } from 'node:url';

export const RELEASE_CONFIG_PATH = '.github/release.yml';
export const MAIN_BRANCH = 'main';

export function shouldGenerateReleaseNotes({ merged, baseRef } = {}) {
  return merged === true && baseRef === MAIN_BRANCH;
}

export function releaseTagForPullRequest(number) {
  const value = Number(number);
  if (!Number.isInteger(value) || value < 1) {
    throw new Error('A pull request number is required to name the release tag.');
  }
  return `notes-pr-${value}`;
}

export function generateReleaseNotes(pullRequest = {}) {
  const merged = pullRequest.merged === true || pullRequest.merged === 'true';
  const baseRef = String(pullRequest.baseRef ?? '');

  if (!merged) {
    throw new Error(
      'Release notes are generated only when the pull request merges.',
    );
  }

  if (baseRef !== MAIN_BRANCH) {
    throw new Error(
      'Release notes are generated only when the pull request merges to main.',
    );
  }

  const number = pullRequest.number;
  const title = String(pullRequest.title ?? '').trim();
  const author = String(pullRequest.author ?? '').trim();
  const htmlUrl = String(pullRequest.htmlUrl ?? '').trim();

  if (!number || !title) {
    throw new Error('A merged pull request needs a number and a title.');
  }

  const authorText = author ? ` by @${author}` : '';
  const linkText = htmlUrl ? ` ${htmlUrl}` : '';

  return [
    "## What's Changed",
    '',
    `* ${title}${authorText} in #${number}${linkText}`,
    '',
  ].join('\n');
}

function readPullRequestFromEnv(env = process.env) {
  return {
    merged: env.PR_MERGED === 'true' || env.PR_MERGED === true,
    baseRef: env.PR_BASE,
    number: env.PR_NUMBER,
    title: env.PR_TITLE,
    author: env.PR_AUTHOR,
    htmlUrl: env.PR_URL,
  };
}

function isDirectRun() {
  return Boolean(process.argv[1]) && import.meta.url === pathToFileURL(process.argv[1]).href;
}

if (isDirectRun()) {
  const pullRequest = readPullRequestFromEnv();

  if (!shouldGenerateReleaseNotes(pullRequest)) {
    console.log(
      'Release notes are generated only from a pull request that merges to main.',
    );
    process.exit(0);
  }

  try {
    process.stdout.write(generateReleaseNotes(pullRequest));
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  }
}
