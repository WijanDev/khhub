import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vite-plus/test';

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');

const LOCKED = {
  background: '#f6f1e8',
  foreground: '#2c2a28',
  primary: '#2c4460',
  card: '#fbf8f3',
} as const;

function readRepoFile(relativePath: string): string {
  return readFileSync(join(repoRoot, relativePath), 'utf8');
}

function collectFiles(dir: string, extensions: string[]): string[] {
  if (!existsSync(dir)) {
    return [];
  }

  const files: string[] = [];
  for (const entry of readdirSync(dir)) {
    const fullPath = join(dir, entry);
    if (statSync(fullPath).isDirectory()) {
      files.push(...collectFiles(fullPath, extensions));
    } else if (extensions.some((extension) => fullPath.endsWith(extension))) {
      files.push(fullPath);
    }
  }
  return files;
}

function hexToRgb(hex: string): [number, number, number] {
  const value = hex.replace('#', '');
  return [
    Number.parseInt(value.slice(0, 2), 16) / 255,
    Number.parseInt(value.slice(2, 4), 16) / 255,
    Number.parseInt(value.slice(4, 6), 16) / 255,
  ];
}

function linearize(channel: number): number {
  return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
}

function relativeLuminance(hex: string): number {
  const [red, green, blue] = hexToRgb(hex).map(linearize);
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

function contrastRatio(foreground: string, background: string): number {
  const first = relativeLuminance(foreground);
  const second = relativeLuminance(background);
  const [lighter, darker] = first > second ? [first, second] : [second, first];
  return (lighter + 0.05) / (darker + 0.05);
}

function cssVariable(css: string, name: string): string {
  const match = css.match(new RegExp(`${name}:\\s*([^;]+);`));
  expect(match, name).toBeTruthy();
  return match![1].trim();
}

describe('sober elegant visual tokens', () => {
  const css = readRepoFile('src/shared/infrastructure/styles/global.css');

  it('locks the light paper palette and one readable sans', () => {
    expect(css).toContain(`--background: ${LOCKED.background}`);
    expect(css).toContain(`--foreground: ${LOCKED.foreground}`);
    expect(css).toContain(`--primary: ${LOCKED.primary}`);
    expect(css).toContain(`--card: ${LOCKED.card}`);
    expect(css).toMatch(/--font-sans:\s*'DM Sans'/);
    expect(css).toMatch(/--font-mono:\s*ui-monospace/);
    expect(css).not.toMatch(/JetBrains Mono/);
    expect(css).not.toMatch(/Dark Cyberpunk/);
    expect(css).not.toMatch(/oklch\(0\.06/);
    expect(css).not.toMatch(/oklch\(0\.75 0\.18 200\)/);
  });

  it('keeps Tailwind 4 theme tokens mapped from :root', () => {
    expect(css).toContain('@theme inline');
    expect(css).toContain('--color-background: var(--background)');
    expect(css).toContain('--color-primary: var(--primary)');
    expect(css).toContain('--font-sans: var(--font-sans)');
  });

  it('meets WCAG 2.2 AA contrast for normal text on paper surfaces', () => {
    const background = cssVariable(css, '--background');
    const foreground = cssVariable(css, '--foreground');
    const card = cssVariable(css, '--card');
    const primary = cssVariable(css, '--primary');
    const primaryForeground = cssVariable(css, '--primary-foreground');
    const mutedForeground = cssVariable(css, '--muted-foreground');

    expect(contrastRatio(foreground, background)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(foreground, card)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(primary, background)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(primaryForeground, primary)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(mutedForeground, background)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(mutedForeground, card)).toBeGreaterThanOrEqual(4.5);
  });

  it('replaces the Vite favicon with a plain KH Hub mark in the locked palette', () => {
    const root = readRepoFile('src/shared/presentation/routing/root.tsx');
    expect(root).not.toContain('/vite.svg');
    expect(root).toMatch(/href: '\/kh-hub\.svg'/);
    expect(existsSync(join(repoRoot, 'public/kh-hub.svg'))).toBe(true);
    const mark = readRepoFile('public/kh-hub.svg');
    expect(mark).toContain(LOCKED.primary);
    expect(mark).toContain(LOCKED.background);
    expect(mark).not.toMatch(/linearGradient|#41D1FF|#BD34FE/i);
    expect(root).not.toContain('JetBrains+Mono');
  });

  it('strips cyberpunk decoration from current UI sources', () => {
    const files = collectFiles(join(repoRoot, 'src'), ['.tsx', '.ts', '.css']);
    const joined = files.map((file) => readFileSync(file, 'utf8')).join('\n');

    expect(joined).not.toMatch(/bg-gradient-to-/);
    expect(joined).not.toMatch(/bg-clip-text/);
    expect(joined).not.toMatch(/backdrop-blur/);
    expect(joined).not.toMatch(/animate-ping/);
    expect(joined).not.toMatch(/blur-\[/);
    expect(joined).not.toMatch(/JetBrains/);
    expect(joined).not.toMatch(/jw\.org/i);
  });
});
