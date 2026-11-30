import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  checkEnvExample,
  parseEnvExample,
  selfCheckEnvExample,
} from '../../src/infrastructure/config/environment-self-check.js';

const template = readFileSync(new URL('../../../../.env.example', import.meta.url), 'utf8');

describe('environment self-check', () => {
  it('finds and validates the repository template', () => {
    const result = selfCheckEnvExample();

    expect(result.path).toMatch(/\.env\.example$/);
    expect(result.ok).toBe(true);
    expect(result.keys).toContain('S3_PUBLIC_BUCKET');
    expect(result.keys).toContain('DEFAULT_LOCALE');
  });

  it('parses assignments, ignores comments and strips quotes', () => {
    const values = parseEnvExample(
      '# comment\nFOO=bar\nBAZ="quoted value"\nEMPTY=\nNO_ASSIGNMENT\n',
    );

    expect(values).toEqual({ FOO: 'bar', BAZ: 'quoted value', EMPTY: '' });
  });

  it('reports missing, extra and invalid keys separately', () => {
    const missing = checkEnvExample(template.replace(/^APP_PORT=.*\n/m, ''));
    const extra = checkEnvExample(`${template}LOCAL_ONLY_FLAG=true\n`);
    const invalid = checkEnvExample(template.replace('DEFAULT_LOCALE=EN', 'DEFAULT_LOCALE=DE'));

    expect(missing.missingKeys).toEqual(['APP_PORT']);
    expect(extra.extraKeys).toEqual(['LOCAL_ONLY_FLAG']);
    expect(invalid.invalidKeys).toEqual(['DEFAULT_LOCALE']);
  });

  it('accepts placeholders but rejects committed secret values', () => {
    expect(checkEnvExample(template).placeholderViolations).toEqual([]);
    const leaked = checkEnvExample(
      template.replace('S3_SECRET_KEY=change-me-local-only', 'S3_SECRET_KEY=production-pass'),
    );
    expect(leaked.placeholderViolations).toEqual(['S3_SECRET_KEY']);
    expect(leaked.ok).toBe(false);
  });

  it('fails clearly when no template path exists', () => {
    const result = selfCheckEnvExample('/tmp/nova-work-missing-env-example');

    expect(result.ok).toBe(false);
    expect(result.path).toBe('/tmp/nova-work-missing-env-example');
  });
});
