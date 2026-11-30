import type { PaginationParams } from '../../domain/Shared/value-objects/pagination-params.js';
import type { SessionStorePort } from '../../ports/session-store.port.js';

export interface PublicSessionView {
  readonly id: string;
  readonly deviceType: 'WEB' | 'MOBILE';
  readonly ip: string;
  readonly userAgent: string;
  readonly createdAt: string;
  readonly lastActivityAt: string;
}

export interface ListSessionsInput {
  readonly userId: string;
  readonly pagination: PaginationParams;
}

export interface ListSessionsDependencies {
  readonly sessionStore: SessionStorePort;
}
