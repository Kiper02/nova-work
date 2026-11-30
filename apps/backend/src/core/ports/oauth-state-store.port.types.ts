export interface OAuthStateRecord {
  readonly state: string;
  readonly provider: string;
  readonly redirectUri: string;
  readonly createdAt: string;
  readonly expiresAt: string;
}
