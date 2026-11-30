import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class LoginSessionDto {
  @ApiProperty({ type: String, format: 'date-time', example: '2099-01-01T00:00:00.000Z' })
  expiresAt!: string;

  @ApiProperty({ type: String, enum: ['WEB', 'MOBILE'], example: 'WEB' })
  clientType!: 'WEB' | 'MOBILE';

  @ApiPropertyOptional({
    type: String,
    format: 'uuid',
    description: 'Present for MOBILE clients',
  })
  id?: string;

  @ApiPropertyOptional({
    type: String,
    description: 'Present for WEB clients; send as x-csrf-token on mutations',
  })
  csrfToken?: string;
}
