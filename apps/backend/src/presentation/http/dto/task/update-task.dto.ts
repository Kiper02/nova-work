import { ApiPropertyOptional } from '@nestjs/swagger';
import { TASK_CATEGORIES, type TaskCategory } from '@shared/constants/index.js';

export class UpdateTaskDto {
  @ApiPropertyOptional({ type: String, minLength: 3, maxLength: 120 })
  title?: string;

  @ApiPropertyOptional({ type: String, minLength: 10, maxLength: 5000 })
  description?: string;

  @ApiPropertyOptional({ enum: TASK_CATEGORIES })
  category?: TaskCategory;

  @ApiPropertyOptional({ type: Number, example: 150000 })
  budgetMinor?: number;

  @ApiPropertyOptional({ type: String, format: 'date-time', example: '2026-12-31T12:00:00Z' })
  deadlineAt?: string;
}
