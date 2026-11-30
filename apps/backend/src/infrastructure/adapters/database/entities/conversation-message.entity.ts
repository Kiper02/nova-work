import type { ConversationTargetType } from '@shared/constants/index.js';
import { Column, Entity, Index, PrimaryColumn } from 'typeorm';

@Entity('conversation_messages')
@Index('idx_conversation_messages_target_created', ['targetType', 'targetId', 'createdAt'])
export class ConversationMessageEntity {
  @PrimaryColumn({ name: 'id', type: 'uuid' })
  id!: string;

  @Column({ name: 'target_type', type: 'varchar', length: 16 })
  targetType!: ConversationTargetType;

  @Column({ name: 'target_id', type: 'uuid' })
  targetId!: string;

  @Column({ name: 'author_id', type: 'uuid' })
  authorId!: string;

  @Column({ name: 'body', type: 'varchar', length: 2000 })
  body!: string;

  @Column({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;
}

export { ConversationMessageEntity as ConversationMessageTypeOrmEntity };
