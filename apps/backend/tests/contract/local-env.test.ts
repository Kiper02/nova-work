import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { loadConfiguration } from '../../src/Infrastructure/Configuration/Configuration.js';
import { envSchema } from '../../src/Infrastructure/Configuration/EnvironmentSchema.js';
import {
  checkEnvExample,
  parseEnvExample,
} from '../../src/Infrastructure/Configuration/EnvironmentSelfCheck.js';

const template = readFileSync(new URL('../../../../.env.example', import.meta.url), 'utf8');

describe('local environment configuration contract', () => {
  it('lists every environment key required by the schema', () => {
    const result = checkEnvExample(template);

    expect(result.missingKeys).toEqual([]);
    expect(result.extraKeys).toEqual([]);
    expect(result.invalidKeys).toEqual([]);
    expect(result.placeholderViolations).toEqual([]);
    expect(result.ok).toBe(true);
    for (const key of Object.keys(envSchema.shape)) {
      expect(result.keys).toContain(key);
    }
  });

  it('parses the template into a usable application configuration', () => {
    const config = loadConfiguration(parseEnvExample(template));

    expect(config.POSTGRES_HOST).toBe('localhost');
    expect(config.REDIS_URL).toBe('redis://localhost:6379');
    expect(config.MINIO_PUBLIC_BUCKET).toBe('nova-public');
    expect(config.MINIO_PRIVATE_BUCKET).toBe('nova-private');
    expect(config.MINIO_PUBLIC_BUCKET).not.toBe(config.MINIO_PRIVATE_BUCKET);
    expect(config.DEFAULT_LOCALE).toBe('EN');
    expect(config.APP_PORT).toBeGreaterThan(0);
  });

  it('rejects a template with a missing key or an unrecognised key', () => {
    const missing = checkEnvExample(template.replace(/^SESSION_TTL_SECONDS=.*\n/m, ''));
    const extra = checkEnvExample(`${template}UNKNOWN_SETTING=value\n`);

    expect(missing.missingKeys).toContain('SESSION_TTL_SECONDS');
    expect(missing.ok).toBe(false);
    expect(extra.extraKeys).toContain('UNKNOWN_SETTING');
    expect(extra.ok).toBe(false);
  });

  it('rejects an unsupported default locale and a committed secret', () => {
    const invalidLocale = checkEnvExample(
      template.replace('DEFAULT_LOCALE=EN', 'DEFAULT_LOCALE=FR'),
    );
    const leakedSecret = checkEnvExample(
      template.replace('POSTGRES_PASSWORD=change-me-local-only', 'POSTGRES_PASSWORD=hunter2'),
    );

    expect(invalidLocale.invalidKeys).toContain('DEFAULT_LOCALE');
    expect(invalidLocale.ok).toBe(false);
    expect(leakedSecret.placeholderViolations).toContain('POSTGRES_PASSWORD');
    expect(leakedSecret.ok).toBe(false);
  });
});
