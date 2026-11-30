import type { ErrorContext, JsonValue } from '../exceptions/error-code.js';

const SENSITIVE_KEY_PATTERNS: readonly RegExp[] = [
  /password/i,
  /token/i,
  /sessionid/i,
  /session[_-]?id/i,
  /requisites?/i,
  /secret/i,
  /authorization/i,
  /cookie/i,
];

const REDACTED = '[REDACTED]';

const UNSAFE_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

export function isSensitiveKey(key: string): boolean {
  return SENSITIVE_KEY_PATTERNS.some((pattern) => pattern.test(key));
}

function isJsonArray(value: JsonValue): value is readonly JsonValue[] {
  return Array.isArray(value);
}

export function redactJson(value: JsonValue): JsonValue {
  if (value === null || typeof value !== 'object') {
    return value;
  }
  if (isJsonArray(value)) {
    return value.map((item) => redactJson(item));
  }
  const sanitized: Record<string, JsonValue> = {};
  for (const [key, child] of Object.entries(value)) {
    if (UNSAFE_KEYS.has(key)) {
      continue;
    }
    sanitized[key] = isSensitiveKey(key) ? REDACTED : redactJson(child);
  }
  return sanitized;
}

export function redactPayload(
  payload: Readonly<Record<string, JsonValue>>,
): Readonly<Record<string, JsonValue>> {
  const sanitized: Record<string, JsonValue> = {};
  for (const [key, value] of Object.entries(payload)) {
    if (UNSAFE_KEYS.has(key)) {
      continue;
    }
    sanitized[key] = isSensitiveKey(key) ? REDACTED : redactJson(value);
  }
  return sanitized;
}

export function redactContext(context: ErrorContext): ErrorContext {
  const sanitized: Record<string, JsonValue> = {};
  for (const [key, value] of Object.entries(context)) {
    if (UNSAFE_KEYS.has(key)) {
      continue;
    }
    sanitized[key] = isSensitiveKey(key) ? REDACTED : redactJson(value);
  }
  return sanitized;
}
