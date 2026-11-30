import type { DealSplitStatus } from '../../../../core/domain/Payment/enums/payment-status.js';
import { Column, Entity, Index, PrimaryColumn } from 'typeorm';

@Entity('deal_splits')
@Index('idx_deal_splits_deal_id', ['dealId'])
export class DealSplitEntity {
  @PrimaryColumn({ name: 'id', type: 'uuid' })
  id!: string;

  @Column({ name: 'deal_id', type: 'uuid' })
  dealId!: string;

  @Column({ name: 'beneficiary_id', type: 'uuid' })
  beneficiaryId!: string;

  @Column({ name: 'amount_minor', type: 'bigint' })
  amountMinor!: number;

  @Column({ name: 'status', type: 'varchar', length: 16, default: 'PENDING' })
  status!: DealSplitStatus;
}

export { DealSplitEntity as DealSplitTypeOrmEntity };
