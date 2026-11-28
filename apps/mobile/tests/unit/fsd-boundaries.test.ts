import { readdirSync, readFileSync } from 'node:fs';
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
    const resolved = resolve(dirname(file), specifier.replace(/\.js$/, '.ts'));
    targets.push(relative(sourceRoot, resolved).replaceAll('\\', '/'));
  }
  return targets;
}

const forbiddenImports: Readonly<Record<string, readonly string[]>> = {
  shared: ['/features/', '/entities/', '/screens/', '/app'],
  entities: ['/features/', '/screens/', '/app'],
  features: ['/screens/', '/app'],
  screens: ['/app'],
};

describe('mobile FSD boundaries', () => {
  const files = sourceFiles(sourceRoot);

  it('contains source files to audit', () => {
    expect(files.length).toBeGreaterThan(8);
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

  it('keeps network access inside shared/api and never imports UI frameworks in TSX', () => {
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
      if (file.endsWith('.tsx')) {
        if (/from ['"](?:react|react-native|expo|@tanstack\/|react-hook-form)/.test(content)) {
          violations.push(`${relativePath}: UI framework import`);
        }
        if (/(?<![\w$])<[a-zA-Z][a-zA-Z0-9-]*[\s/>]/.test(content)) {
          violations.push(`${relativePath}: JSX markup`);
        }
      }
    }
    expect(violations).toEqual([]);
  });
});
