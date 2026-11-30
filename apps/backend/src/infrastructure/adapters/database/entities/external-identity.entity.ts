import { Column, Entity, Index, PrimaryColumn, Unique } from 'typeorm';

@Entity('external_identities')
@Unique('uq_external_identities_provider_account', ['provider', 'providerAccountId'])
export class ExternalIdentityEntity {
  @PrimaryColumn({ name: 'id', type: 'uuid' })
  id!: string;

  @Index('idx_external_identities_user_id')
  @Column({ name: 'user_id', type: 'uuid' })
  userId!: string;

  @Column({ name: 'provider', type: 'varchar', length: 64 })
  provider!: string;

  @Column({ name: 'provider_account_id', type: 'varchar', length: 256 })
  providerAccountId!: string;

  @Column({ name: 'linked_at', type: 'timestamptz' })
  linkedAt!: Date;
}

export { ExternalIdentityEntity as ExternalIdentityTypeOrmEntity };
