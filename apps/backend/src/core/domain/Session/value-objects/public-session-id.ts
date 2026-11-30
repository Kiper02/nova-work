import { createHash } from 'node:crypto';

const PUBLIC_SESSION_ID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-5[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

export function toPublicSessionId(sessionId: string): string {
  const digest = createHash('sha256').update(sessionId).digest('hex');
  return [
    digest.slice(0, 8),
    digest.slice(8, 12),
    `5${digest.slice(13, 16)}`,
    `8${digest.slice(17, 20)}`,
    digest.slice(20, 32),
  ].join('-');
}

export function isPublicSessionId(value: string): boolean {
  return PUBLIC_SESSION_ID_PATTERN.test(value);
}
