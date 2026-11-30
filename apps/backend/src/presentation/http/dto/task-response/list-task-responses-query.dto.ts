import { ApiPropertyOptional } from '@nestjs/swagger';
import { TASK_RESPONSE_STATUSES, type TaskResponseStatus } from '@shared/constants/index.js';
import { BaseQueryDto } from '../pagination/base-query.dto.js';

export class ListTaskResponsesQueryDto extends BaseQueryDto {
  @ApiPropertyOptional({ enum: TASK_RESPONSE_STATUSES })
  status?: TaskResponseStatus;
}
