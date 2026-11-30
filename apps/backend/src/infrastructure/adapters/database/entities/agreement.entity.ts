import type { AgreementStatus, TaskCurrency } from '@shared/constants/index.js';
import { Column, Entity, Index, PrimaryColumn, Unique } from 'typeorm';

@Entity('agreements')
@Unique('uq_agreements_reference', ['reference'])
@Unique('uq_agreements_task', ['taskId'])
@Unique('uq_agreements_response', ['responseId'])
@Index('idx_agreements_customer_status', ['customerId', 'status'])
@Index('idx_agreements_performer_status', ['performerId', 'status'])
export class AgreementEntity {
  @PrimaryColumn({ name: 'id', type: 'uuid' })
  id!: string;

  @Column({ name: 'reference', type: 'varchar', length: 32 })
  reference!: string;

  @Column({ name: 'task_id', type: 'uuid' })
  taskId!: string;

  @Column({ name: 'response_id', type: 'uuid' })
  responseId!: string;

  @Column({ name: 'customer_id', type: 'uuid' })
  customerId!: string;

  @Column({ name: 'performer_id', type: 'uuid' })
  performerId!: string;

  @Column({ name: 'scope', type: 'varchar', length: 5000 })
  scope!: string;

  @Column({ name: 'response_price_minor', type: 'bigint' })
  responsePriceMinor!: number;

  @Column({ name: 'response_completion_at', type: 'timestamptz' })
  responseCompletionAt!: Date;

  @Column({ name: 'response_message', type: 'varchar', length: 2000 })
  responseMessage!: string;

  @Column({ name: 'amount_minor', type: 'bigint' })
  amountMinor!: number;

  @Column({ name: 'currency', type: 'char', length: 3 })
  currency!: TaskCurrency;

  @Column({ name: 'completion_target_at', type: 'timestamptz' })
  completionTargetAt!: Date;

  @Column({ name: 'status', type: 'varchar', length: 24 })
  status!: AgreementStatus;

  @Column({ name: 'customer_confirmed_at', type: 'timestamptz', nullable: true })
  customerConfirmedAt!: Date | null;

  @Column({ name: 'performer_confirmed_at', type: 'timestamptz', nullable: true })
  performerConfirmedAt!: Date | null;

  @Column({ name: 'completion_submitted_at', type: 'timestamptz', nullable: true })
  completionSubmittedAt!: Date | null;

  @Column({ name: 'completed_at', type: 'timestamptz', nullable: true })
  completedAt!: Date | null;

  @Column({ name: 'cancelled_at', type: 'timestamptz', nullable: true })
  cancelledAt!: Date | null;

  @Column({ name: 'cancellation_reason', type: 'varchar', length: 500, nullable: true })
  cancellationReason!: string | null;

  @Column({ name: 'payment_deal_id', type: 'uuid', nullable: true })
  paymentDealId!: string | null;

  @Column({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;

  @Column({ name: 'updated_at', type: 'timestamptz' })
  updatedAt!: Date;
}

export { AgreementEntity as AgreementTypeOrmEntity };
