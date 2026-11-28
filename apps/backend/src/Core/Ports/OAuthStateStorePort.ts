export interface OAuthStateRecord {
  readonly state: string;
  readonly provider: string;
  readonly redirectUri: string;
  readonly createdAt: string;
  readonly expiresAt: string;
}

export interface OAuthStateStorePort {
  issue(provider: string, redirectUri: string, ttlMs?: number): OAuthStateRecord;
  consume(provider: string, state: string): OAuthStateRecord;
}
