import { createHash, randomUUID } from 'node:crypto';
import { ApplicationError } from '../../../Core/Domain/Shared/Exceptions/ApplicationError.js';
import type {
  OAuthStateRecord,
  OAuthStateStorePort,
} from '../../../Core/Ports/OAuthStateStorePort.js';

export type {
  OAuthStateRecord,
  OAuthStateStorePort,
} from '../../../Core/Ports/OAuthStateStorePort.js';

function hashState(state: string): string {
  return createHash('sha256').update(state).digest('hex');
}

export class InMemoryOAuthStateStore implements OAuthStateStorePort {
  private readonly records = new Map<string, OAuthStateRecord>();

  issue(provider: string, redirectUri: string, ttlMs = 5 * 60_000): OAuthStateRecord {
    const now = Date.now();
    const record: OAuthStateRecord = {
      state: randomUUID(),
      provider,
      redirectUri,
      createdAt: new Date(now).toISOString(),
      expiresAt: new Date(now + ttlMs).toISOString(),
    };
    this.records.set(hashState(record.state), record);
    return record;
  }

  consume(provider: string, state: string): OAuthStateRecord {
    const key = hashState(state);
    const record = this.records.get(key);
    if (record === undefined) {
      throw new ApplicationError('AUTH.OAUTH_INVALID_STATE', { reason: 'missing-or-replayed' });
    }
    this.records.delete(key);
    if (record.provider !== provider) {
      throw new ApplicationError('AUTH.OAUTH_INVALID_STATE', { reason: 'provider-mismatch' });
    }
    if (Date.parse(record.expiresAt) <= Date.now()) {
      throw new ApplicationError('AUTH.OAUTH_INVALID_STATE', { reason: 'expired' });
    }
    return record;
  }
}
