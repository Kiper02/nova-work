import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, extname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const sourceRoot = fileURLToPath(new URL('../../src', import.meta.url));

function sourceFiles(directory: string): string[] {
  const files: string[] = [];
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) {
      files.push(...sourceFiles(path));
    } else if (['.ts', '.tsx'].includes(extname(entry.name))) {
      files.push(path);
    }
  }
  return files;
}

function importTargets(content: string, file: string): readonly string[] {
  const targets: string[] = [];
  const pattern = /(?:from\s+|import\s*\()['"]([^'"]+)['"]/g;
  for (const match of content.matchAll(pattern)) {
    const specifier = match[1];
    if (specifier === undefined || !specifier.startsWith('.')) {
      continue;
    }
    const base = resolve(dirname(file), specifier.replace(/\.js$/, ''));
    const resolved =
      ['.ts', '.tsx', '/index.ts', '/index.tsx']
        .map((extension) => `${base}${extension}`)
        .find((candidate) => existsSync(candidate)) ?? base;
    targets.push(relative(sourceRoot, resolved).replaceAll('\\', '/'));
  }
  return targets;
}

const forbiddenImports: Readonly<Record<string, readonly string[]>> = {
  shared: ['/features/', '/entities/', '/widgets/', '/app/'],
  entities: ['/features/', '/widgets/', '/app/'],
  features: ['/widgets/', '/app/'],
  widgets: ['/app/'],
};

describe('web FSD boundaries', () => {
  const files = sourceFiles(sourceRoot);

  it('contains source files to audit', () => {
    expect(files.length).toBeGreaterThan(10);
  });

  it('keeps imports within allowed FSD layers', () => {
    const violations: string[] = [];
    for (const file of files) {
      const layer = relative(sourceRoot, file).split('/')[0] ?? '';
      const forbidden = forbiddenImports[layer] ?? [];
      for (const target of importTargets(readFileSync(file, 'utf8'), file)) {
        if (forbidden.some((fragment) => `/${target}`.includes(fragment))) {
          violations.push(`${relative(sourceRoot, file)} -> ${target}`);
        }
      }
    }
    expect(violations).toEqual([]);
  });

  it('keeps network access inside shared/api for all presentation layers', () => {
    const violations: string[] = [];
    for (const file of files) {
      const content = readFileSync(file, 'utf8');
      const relativePath = relative(sourceRoot, file).replaceAll('\\', '/');
      if (
        !relativePath.startsWith('shared/api/') &&
        /(?<!\.)\bfetch\s*\(|XMLHttpRequest/.test(content)
      ) {
        violations.push(`${relativePath}: direct network call`);
      }
    }
    expect(violations).toEqual([]);
  });
});
