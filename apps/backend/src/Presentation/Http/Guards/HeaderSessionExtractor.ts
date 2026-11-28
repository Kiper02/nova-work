import { SESSION_HEADER_NAME } from '@shared/constants/index.js';
import type {
  SessionExtractionRequest,
  SessionExtractionResult,
  SessionExtractorPort,
} from '../../../Core/Ports/SessionExtractorPort.js';

export function readHeader(
  headers: Readonly<Record<string, string | undefined>>,
  name: string,
): string | null {
  const target = name.toLowerCase();
  for (const [key, value] of Object.entries(headers)) {
    if (key.toLowerCase() === target && typeof value === 'string' && value.length > 0) {
      return value;
    }
  }
  return null;
}

export class HeaderSessionExtractor implements SessionExtractorPort {
  constructor(private readonly headerName: string = SESSION_HEADER_NAME) {}

  extract(request: SessionExtractionRequest): SessionExtractionResult {
    const direct = readHeader(request.headers, this.headerName);
    const authorization = readHeader(request.headers, 'authorization');
    const bearer =
      authorization?.startsWith('Bearer ') === true
        ? authorization.slice('Bearer '.length).trim()
        : null;
    const sessionId = direct ?? (bearer !== null && bearer.length > 0 ? bearer : null);
    return {
      sessionId,
      clientType: 'MOBILE',
      csrfToken: null,
    };
  }
}
