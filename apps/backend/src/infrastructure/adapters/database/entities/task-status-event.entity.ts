import { Column, Entity, Index, PrimaryColumn } from 'typeorm';

@Entity('task_status_events')
@Index('idx_task_status_events_task_occurred', ['taskId', 'occurredAt'])
export class TaskStatusEventEntity {
  @PrimaryColumn({ name: 'id', type: 'uuid' })
  id!: string;

  @Column({ name: 'task_id', type: 'uuid' })
  taskId!: string;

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

export { TaskStatusEventEntity as TaskStatusEventTypeOrmEntity };
