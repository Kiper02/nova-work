import { SESSION_COOKIE_NAME, SESSION_HEADER_NAME } from '@shared/constants/index.js';
import type {
  SessionExtractionRequest,
  SessionExtractionResult,
} from '../../../Core/Ports/SessionExtractorPort.js';
import { CookieSessionExtractor } from './CookieSessionExtractor.js';
import { HeaderSessionExtractor } from './HeaderSessionExtractor.js';

export class SessionExtractorFactory {
  constructor(
    private readonly cookieName: string = SESSION_COOKIE_NAME,
    private readonly headerName: string = SESSION_HEADER_NAME,
  ) {}

  extract(request: SessionExtractionRequest): SessionExtractionResult {
    const cookie = new CookieSessionExtractor(this.cookieName).extract(request);
    if (cookie.sessionId !== null) {
      return cookie;
    }
    return new HeaderSessionExtractor(this.headerName).extract(request);
  }
}

export function createSessionExtractorFactory(
  cookieName: string = SESSION_COOKIE_NAME,
): SessionExtractorFactory {
  return new SessionExtractorFactory(cookieName, SESSION_HEADER_NAME);
}
