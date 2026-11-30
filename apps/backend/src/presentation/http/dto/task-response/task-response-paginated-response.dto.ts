import { ApiProperty } from '@nestjs/swagger';
import { PaginationMetaDto } from '../pagination/pagination-meta.dto.js';
import { TaskResponseResponseDto } from './task-response-response.dto.js';

export class TaskResponsePaginatedResponseDto {
  @ApiProperty({ type: [TaskResponseResponseDto] })
  data!: TaskResponseResponseDto[];

  @ApiProperty({ type: PaginationMetaDto })
  meta!: PaginationMetaDto;
}
