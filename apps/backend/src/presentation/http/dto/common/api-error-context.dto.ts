import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class ApiErrorContextDto {
  @ApiProperty({ type: String, example: 'field' })
  field!: string;

  @ApiPropertyOptional({ type: String, example: 'email' })
  from?: string;

  @ApiPropertyOptional({ type: String, example: 'login' })
  to?: string;
}
