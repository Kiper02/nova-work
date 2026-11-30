import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ZodError } from 'zod';
import { envSchema, parseEnv, type EnvInput } from './environment.schema.js';

export interface EnvSelfCheckResult {
  readonly path: string;
  readonly keys: readonly string[];
  readonly missingKeys: readonly string[];
  readonly extraKeys: readonly string[];
  readonly invalidKeys: readonly string[];
  readonly placeholderViolations: readonly string[];
  readonly ok: boolean;
}

const SECRET_KEY_PATTERN = /(?:PASSWORD|SECRET|SECRET_KEY|TOKEN|DSN)$/i;
const PLACEHOLDER_PATTERN = /^(?:change-me|replace-with|example|your-|placeholder|local-)/i;

function unquote(value: string): string {
  if (value.length < 2) {
    return value;
  }
  const first = value[0];
  const last = value[value.length - 1];
  if ((first === '"' || first === "'") && first === last) {
    return value.slice(1, -1);
  }
  return value;
}

export function parseEnvExample(text: string): EnvInput {
  const values: Record<string, string | undefined> = {};
  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (line.length === 0 || line.startsWith('#')) {
      continue;
    }
    const separator = line.indexOf('=');
    if (separator <= 0) {
      continue;
    }
    values[line.slice(0, separator).trim()] = unquote(line.slice(separator + 1).trim());
  }
  return values;
}

function isPlaceholder(value: string): boolean {
  return value.length === 0 || PLACEHOLDER_PATTERN.test(value);
}

export function checkEnvExample(text: string, path = '.env.example'): EnvSelfCheckResult {
  const values = parseEnvExample(text);
  const keys = Object.keys(values);
  const requiredKeys = Object.keys(envSchema.shape);
  const missingKeys = requiredKeys.filter((key) => !(key in values));
  const extraKeys = keys.filter((key) => !requiredKeys.includes(key));
  const invalidKeys: string[] = [];
  try {
    parseEnv(values);
  } catch (error) {
    if (!(error instanceof ZodError)) {
      throw error;
    }
    for (const issue of error.issues) {
      const key = issue.path[0] === undefined ? '' : String(issue.path[0]);
      if (key.length > 0 && !invalidKeys.includes(key)) {
        invalidKeys.push(key);
      }
    }
  }
  const placeholderViolations = keys.filter(
    (key) => SECRET_KEY_PATTERN.test(key) && !isPlaceholder(values[key] ?? ''),
  );
  return {
    path,
    keys,
    missingKeys,
    extraKeys,
    invalidKeys,
    placeholderViolations,
    ok:
      missingKeys.length === 0 &&
      extraKeys.length === 0 &&
      invalidKeys.length === 0 &&
      placeholderViolations.length === 0,
  };
}

export function findEnvExample(start: string = fileURLToPath(import.meta.url)): string | undefined {
  let directory = dirname(start);
  for (let depth = 0; depth < 8; depth += 1) {
    const candidate = join(directory, '.env.example');
    if (existsSync(candidate)) {
      return candidate;
    }
    const parent = dirname(directory);
    if (parent === directory) {
      break;
    }
    directory = parent;
  }
  return undefined;
}

export function selfCheckEnvExample(templatePath?: string): EnvSelfCheckResult {
  const path = templatePath ?? findEnvExample();
  if (path === undefined || !existsSync(path)) {
    return {
      path: path ?? '<missing>',
      keys: [],
      missingKeys: Object.keys(envSchema.shape),
      extraKeys: [],
      invalidKeys: [],
      placeholderViolations: [],
      ok: false,
    };
  }
  return checkEnvExample(readFileSync(path, 'utf8'), path);
}

const invokedDirectly =
  process.argv[1]?.endsWith('env.self-check.ts') === true ||
  process.argv[1]?.endsWith('env.self-check.js') === true;

if (invokedDirectly) {
  const result = selfCheckEnvExample();
  process.stdout.write(`${JSON.stringify(result)}\n`);
  if (!result.ok) {
    process.exitCode = 1;
  }
}
