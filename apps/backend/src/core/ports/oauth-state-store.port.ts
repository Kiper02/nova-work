import type { OAuthStateRecord } from './oauth-state-store.port.types.js';

export abstract class OAuthStateStorePort {
  abstract issue(provider: string, redirectUri: string, ttlMs?: number): OAuthStateRecord;
  abstract consume(provider: string, state: string): OAuthStateRecord;
}
