import { spawnSync } from 'node:child_process';
import { appendFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

export function parseNpmAuditJson(text) {
  let report;

  try {
    report = JSON.parse(text);
  } catch {
    throw new Error('npm audit did not return a vulnerability report');
  }

  if (!report || typeof report !== 'object' || !report.metadata?.vulnerabilities) {
    throw new Error('npm audit did not return a vulnerability report');
  }

  return report;
}

export function formatNpmAuditSummary(report) {
  const counts = report.metadata.vulnerabilities;
  const lines = [
    'npm audit vulnerability report',
    `total: ${counts.total ?? 0}`,
    `critical: ${counts.critical ?? 0}`,
    `high: ${counts.high ?? 0}`,
    `moderate: ${counts.moderate ?? 0}`,
    `low: ${counts.low ?? 0}`,
    `info: ${counts.info ?? 0}`,
  ];

  const vulnerabilities = report.vulnerabilities ?? {};
  for (const name of Object.keys(vulnerabilities).sort()) {
    const severity = vulnerabilities[name]?.severity ?? 'unknown';
    lines.push(`- ${name}: ${severity}`);
  }

  return `${lines.join('\n')}\n`;
}

function writeStepSummary(summary) {
  const summaryPath = process.env.GITHUB_STEP_SUMMARY;
  if (!summaryPath) {
    return;
  }

  appendFileSync(summaryPath, `## Dependency audit\n\n\`\`\`\n${summary}\`\`\`\n`);
}

export function runNpmAuditReport({
  spawn = spawnSync,
  stdout = process.stdout,
  stderr = process.stderr,
} = {}) {
  const jsonResult = spawn('npm', ['audit', '--json'], {
    encoding: 'utf8',
    maxBuffer: 20 * 1024 * 1024,
  });

  try {
    const report = parseNpmAuditJson(jsonResult.stdout ?? '');
    const summary = formatNpmAuditSummary(report);
    stdout.write(summary);
    writeStepSummary(summary);

    const humanResult = spawn('npm', ['audit'], {
      encoding: 'utf8',
      maxBuffer: 20 * 1024 * 1024,
    });
    if (humanResult.stdout) {
      stdout.write(humanResult.stdout);
    }
    if (humanResult.stderr) {
      stderr.write(humanResult.stderr);
    }

    stdout.write(
      'npm audit finished. Findings are reported above. This job does not upgrade packages.\n',
    );
    return 0;
  } catch (error) {
    const detail = jsonResult.stderr || jsonResult.stdout || error.message;
    stderr.write(`${detail}\n`);
    return jsonResult.status && jsonResult.status !== 0 ? jsonResult.status : 1;
  }
}

const isDirectRun = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;

if (isDirectRun) {
  process.exit(runNpmAuditReport());
}
