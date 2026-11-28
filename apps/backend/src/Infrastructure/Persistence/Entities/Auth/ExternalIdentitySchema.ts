export interface ExternalIdentitySchemaRow {
  readonly id: string;
  readonly userId: string;
  readonly provider: string;
  readonly providerAccountId: string;
  readonly linkedAt: Date;
}

export const externalIdentitySchemaDefinition = {
  name: 'external_identities',
  columns: {
    id: { type: 'uuid', primary: true },
    userId: { type: 'uuid', nullable: false },
    provider: { type: 'varchar', length: 64, nullable: false },
    providerAccountId: { type: 'varchar', length: 256, nullable: false },
    linkedAt: { type: 'timestamptz', nullable: false },
  },
  uniques: [
    { name: 'uq_external_identities_provider_account', columns: ['provider', 'providerAccountId'] },
  ],
  indices: [{ name: 'idx_external_identities_user_id', columns: ['userId'] }],
} as const;
