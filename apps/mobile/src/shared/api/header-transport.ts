import { SESSION_HEADER_NAME } from '../../../../../packages/shared/src/constants/index.js';
import type {
  SessionGrant,
  SessionRequestLike,
  SessionTransportStrategy,
} from '../../../../../packages/shared/src/contracts/session-transport.strategy.js';
import type { SessionStoragePort } from '../storage/session.storage.js';

export class HeaderTransport implements SessionTransportStrategy {
  readonly kind = 'HEADER';

  constructor(
    private readonly storage: SessionStoragePort,
    private readonly headerName: string = SESSION_HEADER_NAME,
  ) {}

  readSessionId(request: SessionRequestLike): string | null {
    for (const [key, value] of Object.entries(request.headers)) {
      if (
        key.toLowerCase() === this.headerName.toLowerCase() &&
        typeof value === 'string' &&
        value.length > 0
      ) {
        return value;
      }
    }
    return this.storage.get();
  }

  issue(sessionId: string): SessionGrant {
    this.storage.set(sessionId);
    return { transport: 'HEADER', sessionId };
  }

  clear(): void {
    this.storage.clear();
  }

  headerValue(): string | null {
    return this.storage.get();
  }
}
