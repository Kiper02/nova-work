import { createHash } from 'node:crypto';

export function keyFor(sessionId: string): string {
  return createHash('sha256').update(sessionId).digest('hex');
}
