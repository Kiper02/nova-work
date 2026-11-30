export interface ExternalIdentitySchemaRow {
  readonly id: string;
  readonly userId: string;
  readonly provider: string;
  readonly providerAccountId: string;
  readonly linkedAt: Date;
}
