import { Column, Entity, Index, PrimaryColumn } from 'typeorm';

@Entity('agreement_status_events')
@Index('idx_agreement_status_events_agreement_occurred', ['agreementId', 'occurredAt'])
export class AgreementStatusEventEntity {
  @PrimaryColumn({ name: 'id', type: 'uuid' })
  id!: string;

  @Column({ name: 'agreement_id', type: 'uuid' })
  agreementId!: string;

  @Column({ name: 'from_status', type: 'varchar', length: 24, nullable: true })
  fromStatus!: string | null;

  @Column({ name: 'to_status', type: 'varchar', length: 24 })
  toStatus!: string;

  @Column({ name: 'actor_id', type: 'uuid' })
  actorId!: string;

  @Column({ name: 'reason', type: 'varchar', length: 500, nullable: true })
  reason!: string | null;

  @Column({ name: 'occurred_at', type: 'timestamptz' })
  occurredAt!: Date;
}

export { AgreementStatusEventEntity as AgreementStatusEventTypeOrmEntity };
