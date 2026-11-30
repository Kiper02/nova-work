import type {
  BeneficiarySubjectType,
  BeneficiaryVerificationStatus,
} from '../../../../core/domain/Payment/enums/payment-status.js';
import { Column, Entity, Index, PrimaryColumn } from 'typeorm';

@Entity('beneficiaries')
export class BeneficiaryEntity {
  @PrimaryColumn({ name: 'id', type: 'uuid' })
  id!: string;

  @Index('idx_beneficiaries_user_id')
  @Column({ name: 'user_id', type: 'uuid' })
  userId!: string;

  @Column({ name: 'subject_type', type: 'varchar', length: 32 })
  subjectType!: BeneficiarySubjectType;

  @Column({ name: 'verification_status', type: 'varchar', length: 16, default: 'PENDING' })
  verificationStatus!: BeneficiaryVerificationStatus;

  @Column({ name: 'requisites_json', type: 'jsonb' })
  requisitesJson!: string;

  @Column({ name: 'provider_external_id', type: 'varchar', length: 128, nullable: true })
  providerExternalId!: string | null;

  @Column({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;

  @Column({ name: 'updated_at', type: 'timestamptz' })
  updatedAt!: Date;
}

export { BeneficiaryEntity as BeneficiaryTypeOrmEntity };
