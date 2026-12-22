import { spawnSync } from 'node:child_process';
import { hasFailingReview } from './merge-policy.mjs';

const repo = process.env.REPO;
const pr = process.env.PR_NUMBER;

if (!repo || !pr) {
  console.error('REPO and PR_NUMBER are required');
  process.exit(1);
}

const result = spawnSync(
  'gh',
  ['api', '--paginate', '--slurp', `repos/${repo}/pulls/${pr}/reviews`],
  { encoding: 'utf8' },
);

if (result.status !== 0) {
  console.error(result.stderr || result.stdout);
  process.exit(result.status ?? 1);
}

const reviews = JSON.parse(result.stdout || '[]').flat();

if (hasFailingReview(reviews)) {
  console.error('A review requests changes. Auto-merge stays off until that review is replaced.');
  process.exit(1);
}

console.log('No failing reviews.');
