import { ApiPropertyOptional } from '@nestjs/swagger';
import { TASK_CATEGORIES, type TaskCategory } from '@shared/constants/index.js';
import { BaseQueryDto } from '../pagination/base-query.dto.js';

export class ListTasksQueryDto extends BaseQueryDto {
  @ApiPropertyOptional({ type: String, example: 'design' })
  keyword?: string;

  @ApiPropertyOptional({ enum: TASK_CATEGORIES })
  category?: TaskCategory;

  @ApiPropertyOptional({ type: Number, example: 10000 })
  minBudgetMinor?: number;

  @ApiPropertyOptional({ type: Number, example: 200000 })
  maxBudgetMinor?: number;

  @ApiPropertyOptional({ type: String, format: 'date-time' })
  deadlineBefore?: string;
}
