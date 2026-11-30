import type { TaskCategory, TaskCurrency, TaskStatus } from '@shared/constants/index.js';
import { Column, Entity, Index, PrimaryColumn } from 'typeorm';

@Entity('tasks')
@Index('idx_tasks_owner_status', ['ownerId', 'status'])
@Index('idx_tasks_status_category_deadline', ['status', 'category', 'deadlineAt'])
export class TaskEntity {
  @PrimaryColumn({ name: 'id', type: 'uuid' }) id!: string;
  @Column({ name: 'owner_id', type: 'uuid' }) ownerId!: string;
  @Column({ name: 'title', type: 'varchar', length: 120 }) title!: string;
  @Column({ name: 'description', type: 'varchar', length: 5000 }) description!: string;
  @Column({ name: 'category', type: 'varchar', length: 16 }) category!: TaskCategory;
  @Column({ name: 'budget_minor', type: 'bigint' }) budgetMinor!: number;
  @Column({ name: 'currency', type: 'char', length: 3 }) currency!: TaskCurrency;
  @Column({ name: 'deadline_at', type: 'timestamptz' }) deadlineAt!: Date;
  @Column({ name: 'status', type: 'varchar', length: 16 }) status!: TaskStatus;
  @Column({ name: 'published_at', type: 'timestamptz', nullable: true }) publishedAt!: Date | null;
  @Column({ name: 'review_submitted_at', type: 'timestamptz', nullable: true }) reviewSubmittedAt!: Date | null;
  @Column({ name: 'completed_at', type: 'timestamptz', nullable: true }) completedAt!: Date | null;
  @Column({ name: 'cancelled_at', type: 'timestamptz', nullable: true }) cancelledAt!: Date | null;
  @Column({ name: 'selected_proposal_id', type: 'uuid', nullable: true }) selectedProposalId!: string | null;
  @Column({ name: 'selected_performer_id', type: 'uuid', nullable: true }) selectedPerformerId!: string | null;
  @Column({ name: 'escrow_deal_id', type: 'uuid', nullable: true }) escrowDealId!: string | null;
  @Column({ name: 'created_at', type: 'timestamptz' }) createdAt!: Date;
  @Column({ name: 'updated_at', type: 'timestamptz' }) updatedAt!: Date;
}

export { TaskEntity as TaskTypeOrmEntity };
