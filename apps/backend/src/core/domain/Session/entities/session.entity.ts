import type { SessionLocale } from '../value-objects/device-context.js';

export type { CreateSessionInput } from './session.entity.types.js';
export { SessionEntityService } from './session.entity.service.js';

export class Session {
  readonly sessionId: string;
  readonly userId: string;
  readonly expiresAt: string;
  readonly createdAt: string;
  readonly lastActivityAt: string;
  readonly ip: string;
  readonly userAgent: string;
  readonly clientType: 'WEB' | 'MOBILE';
  readonly locale: SessionLocale;

  constructor(input: {
    readonly sessionId: string;
    readonly userId: string;
    readonly expiresAt: string;
    readonly createdAt: string;
    readonly lastActivityAt: string;
    readonly ip: string;
    readonly userAgent: string;
    readonly clientType: 'WEB' | 'MOBILE';
    readonly locale: SessionLocale;
  }) {
    this.sessionId = input.sessionId;
    this.userId = input.userId;
    this.expiresAt = input.expiresAt;
    this.createdAt = input.createdAt;
    this.lastActivityAt = input.lastActivityAt;
    this.ip = input.ip;
    this.userAgent = input.userAgent;
    this.clientType = input.clientType;
    this.locale = input.locale;
  }

  renew(expiresAt: string, lastActivityAt: string = new Date().toISOString()): Session {
    return new Session({ ...this, expiresAt, lastActivityAt });
  }

  isActive(now: Date = new Date()): boolean {
    const expiresAtMs = Date.parse(this.expiresAt);
    return Number.isFinite(expiresAtMs) && expiresAtMs > now.getTime();
  }

  belongsTo(userId: string): boolean {
    return this.userId === userId;
  }

  requiresCsrf(): boolean {
    return this.clientType === 'WEB';
  }
}
