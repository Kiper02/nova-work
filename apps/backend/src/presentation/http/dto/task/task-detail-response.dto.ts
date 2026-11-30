import { ApiPropertyOptional } from '@nestjs/swagger';
import { TaskResponseDto } from './task-response.dto.js';

export class TaskDetailResponseDto extends TaskResponseDto {
  @ApiPropertyOptional({ type: Number, example: 3 })
  responseCount?: number;
}
