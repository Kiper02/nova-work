import { ApiProperty } from '@nestjs/swagger';
import { PaginationMetaDto } from '../pagination/pagination-meta.dto.js';
import { ConversationMessageResponseDto } from './conversation-message-response.dto.js';

export class ConversationMessagePaginatedResponseDto {
  @ApiProperty({ type: [ConversationMessageResponseDto] })
  data!: ConversationMessageResponseDto[];

  @ApiProperty({ type: PaginationMetaDto })
  meta!: PaginationMetaDto;
}
