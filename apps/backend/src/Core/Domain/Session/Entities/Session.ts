import type { DeviceContext, SessionLocale } from '../ValueObjects/DeviceContext.js';

export interface Session {
  readonly sessionId: string;
  readonly userId: string;
  readonly expiresAt: string;
  readonly createdAt: string;
  readonly lastActivityAt: string;
  readonly ip: string;
  readonly userAgent: string;
  readonly clientType: 'WEB' | 'MOBILE';
  readonly locale: SessionLocale;
}

export interface CreateSessionInput {
  readonly sessionId: string;
  readonly userId: string;
  readonly expiresAt: string;
  readonly locale: SessionLocale;
  readonly device: DeviceContext;
  readonly createdAt?: string;
}

export function createSession(input: CreateSessionInput): Session {
  const createdAt = input.createdAt ?? new Date().toISOString();
  return {
    sessionId: input.sessionId,
    userId: input.userId,
    expiresAt: input.expiresAt,
    createdAt,
    lastActivityAt: createdAt,
    ip: input.device.ip,
    userAgent: input.device.userAgent,
    clientType: input.device.clientType,
    locale: input.device.locale,
  };
}

export function isSessionActive(session: Session, now: Date = new Date()): boolean {
  const expiresAtMs = Date.parse(session.expiresAt);
  return Number.isFinite(expiresAtMs) && expiresAtMs > now.getTime();
}

export function isSession(value: unknown): value is Session {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const candidate = value;
  return (
    typeof Reflect.get(candidate, 'sessionId') === 'string' &&
    typeof Reflect.get(candidate, 'userId') === 'string' &&
    typeof Reflect.get(candidate, 'expiresAt') === 'string' &&
    typeof Reflect.get(candidate, 'createdAt') === 'string' &&
    typeof Reflect.get(candidate, 'lastActivityAt') === 'string' &&
    typeof Reflect.get(candidate, 'ip') === 'string' &&
    typeof Reflect.get(candidate, 'userAgent') === 'string' &&
    (Reflect.get(candidate, 'clientType') === 'WEB' ||
      Reflect.get(candidate, 'clientType') === 'MOBILE') &&
    (Reflect.get(candidate, 'locale') === 'EN' || Reflect.get(candidate, 'locale') === 'RU')
  );
}
