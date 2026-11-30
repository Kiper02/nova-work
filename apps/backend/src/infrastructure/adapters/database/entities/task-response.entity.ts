import type { TaskResponseStatus } from '@shared/constants/index.js';
import { Column, Entity, Index, PrimaryColumn, Unique } from 'typeorm';

@Entity('task_responses')
@Unique('uq_task_responses_task_performer', ['taskId', 'performerId'])
@Index('idx_task_responses_task_status', ['taskId', 'status'])
@Index('idx_task_responses_performer_status', ['performerId', 'status'])
export class TaskResponseEntity {
  @PrimaryColumn({ name: 'id', type: 'uuid' }) id!: string;
  @Column({ name: 'task_id', type: 'uuid' }) taskId!: string;
  @Column({ name: 'performer_id', type: 'uuid' }) performerId!: string;
  @Column({ name: 'proposed_price_minor', type: 'bigint' }) proposedPriceMinor!: number;
  @Column({ name: 'proposed_completion_at', type: 'timestamptz' }) proposedCompletionAt!: Date;
  @Column({ name: 'message', type: 'varchar', length: 2000 }) message!: string;
  @Column({ name: 'status', type: 'varchar', length: 16 }) status!: TaskResponseStatus;
  @Column({ name: 'submitted_at', type: 'timestamptz' }) submittedAt!: Date;
  @Column({ name: 'updated_at', type: 'timestamptz' }) updatedAt!: Date;
  @Column({ name: 'decided_at', type: 'timestamptz', nullable: true }) decidedAt!: Date | null;
}

export { TaskResponseEntity as TaskResponseTypeOrmEntity };
