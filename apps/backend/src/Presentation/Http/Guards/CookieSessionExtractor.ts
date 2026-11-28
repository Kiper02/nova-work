import { CSRF_HEADER_NAME, SESSION_COOKIE_NAME } from '@shared/constants/index.js';
import type {
  SessionExtractionRequest,
  SessionExtractionResult,
  SessionExtractorPort,
} from '../../../Core/Ports/SessionExtractorPort.js';
import { readHeader } from './HeaderSessionExtractor.js';

export class CookieSessionExtractor implements SessionExtractorPort {
  constructor(private readonly cookieName: string = SESSION_COOKIE_NAME) {}

  extract(request: SessionExtractionRequest): SessionExtractionResult {
    const candidate = request.cookies?.[this.cookieName] ?? null;
    return {
      sessionId: candidate !== null && candidate.length > 0 ? candidate : null,
      clientType: 'WEB',
      csrfToken: readHeader(request.headers, CSRF_HEADER_NAME),
    };
  }
}
