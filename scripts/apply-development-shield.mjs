import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const repo = process.env.REPO ?? 'WijanDev/khhub';
const rulesetId = process.env.RULESET_ID ?? '11570086';
const rulesetPath = join(
  dirname(fileURLToPath(import.meta.url)),
  '../.github/rulesets/development-shield.json',
);

function gh(args, input) {
  const result = spawnSync('gh', args, { encoding: 'utf8', input });
  if (result.status !== 0) {
    console.error(result.stderr || result.stdout);
    process.exit(result.status ?? 1);
  }
  return result.stdout;
}

gh(
  ['api', '--method', 'PATCH', `repos/${repo}`, '--input', '-'],
  JSON.stringify({ allow_auto_merge: true }),
);

const updated = gh(
  ['api', '--method', 'PUT', `repos/${repo}/rulesets/${rulesetId}`, '--input', '-'],
  readFileSync(rulesetPath, 'utf8'),
);

console.log(updated);
