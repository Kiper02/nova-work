import type { PaymentOperationType } from '../../../../core/domain/Payment/enums/payment-status.js';
import { Column, Entity, Index, PrimaryColumn, Unique } from 'typeorm';

@Entity('payment_operations')
@Unique('uq_payment_operations_deal_operation_key', ['dealId', 'operationKey'])
@Index('idx_payment_operations_deal_type', ['dealId', 'type'])
export class PaymentOperationEntity {
  @PrimaryColumn({ name: 'operation_key', type: 'varchar', length: 128 })
  operationKey!: string;

  @PrimaryColumn({ name: 'deal_id', type: 'uuid' })
  dealId!: string;

  @Column({ name: 'type', type: 'varchar', length: 16 })
  type!: PaymentOperationType;

  @Column({ name: 'payload_hash', type: 'char', length: 64 })
  payloadHash!: string;

  @Column({ name: 'result_json', type: 'jsonb' })
  resultJson!: string;

  @Column({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;
}

export { PaymentOperationEntity as PaymentOperationTypeOrmEntity };
