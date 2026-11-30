import type { ClientType } from '../domain/Session/value-objects/device-context.js';

export interface SessionExtractionRequest {
  readonly headers: Readonly<Record<string, string | undefined>>;
  readonly cookies?: Readonly<Record<string, string | undefined>>;
}

export interface SessionExtractionResult {
  readonly sessionId: string | null;
  readonly clientType: ClientType | null;
  readonly csrfToken: string | null;
}
