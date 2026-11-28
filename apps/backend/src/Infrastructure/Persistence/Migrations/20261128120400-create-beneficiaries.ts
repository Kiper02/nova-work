export class CreateBeneficiariesMigration {
  readonly name = '20261128120400-create-beneficiaries';

  up(): readonly string[] {
    return [
      `CREATE TABLE beneficiaries (
        id UUID PRIMARY KEY,
        user_id UUID NOT NULL,
        subject_type VARCHAR(32) NOT NULL,
        verification_status VARCHAR(16) NOT NULL DEFAULT 'PENDING',
        requisites_json JSONB NOT NULL,
        provider_external_id VARCHAR(128),
        created_at TIMESTAMPTZ NOT NULL,
        updated_at TIMESTAMPTZ NOT NULL
      )`,
      'CREATE UNIQUE INDEX uq_beneficiaries_provider_external_id ON beneficiaries (provider_external_id) WHERE provider_external_id IS NOT NULL',
      'CREATE INDEX idx_beneficiaries_user_id ON beneficiaries (user_id)',
    ];
  }

  down(): readonly string[] {
    return ['DROP TABLE IF EXISTS beneficiaries'];
  }
}
