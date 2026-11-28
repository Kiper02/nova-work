import { SESSION_COOKIE_NAME } from '../../../../../packages/shared/src/constants/index.js';
import type {
  SessionCookieGrant,
  SessionGrant,
  SessionTransportStrategy,
} from '../../../../../packages/shared/src/contracts/session-transport.strategy.js';

export class CookieTransport implements SessionTransportStrategy {
  readonly kind = 'COOKIE';

  constructor(
    private readonly cookieName: string = SESSION_COOKIE_NAME,
    private readonly secure: boolean = false,
  ) {}

  readSessionId(): string | null {
    return null;
  }

  issue(sessionId: string): SessionGrant {
    const cookie: SessionCookieGrant = {
      name: this.cookieName,
      value: sessionId,
      httpOnly: true,
      secure: this.secure,
      sameSite: 'Strict',
      path: '/',
    };
    return { transport: 'COOKIE', cookie };
  }
}
