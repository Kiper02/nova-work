import { ApiProperty } from '@nestjs/swagger';
import { PaginationMetaDto } from '../pagination/pagination-meta.dto.js';
import { TaskDetailResponseDto } from './task-detail-response.dto.js';

export class TaskPaginatedResponseDto {
  @ApiProperty({ type: [TaskDetailResponseDto] })
  data!: TaskDetailResponseDto[];

  @ApiProperty({ type: PaginationMetaDto })
  meta!: PaginationMetaDto;
}
