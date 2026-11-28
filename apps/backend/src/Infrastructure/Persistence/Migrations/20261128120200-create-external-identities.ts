export interface MigrationLike {
  readonly name: string;
  up(): Promise<void> | void;
  down(): Promise<void> | void;
}

export const createExternalIdentitiesMigration: MigrationLike = {
  name: '20261128120200-create-external-identities',
  up: () => undefined,
  down: () => undefined,
};

export const createExternalIdentitiesSql = `
CREATE TABLE IF NOT EXISTS external_identities (
  id uuid PRIMARY KEY,
  user_id uuid NOT NULL,
  provider varchar(64) NOT NULL,
  provider_account_id varchar(256) NOT NULL,
  linked_at timestamptz NOT NULL,
  CONSTRAINT uq_external_identities_provider_account UNIQUE (provider, provider_account_id)
);
CREATE INDEX IF NOT EXISTS idx_external_identities_user_id ON external_identities (user_id);
`.trim();
