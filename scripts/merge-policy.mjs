export const REQUIRED_CHECKS = [
  'Run Tests & Coverage',
  'SonarCloud Code Analysis',
  'Typecheck',
  'No failing reviews',
];

export const SENSITIVE_PATTERNS = [
  { pattern: '/src/server/auth/', category: 'auth and session' },
  { pattern: '/src/server/env.ts', category: 'auth and session' },
  { pattern: '/src/server/db/schema.ts', category: 'auth and session' },
  { pattern: '/src/features/auth/', category: 'auth and session' },
  { pattern: '/src/routes/api/auth/', category: 'auth and session' },
  { pattern: '/src/routes/auth*.tsx', category: 'auth and session' },
  { pattern: '/src/functions/middleware.ts', category: 'auth and session' },
  { pattern: '/src/functions/admin.ts', category: 'auth and session' },
  { pattern: '/src/functions/storage-auth.ts', category: 'auth and session' },
  { pattern: '/src/functions/storage-middleware.ts', category: 'auth and session' },
  { pattern: '/src/shared/infrastructure/lib/auth-client.ts', category: 'auth and session' },
  { pattern: '/src/shared/types/auth.ts', category: 'auth and session' },
  { pattern: '/migrations/', category: 'D1 migrations' },
  { pattern: '/.github/workflows/', category: 'CI workflows' },
  { pattern: '/wrangler.jsonc', category: 'Wrangler and secrets config' },
  { pattern: '/wrangler.toml', category: 'Wrangler and secrets config' },
  { pattern: '/.dev.vars', category: 'Wrangler and secrets config' },
  { pattern: '/.dev.vars.example', category: 'Wrangler and secrets config' },
  { pattern: '/.dev.vars.*', category: 'Wrangler and secrets config' },
  { pattern: '/.agents/', category: 'agent permissions and branch rules' },
  { pattern: '/AGENTS.md', category: 'agent permissions and branch rules' },
  { pattern: '/.cursor/rules/', category: 'agent permissions and branch rules' },
  { pattern: '/.github/CODEOWNERS', category: 'agent permissions and branch rules' },
  { pattern: '/.github/rulesets/', category: 'agent permissions and branch rules' },
  { pattern: '/scripts/merge-policy.mjs', category: 'agent permissions and branch rules' },
  { pattern: '/scripts/enable-auto-merge.mjs', category: 'agent permissions and branch rules' },
  { pattern: '/scripts/check-reviews.mjs', category: 'agent permissions and branch rules' },
  { pattern: '/scripts/generate-route-tree.mjs', category: 'agent permissions and branch rules' },
  { pattern: '/scripts/apply-development-shield.mjs', category: 'agent permissions and branch rules' },
];

function escapeRegex(value) {
  return value.replace(/[.+^${}()|[\]\\]/g, '\\$&');
}

export function matchesSensitivePattern(filePath) {
  const path = filePath.startsWith('/') ? filePath : `/${filePath}`;

  for (const rule of SENSITIVE_PATTERNS) {
    const source = rule.pattern.split('*').map(escapeRegex).join('[^/]*');
    const expression = rule.pattern.endsWith('/') ? `^${source}` : `^${source}$`;
    if (new RegExp(expression).test(path)) {
      return rule;
    }
  }

  return null;
}

const DECISIVE_REVIEW_STATES = new Set(['APPROVED', 'CHANGES_REQUESTED', 'DISMISSED']);

export function pathsFromPullRequestFiles(pages) {
  const files = Array.isArray(pages[0]) ? pages.flat() : pages;

  return files.flatMap((file) => {
    if (typeof file === 'string') {
      return [file];
    }

    return [file.filename, file.previous_filename].filter(Boolean);
  });
}

export function hasFailingReview(reviews) {
  const latest = new Map();

  reviews.forEach((review, index) => {
    if (!DECISIVE_REVIEW_STATES.has(review.state)) {
      return;
    }

    const login = review.user?.login ?? review.user ?? `unknown-${index}`;
    const submittedAt = review.submitted_at ?? '';
    const previous = latest.get(login);

    if (
      !previous ||
      submittedAt > previous.submittedAt ||
      (submittedAt === previous.submittedAt && index > previous.index)
    ) {
      latest.set(login, { state: review.state, submittedAt, index });
    }
  });

  return [...latest.values()].some((review) => review.state === 'CHANGES_REQUESTED');
}

export function requiredChecksAreGreen(checks, required = REQUIRED_CHECKS) {
  return required.every((name) =>
    checks.some((check) => check.name === name && check.conclusion === 'success'),
  );
}

function sensitiveHits(files) {
  return files.flatMap((file) => {
    const match = matchesSensitivePattern(file);
    return match ? [{ file, pattern: match.pattern, category: match.category }] : [];
  });
}

export function canQueueAutoMerge({ files, reviews = [], draft = false }) {
  if (draft) {
    return { autoMerge: false, reason: 'draft' };
  }

  const sensitive = sensitiveHits(files);
  if (sensitive.length > 0) {
    return { autoMerge: false, reason: 'sensitive path', sensitive };
  }

  if (hasFailingReview(reviews)) {
    return { autoMerge: false, reason: 'failing review' };
  }

  return { autoMerge: true, reason: 'low or medium risk' };
}

export function canCompleteAutoMerge({ files, reviews = [], checks = [], draft = false, requiredChecks }) {
  const queued = canQueueAutoMerge({ files, reviews, draft });
  if (!queued.autoMerge) {
    return queued;
  }

  if (!requiredChecksAreGreen(checks, requiredChecks ?? REQUIRED_CHECKS)) {
    return { autoMerge: false, reason: 'required checks are not green' };
  }

  return { autoMerge: true, reason: 'required checks are green and no review requests changes' };
}

export function renderCodeowners() {
  const header = [
    '# Sensitive paths require a human merge.',
    '# GitHub auto-merge is only for low and medium risk pull requests.',
    '# Required checks still apply. Nobody in this file can bypass them.',
    '',
  ];
  const rules = SENSITIVE_PATTERNS.map((rule) => `${rule.pattern} @WijanDev`);
  return `${header.join('\n')}\n${rules.join('\n')}\n`;
}

export function developmentShieldRuleset() {
  return {
    name: 'Development shield',
    target: 'branch',
    enforcement: 'active',
    bypass_actors: [],
    conditions: {
      ref_name: {
        include: ['~DEFAULT_BRANCH'],
        exclude: [],
      },
    },
    rules: [
      { type: 'deletion' },
      { type: 'non_fast_forward' },
      {
        type: 'pull_request',
        parameters: {
          required_approving_review_count: 0,
          dismiss_stale_reviews_on_push: true,
          required_reviewers: [],
          require_code_owner_review: true,
          require_last_push_approval: false,
          required_review_thread_resolution: false,
          require_extra_approval_for_unattributed_changes: true,
          allowed_merge_methods: ['merge', 'squash', 'rebase'],
        },
      },
      {
        type: 'code_quality',
        parameters: {
          severity: 'warnings',
        },
      },
      {
        type: 'required_status_checks',
        parameters: {
          strict_required_status_checks_policy: false,
          do_not_enforce_on_create: true,
          required_status_checks: REQUIRED_CHECKS.map((context) => ({ context })),
        },
      },
    ],
  };
}
