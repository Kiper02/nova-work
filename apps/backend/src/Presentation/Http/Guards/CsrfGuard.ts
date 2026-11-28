import { createHash, timingSafeEqual } from 'node:crypto';
import { ApplicationError } from '../../../Core/Domain/Shared/Exceptions/ApplicationError.js';
import type { HttpRequestLike } from '../RouteRegistry.js';
import type { SessionExtractionResult } from '../../../Core/Ports/SessionExtractorPort.js';
import { readHeader } from './HeaderSessionExtractor.js';
import type { Session } from '../../../Core/Domain/Session/Entities/Session.js';

const MUTATING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);
const CSRF_HEADER = 'x-csrf-token';

export function csrfTokenForSession(session: Session): string {
  return createHash('sha256').update(`csrf:${session.sessionId}`).digest('hex');
}

export function isMutatingMethod(method: string): boolean {
  return MUTATING_METHODS.has(method.toUpperCase());
}

function tokensMatch(supplied: string, expected: string): boolean {
  const left = Buffer.from(supplied);
  const right = Buffer.from(expected);
  return left.length === right.length && timingSafeEqual(left, right);
}

export function assertCsrfAllowed(
  request: HttpRequestLike,
  session: Session,
  extracted: SessionExtractionResult,
): void {
  if (extracted.clientType !== 'WEB' || !isMutatingMethod(request.method)) {
    return;
  }
  const supplied = extracted.csrfToken ?? readHeader(request.headers, CSRF_HEADER);
  if (supplied === null || !tokensMatch(supplied, csrfTokenForSession(session))) {
    throw new ApplicationError('AUTH.SESSION_EXPIRED', { reason: 'csrf' });
  }
}
