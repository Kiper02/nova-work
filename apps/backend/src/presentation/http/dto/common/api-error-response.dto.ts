import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { ApiErrorContextDto } from './api-error-context.dto.js';

export class ApiErrorResponseDto {
  @ApiProperty({
    type: String,
    example: 'AUTH.INVALID_CREDENTIALS',
    description: 'Machine-readable error code',
  })
  code!: string;

  @ApiProperty({ type: String, example: 'Invalid email address or password.' })
  message!: string;

  @ApiPropertyOptional({ type: ApiErrorContextDto })
  context?: ApiErrorContextDto;

  @ApiProperty({
    type: String,
    format: 'uuid',
    example: '7c19cb8c-6985-4b09-a791-684ea873f677',
  })
  correlationId!: string;
}
