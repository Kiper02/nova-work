import type { DealStatus } from '../../../../core/domain/Payment/enums/payment-status.js';
import { Column, Entity, Index, PrimaryColumn } from 'typeorm';

@Entity('payment_deals')
@Index('idx_payment_deals_user_id_status', ['userId', 'status'])
export class PaymentDealEntity {
  @PrimaryColumn({ name: 'id', type: 'uuid' }) id!: string;
  @Column({ name: 'user_id', type: 'uuid' }) userId!: string;
  @Column({ name: 'nominal_account_id', type: 'varchar', length: 128 }) nominalAccountId!: string;
  @Column({ name: 'amount_minor', type: 'bigint' }) amountMinor!: number;
  @Column({ name: 'currency', type: 'char', length: 3 }) currency!: string;
  @Column({ name: 'platform_fee_minor', type: 'bigint' }) platformFeeMinor!: number;
  @Column({ name: 'net_payout_minor', type: 'bigint' }) netPayoutMinor!: number;
  @Column({ name: 'status', type: 'varchar', length: 16, default: 'CREATED' }) status!: DealStatus;
  @Column({ name: 'task_id', type: 'uuid', nullable: true }) taskId!: string | null;
  @Column({ name: 'proposal_id', type: 'uuid', nullable: true }) proposalId!: string | null;
  @Column({ name: 'customer_id', type: 'uuid', nullable: true }) customerId!: string | null;
  @Column({ name: 'performer_id', type: 'uuid', nullable: true }) performerId!: string | null;
  @Column({ name: 'beneficiary_id', type: 'uuid', nullable: true }) beneficiaryId!: string | null;
  @Column({ name: 'held_at', type: 'timestamptz', nullable: true }) heldAt!: Date | null;
  @Column({ name: 'released_at', type: 'timestamptz', nullable: true }) releasedAt!: Date | null;
  @Column({ name: 'failure_reason', type: 'varchar', length: 500, nullable: true }) failureReason!: string | null;
  @Column({ name: 'created_at', type: 'timestamptz' }) createdAt!: Date;
  @Column({ name: 'updated_at', type: 'timestamptz' }) updatedAt!: Date;
}

export { PaymentDealEntity as PaymentDealTypeOrmEntity };
