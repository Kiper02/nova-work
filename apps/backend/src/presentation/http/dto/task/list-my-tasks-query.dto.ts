import { ApiPropertyOptional } from '@nestjs/swagger';
import { TASK_STATUSES, type TaskStatus } from '@shared/constants/index.js';
import { BaseQueryDto } from '../pagination/base-query.dto.js';

export class ListMyTasksQueryDto extends BaseQueryDto {
  @ApiPropertyOptional({ enum: TASK_STATUSES })
  status?: TaskStatus;
}
