import { spawnSync } from 'node:child_process';
import { canQueueAutoMerge, pathsFromPullRequestFiles } from './merge-policy.mjs';

const repo = process.env.REPO;
const pr = process.env.PR_NUMBER;

if (!process.env.GH_TOKEN) {
  console.error(
    'AUTO_MERGE_TOKEN is required. Refusing to fall back to GITHUB_TOKEN.',
  );
  process.exit(1);
}

if (!repo || !pr) {
  console.error('REPO and PR_NUMBER are required');
  process.exit(1);
}

function runGh(args) {
  const result = spawnSync('gh', args, {
    encoding: 'utf8',
    maxBuffer: 20 * 1024 * 1024,
  });
  return {
    status: result.error ? 1 : (result.status ?? 1),
    stdout: result.stdout ?? '',
    stderr: result.stderr || (result.error ? String(result.error) : ''),
  };
}

function benignAutoMergeError(text) {
  return /not allowed|not enabled|auto-merge is not enabled|already merged/i.test(text);
}

const filesResult = runGh([
  'api',
  '--paginate',
  '--slurp',
  `repos/${repo}/pulls/${pr}/files`,
]);

if (filesResult.status !== 0) {
  console.error(filesResult.stderr || filesResult.stdout);
  process.exit(filesResult.status);
}

const reviewsResult = runGh([
  'api',
  '--paginate',
  '--slurp',
  `repos/${repo}/pulls/${pr}/reviews`,
]);

if (reviewsResult.status !== 0) {
  console.error(reviewsResult.stderr || reviewsResult.stdout);
  process.exit(reviewsResult.status);
}

const files = pathsFromPullRequestFiles(JSON.parse(filesResult.stdout || '[]'));
const reviews = JSON.parse(reviewsResult.stdout || '[]').flat();
const decision = canQueueAutoMerge({
  files,
  reviews,
  draft: process.env.PR_DRAFT === 'true',
});

console.log(JSON.stringify(decision));

if (decision.autoMerge) {
  const queued = runGh(['pr', 'merge', pr, '--repo', repo, '--auto', '--squash']);
  if (queued.status !== 0) {
    const message = `${queued.stderr}\n${queued.stdout}`;
    if (benignAutoMergeError(message)) {
      console.log(message.trim());
      process.exit(0);
    }
    console.error(message.trim());
    process.exit(queued.status);
  }
  console.log(queued.stdout.trim());
  process.exit(0);
}

const disabled = runGh(['pr', 'merge', pr, '--repo', repo, '--disable-auto']);
if (disabled.status !== 0) {
  const message = `${disabled.stderr}\n${disabled.stdout}`;
  if (benignAutoMergeError(message)) {
    console.log(message.trim());
    process.exit(0);
  }
  console.error(message.trim());
  process.exit(disabled.status);
}

console.log(disabled.stdout.trim() || 'Auto-merge disabled.');
