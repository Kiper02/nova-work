import { ApiProperty } from '@nestjs/swagger';

export class ChangeLocaleResponseDto {
  @ApiProperty({ type: String, format: 'uuid', example: 'c9d9d0d0-1111-4111-8111-111111111111' })
  id!: string;

  @ApiProperty({ type: String, enum: ['EN', 'RU'], example: 'RU' })
  locale!: 'EN' | 'RU';

  @ApiProperty({ type: String, format: 'date-time', example: '2026-11-29T12:00:00.000Z' })
  updatedAt!: string;
}
