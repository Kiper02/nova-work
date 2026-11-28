import type { ExternalIdentity } from '../../../Core/Domain/Auth/Entities/ExternalIdentity.js';
import type { ExternalIdentitySchemaRow } from '../Entities/Auth/ExternalIdentitySchema.js';

export function toExternalIdentityDomain(row: ExternalIdentitySchemaRow): ExternalIdentity {
  return {
    id: row.id,
    userId: row.userId,
    provider: row.provider,
    providerAccountId: row.providerAccountId,
    linkedAt: row.linkedAt.toISOString(),
  };
}

export function toExternalIdentityRow(entity: ExternalIdentity): ExternalIdentitySchemaRow {
  return {
    id: entity.id,
    userId: entity.userId,
    provider: entity.provider,
    providerAccountId: entity.providerAccountId,
    linkedAt: new Date(entity.linkedAt),
  };
}
