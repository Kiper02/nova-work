import type { DeviceContext, SessionLocale } from '../value-objects/device-context.js';

export interface CreateSessionInput {
  readonly sessionId: string;
  readonly userId: string;
  readonly expiresAt: string;
  readonly locale: SessionLocale;
  readonly device: DeviceContext;
  readonly createdAt?: string;
}
