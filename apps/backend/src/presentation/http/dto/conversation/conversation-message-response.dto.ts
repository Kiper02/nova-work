import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { CONVERSATION_TARGET_TYPES, type ConversationTargetType } from '@shared/constants/index.js';

export class ConversationMessageResponseDto {
  @ApiProperty({ type: String, format: 'uuid' })
  id!: string;

  @ApiProperty({ enum: CONVERSATION_TARGET_TYPES })
  targetType!: ConversationTargetType;

  @ApiProperty({ type: String, format: 'uuid' })
  targetId!: string;

  @ApiProperty({ type: String, format: 'uuid' })
  authorId!: string;

  @ApiProperty({ type: String })
  authorLabel!: string;

  @ApiPropertyOptional({ type: String, description: 'Canonical alias for message' })
  body?: string;

  @ApiProperty({ type: String })
  message!: string;

  @ApiProperty({ type: String, format: 'date-time' })
  createdAt!: string;
}
