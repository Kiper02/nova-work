import { ApiPropertyOptional } from '@nestjs/swagger';

export class UpdateTaskResponseDto {
  @ApiPropertyOptional({
    type: Number,
    example: 150000,
    description: 'Proposed price in minor RUB units',
  })
  proposedPriceMinor?: number;

  @ApiPropertyOptional({ type: String, format: 'date-time', example: '2026-12-31T12:00:00Z' })
  proposedCompletionAt?: string;

  @ApiPropertyOptional({ type: String, minLength: 1, maxLength: 2000 })
  message?: string;
}
